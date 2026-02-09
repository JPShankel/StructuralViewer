import { Outlines, Bvh } from '@react-three/drei';
import * as THREE from 'three';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Matrix4,
  MeshLambertMaterial,
} from 'three';

import { useEcsStore } from '@/contexts/ECSContext';
import { useSelectionStore } from '@/contexts/SelectionContext';
import { useLayersVisibilityStore } from '@/stores/layers-visibility-store';
import { useViewOptionsStore } from '@/stores/view-options-store';
import { collectEcsDisplayValueMeshesThree } from './utils/ecsDisplayValueMeshes';

import { logInstancingAuditSummary } from './utils/instancingAudit';
import { InstancedMeshBucket } from './MeshBuckets/InstancedMeshBucket';
import { UniqueMeshBucket } from './MeshBuckets/UniqueMeshBucket';
import type { Bucket, Pick, PickTarget } from './MeshBuckets/types';

type Disposables = {
  geometries: BufferGeometry[];
  materials: MeshLambertMaterial[];
};

type BucketBuild = {
  bucketKey: string;
  geometryKey: string;
  materialKey: string;
  templatePositions: Float32Array;
  templateIndices: Uint32Array | null;
  material: MeshLambertMaterial;
  baseMatrices: Matrix4[];
  targets: PickTarget[];
};

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

function createLambertMaterialResolver(disposables: Disposables) {
  const materialCache = new Map<string, MeshLambertMaterial>();
  const fallbackMaterial = new MeshLambertMaterial({ color: 0xffffff, side: DoubleSide });
  disposables.materials.push(fallbackMaterial);

  const getOrCreate = (colorHex: string, opacity: number) => {
    const key = `${colorHex}|${opacity}`;
    const cached = materialCache.get(key);
    if (cached) return cached;

    const a = clamp01(opacity);
    const mat = new MeshLambertMaterial({
      color: new Color(colorHex),
      transparent: a < 1,
      opacity: a,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetUnits: 1,
      // IMPORTANT:
      // Avoid per-material randomness here. On Windows (ANGLE/D3D11) this can generate a huge number
      // of unique RasterizerState objects (one per distinct polygon offset), eventually failing with
      // "Error allocating RasterizerState" and causing rendering/material glitches after refresh.
      polygonOffsetFactor: 1,
    });

    materialCache.set(key, mat);
    disposables.materials.push(mat);
    return mat;
  };

  const resolveForEcsItem = (item: { color?: unknown; opacity?: unknown }) => {
    const c = typeof item.color === 'string' ? item.color : '#9fb7ff';
    const o = typeof item.opacity === 'number' ? item.opacity : 1;
    return getOrCreate(c, o);
  };

  return { resolveForEcsItem };
}

function buildGeometryFromEcsBuffers(
  positions: Float32Array,
  indices: Uint32Array | null,
  disposables: Disposables,
): BufferGeometry | null {
  if (!positions || positions.length === 0) return null;
  const geometry = new BufferGeometry();
  disposables.geometries.push(geometry);

  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));

  if (indices && indices.length > 0) {
    geometry.setIndex(new BufferAttribute(indices, 1));
  }

  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  geometry.computeVertexNormals();
  return geometry;
}


// Fast, low-collision-enough hash for keys (NOT crypto).
function fnv1a32Update(hash: number, v: number) {
  hash ^= v >>> 0;
  return (hash * 16777619) >>> 0;
}

function hashFloat32ArraySampled(a: Float32Array, maxSamples: number) {
  if (!a || a.length === 0) return 0;
  let hash = 2166136261 >>> 0;
  const n = a.length;
  const step = Math.max(1, Math.floor(n / maxSamples));
  for (let i = 0; i < n; i += step) {
    const v = a[i] ?? 0;
    const q = ((v * 1e6) | 0) >>> 0;
    hash = fnv1a32Update(hash, q);
  }
  hash = fnv1a32Update(hash, n);
  return hash >>> 0;
}

function hashUint32ArraySampled(a: Uint32Array | null, maxSamples: number) {
  if (!a || a.length === 0) return 0;
  let hash = 2166136261 >>> 0;
  const n = a.length;
  const step = Math.max(1, Math.floor(n / maxSamples));
  for (let i = 0; i < n; i += step) {
    hash = fnv1a32Update(hash, a[i] ?? 0);
  }
  hash = fnv1a32Update(hash, n);
  return hash >>> 0;
}

