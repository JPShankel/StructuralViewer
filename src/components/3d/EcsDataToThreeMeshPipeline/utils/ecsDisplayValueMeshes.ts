import type {
  EcsDisplayGeometryItemDb,
  EcsDisplayValueComponentDataDb,
  EcsSerializedComponent,
  EcsSerializedEntityJson,
} from '@/types/ecs';
import { convertVertexArrayHedralInchesToThreeMeters } from '@/runtime/three/ecs/coordinates';
import { decodeLegacyFacesToIndices } from '@/runtime/three/ecs/display-value-geometry';

export type ViewFilterOptions = {
  physicalEnabled: boolean;
  analyticalEnabled: boolean;
};

export type EcsDisplayValueMeshThree = {
  applicationId: string;
  meshKey: string;
  positions: Float32Array;
  indices: Uint32Array | null;
  color: string;
  opacity: number;
};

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
  // Forward-compat heuristic: any Analytical* component/tag.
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

function entityPassesViewFilter(parsed: EcsSerializedEntityJson, opts: ViewFilterOptions): boolean {
  const { physicalEnabled, analyticalEnabled } = opts;
  if (!physicalEnabled && !analyticalEnabled) return false;

  const isPhys = isPhysicalEntity(parsed);
  const isAnal = isAnalyticalEntity(parsed);

  if ((isPhys && !physicalEnabled) || (isAnal && !analyticalEnabled)) {
    // If entity is categorized but disabled, skip.
    return false;
  }

  // If uncategorized, treat as physical when physical enabled (default physical view).
  if (!isPhys && !isAnal && !physicalEnabled) return false;

  return true;
}

/**
 * Single source of truth for extracting DisplayValue geometry from ECS entities.
 * Returns "Three-ready" buffers:
 * - positions: Float32Array in meters with handedness conversion applied
 * - indices: Uint32Array decoded from legacy faces (or null if none)
 */
export function collectEcsDisplayValueMeshesThree(
  entitiesByApplicationId: Record<string, { jsonData: string }>,
  opts: ViewFilterOptions
): EcsDisplayValueMeshThree[] {
  const out: EcsDisplayValueMeshThree[] = [];

  for (const [appId, row] of Object.entries(entitiesByApplicationId)) {
    const parsed = safeParseEntityJson(row.jsonData);
    if (!parsed) continue;
    if (!entityPassesViewFilter(parsed, opts)) continue;

    const dv = extractDisplayValue(parsed);
    if (!dv?.geometry || !Array.isArray(dv.geometry) || dv.geometry.length === 0) continue;

    for (let i = 0; i < dv.geometry.length; i++) {
      const g = normalizeGeometryItem(dv.geometry[i] as any);
      if (!g?.meshVertices || !g.meshFaces) continue;

      const positions = convertVertexArrayHedralInchesToThreeMeters(g.meshVertices);
      const decoded = decodeLegacyFacesToIndices(g.meshFaces);
      const indices = decoded.length > 0 ? decoded : null;

      out.push({
        applicationId: appId,
        meshKey: `${appId}:${i}`,
        positions,
        indices,
        color: g.color,
        opacity: g.opacity,
      });
    }
  }

  return out;
}

