import { Outlines, Bvh } from '@react-three/drei';
import { button, useControls } from 'leva';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
} from 'three';

import { useEcsStore } from '@/contexts/ECSContext';
import { useSelectionStore } from '@/contexts/SelectionContext';
import { useLayersVisibilityStore } from '@/stores/layers-visibility-store';
import { useViewOptionsStore } from '@/stores/view-options-store';
import type { EcsDisplayGeometryItemDb, EcsDisplayValueComponentDataDb, EcsSerializedComponent, EcsSerializedEntityJson } from '@/types/ecs';
import { decodeLegacyFacesToIndices } from '@/runtime/three/ecs/display-value-geometry';
import { convertVertexArrayHedralInchesToThreeMeters } from '@/runtime/three/ecs/coordinates';

import { logInstancingAuditSummary } from './utils/instancingAudit';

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

type Bucket = {
  bucketKey: string;
  geometryKey: string;
  materialKey: string;
  geometry: BufferGeometry;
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
  disposables: Disposables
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

type PickTarget = {
  applicationId: string;
  meshKey: string;
};

type Pick = { geometry: BufferGeometry; matrixWorld: Matrix4; target: PickTarget };

function InstancedBucket({
  bucket,
  hiddenMatrix,
  entityVisibility,
  onPick,
  onHover,
  onClearHover,
  onHoverPick,
}: {
  bucket: Bucket;
  hiddenMatrix: Matrix4;
  entityVisibility: Record<string, boolean>;
  onPick: (pick: Pick) => void;
  onHover: (target: PickTarget) => void;
  onClearHover: () => void;
  onHoverPick: (pick: Pick | null) => void;
}) {
  const ref = useRef<InstancedMesh | null>(null);
  const tmpInstanceMatrix = useMemo(() => new Matrix4(), []);
  const tmpWorldMatrix = useMemo(() => new Matrix4(), []);

  // Keep constructor args stable; changing args causes R3F to recreate the underlying Three object.
  const args = useMemo(
    () => [bucket.geometry, bucket.material, bucket.baseMatrices.length] as const,
    [bucket.geometry, bucket.material, bucket.baseMatrices.length],
  );

  // Populate instance matrices on bucket build OR visibility changes.
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const count = bucket.baseMatrices.length;
    for (let i = 0; i < count; i++) {
      const target = bucket.targets[i];
      const visible = target ? (entityVisibility[target.applicationId] ?? true) : true;
      mesh.setMatrixAt(i, visible ? bucket.baseMatrices[i] : hiddenMatrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [bucket, entityVisibility, hiddenMatrix]);

  return (
    <instancedMesh
      // eslint-disable-next-line react/no-unknown-property
      ref={ref}
      args={args}
      frustumCulled={false}
      name={`instanced:${bucket.bucketKey}`}
      onPointerMove={(e) => {
        e.stopPropagation();
        const mesh = ref.current;
        const instanceId = (e as any)?.instanceId;
        if (!mesh || typeof instanceId !== 'number') return;
        const target = bucket.targets[instanceId];
        if (!target) return;
        onHover(target);

        mesh.getMatrixAt(instanceId, tmpInstanceMatrix);
        tmpWorldMatrix.multiplyMatrices(mesh.matrixWorld, tmpInstanceMatrix);
        onHoverPick({ geometry: mesh.geometry as BufferGeometry, matrixWorld: tmpWorldMatrix.clone(), target });
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onClearHover();
        onHoverPick(null);
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        const mesh = ref.current;
        const instanceId = (e as any)?.instanceId;
        if (!mesh || typeof instanceId !== 'number') return;
        const target = bucket.targets[instanceId];
        if (!target) return;
        mesh.getMatrixAt(instanceId, tmpInstanceMatrix);
        tmpWorldMatrix.multiplyMatrices(mesh.matrixWorld, tmpInstanceMatrix);
        onPick({ geometry: mesh.geometry as BufferGeometry, matrixWorld: tmpWorldMatrix.clone(), target });
      }}
    />
  );
}

function UninstancedBucketMeshes({
  bucket,
  materialMode,
  entityVisibility,
  onPick,
  onHover,
  onUnhover,
  onHoverPick,
}: {
  bucket: Bucket;
  materialMode: 'original' | 'red';
  entityVisibility: Record<string, boolean>;
  onPick: (pick: Pick) => void;
  onHover: (target: PickTarget) => void;
  onUnhover: (meshKey: string) => void;
  onHoverPick: (pick: Pick | null) => void;
}) {
  const redMaterial = useMemo(
    () =>
      new MeshLambertMaterial({
        color: 0xff0000,
        side: DoubleSide,
        polygonOffset: true,
        polygonOffsetUnits: 1,
        polygonOffsetFactor: 0,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      redMaterial.dispose();
    };
  }, [redMaterial]);

  return (
    <>
      {bucket.baseMatrices.map((matrix, i) => {
        const target = bucket.targets[i];
        if (!target) return null;
        const visible = entityVisibility[target.applicationId] ?? true;
        if (!visible) return null;

        return (
          <mesh
            key={`${bucket.bucketKey}:${i}`}
            geometry={bucket.geometry}
            material={materialMode === 'red' ? redMaterial : bucket.material}
            matrix={matrix}
            matrixAutoUpdate={false}
            frustumCulled={false}
            name={`mesh:${bucket.bucketKey}:${i}`}
            userData={{ hedral: target }}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHover(target);
              const obj: any = e.object;
              if (obj?.geometry) {
                obj.updateWorldMatrix?.(true, false);
                onHoverPick({
                  geometry: obj.geometry as BufferGeometry,
                  matrixWorld: obj.matrixWorld.clone(),
                  target,
                });
              }
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              onUnhover(target.meshKey);
              onHoverPick(null);
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              const obj: any = e.object;
              if (!obj?.geometry) return;
              obj.updateWorldMatrix?.(true, false);
              onPick({
                geometry: obj.geometry as BufferGeometry,
                matrixWorld: obj.matrixWorld.clone(),
                target,
              });
            }}
          />
        );
      })}
    </>
  );
}