function computeBboxCenter(positions: Float32Array) {
  let minX = Infinity,
    minY = Infinity,
    minZ = Infinity;
  let maxX = -Infinity,
    maxY = -Infinity,
    maxZ = -Infinity;

  for (let i = 0; i + 2 < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const z = positions[i + 2];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  return { cx, cy, cz };
}

function subtractTranslation(positions: Float32Array, t: { cx: number; cy: number; cz: number }) {
  const out = new Float32Array(positions.length);
  for (let i = 0; i + 2 < positions.length; i += 3) {
    out[i] = positions[i] - t.cx;
    out[i + 1] = positions[i + 1] - t.cy;
    out[i + 2] = positions[i + 2] - t.cz;
  }
  return out;
}

export function EcsMeshEngine() {
  const status = useEcsStore((s) => s.status);
  const entitiesByApplicationId = useEcsStore((s) => s.entitiesByApplicationId);
  const physicalEnabled = useViewOptionsStore((s) => s.physical);
  const analyticalEnabled = useViewOptionsStore((s) => s.analytical);
  const entityVisibility = useLayersVisibilityStore((s) => s.entityVisibility);

  const setSelected = useSelectionStore((s) => s.setSelected);
  const setHovered = useSelectionStore((s) => s.setHovered);
  const clearHoveredIfMatches = useSelectionStore((s) => s.clearHoveredIfMatches);

  const [build, setBuild] = useState<{ buckets: Bucket[]; disposables: Disposables } | null>(null);
  const [selectedPickCache, setSelectedPickCache] = useState<Pick | null>(null);
  const [hoveredPickCache, setHoveredPickCache] = useState<Pick | null>(null);
  const hiddenMatrix = useMemo(() => new Matrix4().makeScale(0, 0, 0), []);

  // Global hover/selection is the source of truth for "state".
  // Local `selectedPickCache`/`hoveredPickCache` are only used to render geometry+matrix overlays.
  const hoveredTarget = useSelectionStore((s) => s.hovered);
  const selectedTarget = useSelectionStore((s) => s.selected);
  const hoveredMeshKey = hoveredTarget?.meshKey ?? null;
  const selectedMeshKey = selectedTarget?.meshKey ?? null;

  const buildRef = useRef(build);
  buildRef.current = build;

  useEffect(() => {
    // Unmount cleanup.
    return () => {
      const b = buildRef.current;
      if (!b) return;
      for (const g of b.disposables.geometries) g.dispose();
      for (const m of b.disposables.materials) m.dispose();
    };
  }, []);

  useEffect(() => {
    if (status !== 'ready') return;
    if (!physicalEnabled && !analyticalEnabled) return;

    let cancelled = false;
    setBuild(null);

    const run = async () => {
      const disposables: Disposables = { geometries: [], materials: [] };
      const materialResolver = createLambertMaterialResolver(disposables);

      // bucketKey -> bucket build info
      const bucketMap = new Map<string, BucketBuild>();

      const parts = collectEcsDisplayValueMeshesThree(entitiesByApplicationId, {
        physicalEnabled,
        analyticalEnabled,
      });
      for (const p of parts) {
        if (cancelled) return;

        const positionsWorld = p.positions;
        const indicesOrNull = p.indices;

        // Always use translate-normalized instancing keys (Mode B):
        // bucket by (shape) and store translation as instance matrix.
        const center = computeBboxCenter(positionsWorld);
        const templatePositions = subtractTranslation(positionsWorld, center);
        const baseMatrix = new Matrix4().makeTranslation(center.cx, center.cy, center.cz);

        const pHash = hashFloat32ArraySampled(templatePositions, 64).toString(16);
        const iHash = hashUint32ArraySampled(indicesOrNull, 64).toString(16);
        const geometryKey = `p${templatePositions.length}:i${indicesOrNull?.length ?? 0}:ph${pHash}:ih${iHash}`;

        const materialKey = `c:${p.color}:o:${clamp01(p.opacity)}`;
        const bucketKey = `${materialKey}|${geometryKey}`;

        let bucket = bucketMap.get(bucketKey);
        if (!bucket) {
          bucket = {
            bucketKey,
            geometryKey,
            materialKey,
            templatePositions,
            templateIndices: indicesOrNull,
            material: materialResolver.resolveForEcsItem({ color: p.color, opacity: p.opacity }),
            baseMatrices: [],
            targets: [],
          };
          bucketMap.set(bucketKey, bucket);
        }

        bucket.baseMatrices.push(baseMatrix);
        bucket.targets.push({ applicationId: p.applicationId, meshKey: p.meshKey });
      }

      // ---- Instancing audit (bucketKey = materialKey|geometryKey) ----
      // Adapt to the audit logger shape (it only cares about `bucketKey` + `matrices.length`).
      const auditMap = new Map<string, { bucketKey: string; matrices: ArrayLike<unknown> }>();
      for (const [k, b] of bucketMap) {
        auditMap.set(k, { bucketKey: b.bucketKey, matrices: b.baseMatrices });
      }
      logInstancingAuditSummary(auditMap, { topN: 20 });

      // Build one shared geometry per bucket.
      const buckets: Bucket[] = [];
      for (const b of bucketMap.values()) {
        const geometry = buildGeometryFromEcsBuffers(
          b.templatePositions,
          b.templateIndices,
          disposables,
        );
        if (!geometry) continue;
        buckets.push({
          bucketKey: b.bucketKey,
          geometryKey: b.geometryKey,
          materialKey: b.materialKey,
          geometry,
          material: b.material,
          baseMatrices: b.baseMatrices,
          targets: b.targets,
        });
      }

      if (cancelled) {
        for (const g of disposables.geometries) g.dispose();
        for (const m of disposables.materials) m.dispose();
        return;
      }

      setBuild((prev) => {
        if (prev) {
          for (const g of prev.disposables.geometries) g.dispose();
          for (const m of prev.disposables.materials) m.dispose();
        }
        return { buckets, disposables };
      });

      // eslint-disable-next-line no-console
      console.log('[ecs-instanced] done', {
        buckets: buckets.length,
        instances: buckets.reduce((acc, b) => acc + b.baseMatrices.length, 0),
      });
    };

    run().catch(console.error);

    return () => {
      cancelled = true;
    };
  }, [analyticalEnabled, entitiesByApplicationId, physicalEnabled, status]);

  const buckets = build?.buckets ?? [];
  if (buckets.length === 0) return null;

  // If the number of instances is greater than the threshold, use instancing.
  const INSTANCING_THRESHOLD = 1;
  const instancedBuckets = buckets.filter((b) => b.baseMatrices.length > INSTANCING_THRESHOLD);
  const uniqueBuckets = buckets.filter((b) => b.baseMatrices.length <= INSTANCING_THRESHOLD);

  const stableHoveredPick =
    hoveredPickCache && hoveredMeshKey && hoveredPickCache.target.meshKey === hoveredMeshKey
      ? hoveredPickCache
      : null;
  const stableSelectedPick =
    selectedPickCache && selectedMeshKey && selectedPickCache.target.meshKey === selectedMeshKey
      ? selectedPickCache
      : null;

  const getHighlightMaterial = (meshKey: string) => {
    const isSel = selectedMeshKey != null && meshKey === selectedMeshKey;
    const isHov = hoveredMeshKey != null && meshKey === hoveredMeshKey;
    const displayColor = isSel ? '#ffd166' : isHov ? '#7bdff2' : 'red';
    const emissive = isSel ? '#ff9f1c' : isHov ? '#2ec4b6' : '#000000';
    const emissiveIntensity = isSel ? 0.35 : isHov ? 0.25 : 0;
    return { displayColor, emissive, emissiveIntensity };
  };
  return (
    <>
      <Bvh firstHitOnly>
        <group name="instanced-recreated-root">
          {instancedBuckets.map((b) => (
            <InstancedMeshBucket
              key={b.bucketKey}
              bucket={b}
              hiddenMatrix={hiddenMatrix}
              entityVisibility={entityVisibility}
              onHover={(target) => setHovered(target)}
              onClearHover={() => setHovered(null)}
              onHoverPick={setHoveredPickCache}
              onPick={(pick) => {
                setSelectedPickCache(pick);
                setSelected(pick.target);
              }}
            />
          ))}
          {uniqueBuckets.map((b) => (
            <UniqueMeshBucket
              key={`${b.bucketKey}:unique`}
              bucket={b}
              entityVisibility={entityVisibility}
              onHover={(target) => setHovered(target)}
              onUnhover={(meshKey) => clearHoveredIfMatches(meshKey)}
              onHoverPick={setHoveredPickCache}
              onPick={(pick) => {
                setSelectedPickCache(pick);
                setSelected(pick.target);
              }}
            />
          ))}
        </group>
      </Bvh>

      {stableHoveredPick && (
        <mesh
          geometry={stableHoveredPick.geometry}
          matrix={stableHoveredPick.matrixWorld}
          matrixAutoUpdate={false}
        >
          {(() => {
            const { displayColor, emissive, emissiveIntensity } = getHighlightMaterial(
              stableHoveredPick.target.meshKey,
            );
            return (
              <meshStandardMaterial
                color={new THREE.Color(displayColor)}
                transparent={true}
                opacity={0.4}
                roughness={0.6}
                metalness={0.0}
                emissive={new THREE.Color(emissive)}
                emissiveIntensity={emissiveIntensity}
              />
            );
          })()}
          <Outlines thickness={1.5} color="#7bdff2" />
        </mesh>
      )}

      {stableSelectedPick && (
        <mesh
          geometry={stableSelectedPick.geometry}
          matrix={stableSelectedPick.matrixWorld}
          matrixAutoUpdate={false}
        >
          {(() => {
            const { displayColor, emissive, emissiveIntensity } = getHighlightMaterial(
              stableSelectedPick.target.meshKey,
            );
            return (
              <meshStandardMaterial
                color={new THREE.Color(displayColor)}
                transparent={true}
                opacity={0.4}
                roughness={0.6}
                metalness={0.0}
                emissive={new THREE.Color(emissive)}
                emissiveIntensity={emissiveIntensity}
              />
            );
          })()}
          <Outlines thickness={2} color="white" />
        </mesh>
      )}
    </>
  );
}
