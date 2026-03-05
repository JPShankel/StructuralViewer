import { Bvh } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useControls } from 'leva';
import { useEffect, useMemo, useRef, useState } from 'react';

import { useEcsStore } from '@/contexts/ECSContext';
import { useViewOptionsStore } from '@/contexts/ViewOptionsContext';
import { useClippingBoxStore } from '@/stores/clipping-box-store';
import { useLayersVisibilityStore } from '@/stores/layers-visibility-store';
import { useOrbitDragStore } from '@/stores/orbit-drag-store';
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
  // While clipping gizmo is active, mesh picking must be disabled so gizmo handles win pointer intent.
  const disablePicking = useClippingBoxStore((s) => s.boxesByViewportId[viewportId]?.enabled ?? false);

  const setSelected = useSelectionStore((s) => s.setSelected);
  const setHovered = useSelectionStore((s) => s.setHovered);
  const clearHoveredIfMatches = useSelectionStore((s) => s.clearHoveredIfMatches);
  const orbitIsDragging = useOrbitDragStore((s) => s.orbitIsDragging);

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

  useEffect(() => {
    if (disablePicking) {
      setHovered(null);
    }
  }, [disablePicking, setHovered]);

  // Global hover/selection is the source of truth for "which mesh is hovered/selected" (ids only).
  const hoveredTarget = useSelectionStore((s) => s.hovered);
  const selectedTarget = useSelectionStore((s) => s.selected);

  // ______ Bucket data _____________________________________________________________________________________
  const buckets = build?.buckets ?? [];

  // ______ selected/hovered mesh lookup _____________________________________________________________________________________
  // Build once per render-state change. This keeps hook order stable while avoiding
  // repeated O(bucket * targets) scans for hovered+selected lookups.
  // pickByApplicationId: first Pick per applicationId so sidebar hover/selection (which set meshKey === applicationId) resolve in the 3D scene.
  const { pickByMeshKey, pickByApplicationId } = useMemo(() => {
    const byKey = new Map<string, Pick>();
    const byAppId = new Map<string, Pick>();
    for (const b of buckets) {
      for (let i = 0; i < b.targets.length; i++) {
        const target = b.targets[i] as PickTarget | undefined;
        if (!target) continue;
        const matrix = b.baseMatrices[i];
        if (!matrix) continue;
        const visible = entityVisibility[target.applicationId] ?? true;
        if (!visible) continue;
        const pick: Pick = {
          geometry: b.geometry,
          matrixWorld: matrix.clone(),
          target,
        };
        if (!byKey.has(target.meshKey)) byKey.set(target.meshKey, pick);
        if (!byAppId.has(target.applicationId)) byAppId.set(target.applicationId, pick);
      }
    }
    return { pickByMeshKey: byKey, pickByApplicationId: byAppId };
  }, [buckets, entityVisibility]);

  if (buckets.length === 0) return null;

  const stableHoveredPick =
    hoveredTarget != null
      ? (pickByMeshKey.get(hoveredTarget.meshKey) ?? pickByApplicationId.get(hoveredTarget.applicationId) ?? null)
      : null;
  const stableSelectedPick =
    selectedTarget != null
      ? (pickByMeshKey.get(selectedTarget.meshKey) ?? pickByApplicationId.get(selectedTarget.applicationId) ?? null)
      : null;
  const effectiveHoveredMeshKey = stableHoveredPick?.target.meshKey ?? null;
  const effectiveSelectedMeshKey = stableSelectedPick?.target.meshKey ?? null;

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
              disablePicking={disablePicking}
              entityVisibility={entityVisibility}
              interactionsEnabled={!orbitIsDragging}
              onHover={(target) => setHovered(target)}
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
              disablePicking={disablePicking}
              materialMode={uniqueMeshesMaterial as 'original' | 'red'}
              entityVisibility={entityVisibility}
              interactionsEnabled={!orbitIsDragging}
              onHover={(target) => setHovered(target)}
              onUnhover={(meshKey) => clearHoveredIfMatches(meshKey)}
              onPick={(pick) => {
                setSelected(pick.target);
              }}
            />
          ))}
        </group>
      </Bvh>

      {stableHoveredPick && (
        <HoveredMeshOverlay pick={stableHoveredPick} hoveredMeshKey={effectiveHoveredMeshKey} />
      )}

      {stableSelectedPick && (
        <SelectedMeshOverlay pick={stableSelectedPick} selectedMeshKey={effectiveSelectedMeshKey} />
      )}
    </>
  );
}
