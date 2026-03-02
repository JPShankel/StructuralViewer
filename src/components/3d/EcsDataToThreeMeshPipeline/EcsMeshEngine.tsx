import { Bvh } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useControls } from 'leva';
import { useEffect, useMemo, useRef, useState } from 'react';

import { useEcsStore } from '@/contexts/ECSContext';
import { useViewOptionsStore } from '@/contexts/ViewOptionsContext';
import { useLayersVisibilityStore } from '@/stores/layers-visibility-store';
import { useSelectionStore } from '@/stores/selection-store';

import { InstancedMeshBucket } from './MeshBuckets/InstancedMeshBucket';
import { UniqueMeshBucket } from './MeshBuckets/UniqueMeshBucket';
import type { Pick, PickTarget } from './utils/types';
import { HoveredMeshOverlay } from './MeshInteractions/HoveredMeshOverlay';
import { SelectedMeshOverlay } from './MeshInteractions/SelectedMeshOverlay';
import {
  acquireEcsMeshBuild,
  releaseEcsMeshBuild,
} from './build/ecs-mesh-build-cache';
import type { BuildCacheEntry } from './build/types';

/*
Pipeline overview
=================

  ECS store + per-viewport geometry options
                    |
                    v
      acquireEcsMeshBuild(...)  [build cache + ref counting]
            | cache hit                    | cache miss
            |                              v
            |                    buildBucketsFromEcs(...)
            |                              |
            +------------------------------+
                           |
                           v
          BuildCacheEntry { buckets, disposables, key, refCount }
                           |
                           v
     EcsMeshEngine render pass
       - split buckets by instance count
       - InstancedMeshBucket (many instances)
       - UniqueMeshBucket    (single/few instances)
      - hover/selection overlays from meshKey -> local Pick lookup
                           |
                           v
       releaseEcsMeshBuild(...) on swap/unmount
       (evicts and disposes after grace period when refCount reaches 0)
*/