const PHYSICAL_TAG = 'Hedral.EntityCore.Engine.Core.PhysicalTag';

function safeParseEntityJson(raw: string): EcsSerializedEntityJson | null {
  try {
    return JSON.parse(raw) as EcsSerializedEntityJson;
  } catch {
    return null;
  }
}

function findUniqueComponent<TData = unknown>(
  parsed: EcsSerializedEntityJson,
  typeSuffix: string
): EcsSerializedComponent<string, TData> | null {
  const uc = parsed.uc;
  if (!Array.isArray(uc)) return null;
  for (const w of uc) {
    const t = (w as any)?._t;
    if (typeof t === 'string' && (t === typeSuffix || t.endsWith(typeSuffix) || t.includes(typeSuffix))) {
      return w as any;
    }
  }
  return null;
}

function isPhysicalEntity(parsed: EcsSerializedEntityJson): boolean {
  return Array.isArray(parsed.tags) && parsed.tags.includes(PHYSICAL_TAG);
}

function isAnalyticalEntity(parsed: EcsSerializedEntityJson): boolean {
  const hay = JSON.stringify(parsed.uc ?? []);
  if (hay.includes('Analytical')) return true;
  return (parsed.tags ?? []).some((t) => typeof t === 'string' && t.includes('Analytical'));
}

function extractDisplayValue(parsed: EcsSerializedEntityJson): EcsDisplayValueComponentDataDb | null {
  const w = findUniqueComponent<EcsDisplayValueComponentDataDb>(parsed, 'DisplayValueComponent');
  return w?.d ?? null;
}

