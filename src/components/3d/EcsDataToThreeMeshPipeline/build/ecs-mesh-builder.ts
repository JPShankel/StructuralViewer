import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Matrix4,
  MeshLambertMaterial,
} from 'three';

import { collectEcsDisplayValueMeshesThree } from '../utils/ecsDisplayValueMeshes';
// import { logInstancingAuditSummary } from '../utils/instancingAudit';
import type { Bucket, PickTarget } from '../utils/types';
import type { BuildResult, Disposables } from './types';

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

export function buildBucketsFromEcs(
  entitiesByApplicationId: Record<string, { jsonData: string }>,
  physicalEnabled: boolean,
  analyticalEnabled: boolean,
): BuildResult {
  const disposables: Disposables = { geometries: [], materials: [] };
  const materialResolver = createLambertMaterialResolver(disposables);

  // bucketKey -> bucket build info
  const bucketMap = new Map<string, BucketBuild>();

  const parts = collectEcsDisplayValueMeshesThree(entitiesByApplicationId, {
    physicalEnabled,
    analyticalEnabled,
  });

  if (parts.length === 0 && Object.keys(entitiesByApplicationId).length > 0) {
    try {
      const sampleId = Object.keys(entitiesByApplicationId)[0];
      const sampleRow = entitiesByApplicationId[sampleId];
      const sampleJson = sampleRow?.jsonData ?? '';
      const sampleKeys = sampleJson.length > 0 ? Object.keys(JSON.parse(sampleJson) as object) : [];
      console.warn('[EcsMeshEngine] No geometry produced from ECS entities. Sample entity keys:', sampleKeys);
    } catch (_) {
      console.warn('[EcsMeshEngine] No geometry produced from ECS entities; could not inspect sample JSON.');
    }
  }

  for (const p of parts) {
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
  // logInstancingAuditSummary(auditMap, { topN: 20 });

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

  return { buckets, disposables };
}