/*
Multi-<View> behavior
=====================

  One Canvas renderer
        |
        +--> View A -> EcsMeshEngine A -- acquire(key K) --+
        |                                                   |
        +--> View B -> EcsMeshEngine B -- acquire(key K) --+--> shared BuildCacheEntry(K)
        |                                                   |      (same buckets/geometries/materials)
        +--> View C -> EcsMeshEngine C -- acquire(key K) --+

  - Each view still has its own scene subtree/camera/controls.
  - Heavy ECS mesh build runs once per cache key (on first miss).
  - Additional views with the same key reuse cached build (refCount increments).
  - Closing a view decrements refCount; resources are disposed only after grace timeout
    and only if refCount remains 0.
*/
export function EcsMeshEngine({ viewportId }: { viewportId: string }) {
  const invalidate = useThree((s) => s.invalidate);
  const status = useEcsStore((s) => s.status);
  const entitiesByApplicationId = useEcsStore((s) => s.entitiesByApplicationId);
  const viewportOptions = useViewOptionsStore(
    (s) => s.optionsByViewportId[viewportId] ?? { physical: true, analytical: false }
  );
  const physicalEnabled = viewportOptions.physical;
  const analyticalEnabled = viewportOptions.analytical;
  const entityVisibility = useLayersVisibilityStore((s) => s.entityVisibilityByViewport[viewportId] ?? {});

  const setSelected = useSelectionStore((s) => s.setSelected);
  const setHovered = useSelectionStore((s) => s.setHovered);
  const clearHoveredIfMatches = useSelectionStore((s) => s.clearHoveredIfMatches);

  const { uniqueMeshesMaterial } = useControls('ECS Instancing', {
    uniqueMeshesMaterial: {
      value: 'original' as 'original' | 'red',
      options: { original: 'original', red: 'red' },
    },
  });

  const [build, setBuild] = useState<BuildCacheEntry | null>(null);

  const buildRef = useRef(build);
  buildRef.current = build;

  useEffect(() => {
    // Unmount cleanup.
    return () => {
      releaseEcsMeshBuild(buildRef.current);
    };
  }, []);

  // With frameloop="demand", request a frame after build state commits.
  // This avoids stale one-frame renders when toggles clear/rebuild geometry.
  useEffect(() => {
    invalidate();
  }, [build, invalidate]);

  useEffect(() => {
    if (status !== 'ready' || (!physicalEnabled && !analyticalEnabled)) {
      setBuild((prev) => {
        releaseEcsMeshBuild(prev);
        return null;
      });
      return;
    }

    // Defensive: if any unexpected mesh/entity data throws during the build,
    // catch it so we don't crash the whole scene/canvas render.
    try {
      const nextBuild = acquireEcsMeshBuild(entitiesByApplicationId, physicalEnabled, analyticalEnabled);
      setBuild((prev) => {
        if (prev?.key === nextBuild.key) {
          // We acquired a new reference for the same cached build in this render cycle.
          // Release it immediately and keep the existing state reference.
          releaseEcsMeshBuild(nextBuild);
          return prev;
        }
        releaseEcsMeshBuild(prev);
        return nextBuild;
      });

    } catch (e) {
      // eslint-disable-next-line no-console
      console.error(e);
    }
  }, [analyticalEnabled, entitiesByApplicationId, physicalEnabled, status]);

  // Global hover/selection is the source of truth for "which mesh is hovered/selected" (ids only).
  const hoveredTarget = useSelectionStore((s) => s.hovered);
  const hoveredSource = useSelectionStore((s) => s.hoveredSource);
  const selectedTarget = useSelectionStore((s) => s.selected);
  const hoveredMeshKey = hoveredTarget?.meshKey ?? null;
  const selectedMeshKey = selectedTarget?.meshKey ?? null;

  // ______ Bucket data _____________________________________________________________________________________
  const buckets = build?.buckets ?? [];

  // ______ selected/hovered mesh lookup _____________________________________________________________________________________
  // Build once per render-state change. This keeps hook order stable while avoiding
  // repeated O(bucket * targets) scans for hovered+selected lookups.
  const pickByMeshKey = useMemo(() => {
    const map = new Map<string, Pick>();
    for (const b of buckets) {
      for (let i = 0; i < b.targets.length; i++) {
        const target = b.targets[i] as PickTarget | undefined;
        if (!target) continue;
        const matrix = b.baseMatrices[i];
        if (!matrix) continue;
        const visible = entityVisibility[target.applicationId] ?? true;
        if (!visible) continue;
        if (!map.has(target.meshKey)) {
          map.set(target.meshKey, {
            geometry: b.geometry,
            matrixWorld: matrix.clone(),
            target,
          });
        }
      }
    }
    return map;
  }, [buckets, entityVisibility]);

  // Hover from viewport: exact meshKey match. Hover from options list: applicationId only (meshKey === applicationId) -> highlight all meshes for that entity. (Must be before early return to satisfy Rules of Hooks.)
  const hoveredPicks = useMemo(() => {
    if (!hoveredTarget) return [];
    const exact = hoveredMeshKey ? pickByMeshKey.get(hoveredMeshKey) ?? null : null;
    if (exact) return [exact];
    const appId = hoveredTarget.applicationId;
    if (!appId) return [];
    const picks: Pick[] = [];
    pickByMeshKey.forEach((pick) => {
      if (pick.target.applicationId === appId) picks.push(pick);
    });
    return picks;
  }, [hoveredTarget, hoveredMeshKey, pickByMeshKey]);

  // Selection from viewport: exact meshKey match. Selection from options list: applicationId only -> highlight all meshes for that entity.
  const selectedPicks = useMemo(() => {
    if (!selectedTarget) return [];
    const exact = selectedMeshKey ? pickByMeshKey.get(selectedMeshKey) ?? null : null;
    if (exact) return [exact];
    const appId = selectedTarget.applicationId;
    if (!appId) return [];
    const picks: Pick[] = [];
    pickByMeshKey.forEach((pick) => {
      if (pick.target.applicationId === appId) picks.push(pick);
    });
    return picks;
  }, [selectedTarget, selectedMeshKey, pickByMeshKey]);

  if (buckets.length === 0) return null;

  // ______ Bucket rendering _____________________________________________________________________________________
  // If the number of instances is greater than the threshold, use instancing.
  const INSTANCING_THRESHOLD = 1;
  const instancedBuckets = buckets.filter((b) => b.baseMatrices.length > INSTANCING_THRESHOLD);
  const uniqueBuckets = buckets.filter((b) => b.baseMatrices.length <= INSTANCING_THRESHOLD);

  return (
    <>
      <Bvh firstHitOnly>
        <group name="instanced-recreated-root">
          {instancedBuckets.map((b) => (
            <InstancedMeshBucket
              key={b.bucketKey}
              bucket={b}
              entityVisibility={entityVisibility}
              onHover={(target) => setHovered(target, 'viewport')}
              onClearHover={() => setHovered(null)}
              onPick={(pick) => {
                setSelected(pick.target);
              }}
            />
          ))}
          {uniqueBuckets.map((b) => (
            <UniqueMeshBucket
              key={`${b.bucketKey}:unique`}
              bucket={b}
              materialMode={uniqueMeshesMaterial as 'original' | 'red'}
              entityVisibility={entityVisibility}
              onHover={(target) => setHovered(target, 'viewport')}
              onUnhover={(meshKey) => clearHoveredIfMatches(meshKey)}
              onPick={(pick) => {
                setSelected(pick.target);
              }}
            />
          ))}
        </group>
      </Bvh>

      {hoveredPicks.map((pick) => (
        <HoveredMeshOverlay
          key={pick.target.meshKey}
          pick={pick}
          hoveredMeshKey={pick.target.meshKey}
          hoveredSource={hoveredSource}
        />
      ))}

      {selectedPicks.map((pick) => (
        <SelectedMeshOverlay
          key={pick.target.meshKey}
          pick={pick}
          selectedMeshKey={pick.target.meshKey}
        />
      ))}
    </>
  );
}