function normalizeGeometryItem(item: EcsDisplayGeometryItemDb): {
  meshVertices?: number[];
  meshFaces?: number[];
  color: string;
  opacity: number;
} | null {
  if (!item) return null;
  const mesh = (item as any).mesh;
  const vertices = mesh?.vertices;
  const faces = mesh?.faces;
  if (!Array.isArray(vertices) || !Array.isArray(faces)) return null;
  return {
    meshVertices: vertices,
    meshFaces: faces,
    color: (item as any).color ?? '#9fb7ff',
    opacity: typeof (item as any).opacity === 'number' ? (item as any).opacity : 1,
  };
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

export function InstancedRecreatedElementsRenderer({ minSimilarInstances = 1 }: { minSimilarInstances?: number }) {
  const [rebuildToken, setRebuildToken] = useState(0);

  const status = useEcsStore((s) => s.status);
  const entitiesByApplicationId = useEcsStore((s) => s.entitiesByApplicationId);
  const physicalEnabled = useViewOptionsStore((s) => s.physical);
  const analyticalEnabled = useViewOptionsStore((s) => s.analytical);
  const entityVisibility = useLayersVisibilityStore((s) => s.entityVisibility);

  const setHovered = useSelectionStore((s) => s.setHovered);
  const clearHoveredIfMatches = useSelectionStore((s) => s.clearHoveredIfMatches);
  const setSelectedTarget = useSelectionStore((s) => s.setSelected);

  const { uninstancedMaterial, threshold, keyMode } = useControls('ECS Instancing', {
    threshold: {
      value: minSimilarInstances,
      min: 1,
      max: 50,
      step: 1,
    },
    uninstancedMaterial: {
      value: 'original' as 'original' | 'red',
      options: { original: 'original', red: 'red' },
    },
    keyMode: {
      value: 'translateNormalized' as 'exact' | 'translateNormalized',
      options: { exact: 'exact', translateNormalized: 'translateNormalized' },
    },
    regenerate: button(() => setRebuildToken((t) => t + 1)),
  });

  const [build, setBuild] = useState<{ buckets: Bucket[]; disposables: Disposables } | null>(null);
  const [selected, setSelected] = useState<Pick | null>(null);
  const [hoveredPick, setHoveredPick] = useState<Pick | null>(null);
  const hiddenMatrix = useMemo(() => new Matrix4().makeScale(0, 0, 0), []);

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

      for (const [appId, row] of Object.entries(entitiesByApplicationId)) {
        if (cancelled) return;

        const parsed = safeParseEntityJson(row.jsonData);
        if (!parsed) continue;

        const isPhys = isPhysicalEntity(parsed);
        const isAnal = isAnalyticalEntity(parsed);
        if ((isPhys && !physicalEnabled) || (isAnal && !analyticalEnabled)) continue;
        if (!isPhys && !isAnal && !physicalEnabled) continue;

        const dv = extractDisplayValue(parsed);
        if (!dv?.geometry || !Array.isArray(dv.geometry) || dv.geometry.length === 0) continue;

        for (let i = 0; i < dv.geometry.length; i++) {
          const g = normalizeGeometryItem(dv.geometry[i] as any);
          if (!g?.meshVertices || !g.meshFaces) continue;

          const positionsWorld = convertVertexArrayHedralInchesToThreeMeters(g.meshVertices);
          const indices = decodeLegacyFacesToIndices(g.meshFaces);
          const indicesOrNull = indices.length > 0 ? indices : null;

          let templatePositions = positionsWorld;
          let baseMatrix = new Matrix4();
          if (keyMode === 'translateNormalized') {
            const center = computeBboxCenter(positionsWorld);
            templatePositions = subtractTranslation(positionsWorld, center);
            baseMatrix = new Matrix4().makeTranslation(center.cx, center.cy, center.cz);
          }

          const pHash = hashFloat32ArraySampled(templatePositions, 64).toString(16);
          const iHash = hashUint32ArraySampled(indicesOrNull, 64).toString(16);
          const geometryKey = `p${templatePositions.length}:i${indicesOrNull?.length ?? 0}:ph${pHash}:ih${iHash}`;

          const materialKey = `c:${g.color}:o:${clamp01(g.opacity)}`;
          const bucketKey = `${materialKey}|${geometryKey}`;

          let bucket = bucketMap.get(bucketKey);
          if (!bucket) {
            bucket = {
              bucketKey,
              geometryKey,
              materialKey,
              templatePositions,
              templateIndices: indicesOrNull,
              material: materialResolver.resolveForEcsItem({ color: g.color, opacity: g.opacity }),
              baseMatrices: [],
              targets: [],
            };
            bucketMap.set(bucketKey, bucket);
          }

          const meshKey = `${appId}:${i}`;
          bucket.baseMatrices.push(baseMatrix);
          bucket.targets.push({ applicationId: appId, meshKey });
        }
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
        const geometry = buildGeometryFromEcsBuffers(b.templatePositions, b.templateIndices, disposables);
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
  }, [analyticalEnabled, entitiesByApplicationId, keyMode, physicalEnabled, rebuildToken, status]);

  const buckets = build?.buckets ?? [];
  if (buckets.length === 0) return null;

  const t = Number.isFinite(threshold) ? Math.max(1, Math.floor(threshold)) : 1;
  const instancedBuckets = buckets.filter((b) => b.baseMatrices.length > t);
  const uninstancedBuckets = buckets.filter((b) => b.baseMatrices.length <= t);

  return (
    <>
      <Bvh firstHitOnly>
        <group name="instanced-recreated-root">
          {instancedBuckets.map((b) => (
            <InstancedBucket
              key={b.bucketKey}
              bucket={b}
              hiddenMatrix={hiddenMatrix}
              entityVisibility={entityVisibility}
              onHover={(target) => setHovered(target)}
              onClearHover={() => setHovered(null)}
              onHoverPick={setHoveredPick}
              onPick={(pick) => {
                setSelected(pick);
                setSelectedTarget(pick.target);
              }}
            />
          ))}
          {uninstancedBuckets.map((b) => (
            <UninstancedBucketMeshes
              key={`${b.bucketKey}:uninstanced`}
              bucket={b}
              materialMode={uninstancedMaterial as 'original' | 'red'}
              entityVisibility={entityVisibility}
              onHover={(target) => setHovered(target)}
              onUnhover={(meshKey) => clearHoveredIfMatches(meshKey)}
              onHoverPick={setHoveredPick}
              onPick={(pick) => {
                setSelected(pick);
                setSelectedTarget(pick.target);
              }}
            />
          ))}
        </group>
      </Bvh>

      {hoveredPick && (
        <mesh geometry={hoveredPick.geometry} matrix={hoveredPick.matrixWorld} matrixAutoUpdate={false} renderOrder={998}>
          <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} />
          <Outlines thickness={1.5} color="#7bdff2" />
        </mesh>
      )}

      {selected && (
        <mesh
          geometry={selected.geometry}
          matrix={selected.matrixWorld}
          matrixAutoUpdate={false}
          renderOrder={999}
        >
          <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} />
          <Outlines thickness={2} color="white" />
        </mesh>
      )}
    </>
  );
}
