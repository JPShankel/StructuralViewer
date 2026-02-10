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

/** C# JSON often uses PascalCase; accept both. */
function getUniqueComponents(parsed: Record<string, unknown>): unknown[] {
  const uc = (parsed as any).uc ?? (parsed as any).Uc;
  return Array.isArray(uc) ? uc : [];
}

function getTags(parsed: Record<string, unknown>): string[] {
  const tags = (parsed as any).tags ?? (parsed as any).Tags ?? (parsed as any).t;
  return Array.isArray(tags) ? tags : [];
}

function findUniqueComponent<TData = unknown>(
  parsed: EcsSerializedEntityJson,
  typeSuffix: string
): EcsSerializedComponent<string, TData> | null {
  const uc = getUniqueComponents(parsed as unknown as Record<string, unknown>);
  if (uc.length === 0) return null;
  for (const w of uc) {
    const comp = w as Record<string, unknown>;
    const t = (comp._t ?? comp._T ?? comp.t ?? comp.T ?? (comp as any).Type ?? (comp as any).TypeName) as string | undefined;
    if (typeof t === 'string' && (t === typeSuffix || t.endsWith(typeSuffix) || t.includes(typeSuffix))) {
      return w as EcsSerializedComponent<string, TData>;
    }
  }
  return null;
}

function isPhysicalEntity(parsed: EcsSerializedEntityJson): boolean {
  const tags = getTags(parsed as unknown as Record<string, unknown>);
  return tags.includes(PHYSICAL_TAG);
}

function isAnalyticalEntity(parsed: EcsSerializedEntityJson): boolean {
  const uc = getUniqueComponents(parsed as unknown as Record<string, unknown>);
  const hay = JSON.stringify(uc);
  if (hay.includes('Analytical')) return true;
  const tags = getTags(parsed as unknown as Record<string, unknown>);
  return tags.some((t) => typeof t === 'string' && t.includes('Analytical'));
}

function extractDisplayValue(parsed: EcsSerializedEntityJson): EcsDisplayValueComponentDataDb | null {
  const w = findUniqueComponent<EcsDisplayValueComponentDataDb>(parsed, 'DisplayValueComponent');
  if (w) {
    const data = (w as any).d ?? (w as any).D;
    if (data) {
      const geometry = data.geometry ?? data.Geometry;
      if (Array.isArray(geometry) && geometry.length > 0) return { geometry } as EcsDisplayValueComponentDataDb;
    }
  }
  return extractDisplayValueFromFlattened(parsed as unknown as Record<string, unknown>);
}

/** Fallback when entity uses flattened top-level keys (e.g. "DisplayValueComponent.geometry" as JSON string). */
function extractDisplayValueFromFlattened(parsed: Record<string, unknown>): EcsDisplayValueComponentDataDb | null {
  const raw =
    (parsed['DisplayValueComponent.geometry'] as string) ??
    (parsed['DisplayValueComponent.Geometry'] as string);
  if (typeof raw !== 'string' || !raw) return null;
  try {
    const geometry = JSON.parse(raw) as unknown[];
    if (!Array.isArray(geometry) || geometry.length === 0) return null;
    return { geometry } as EcsDisplayValueComponentDataDb;
  } catch {
    return null;
  }
}

function normalizeGeometryItem(item: EcsDisplayGeometryItemDb): {
  meshVertices?: number[];
  meshFaces?: number[];
  color: string;
  opacity: number;
} | null {
  if (!item) return null;
  const anyItem = item as any;
  const mesh = anyItem.mesh ?? anyItem.Mesh;
  let vertices = mesh?.vertices ?? mesh?.Vertices;
  let faces = mesh?.faces ?? mesh?.Faces;
  if ((!Array.isArray(vertices) || !Array.isArray(faces)) && mesh == null) {
    vertices = anyItem.vertices ?? anyItem.Vertices;
    faces = anyItem.faces ?? anyItem.Faces;
  }
  if (!Array.isArray(vertices) || !Array.isArray(faces)) return null;
  return {
    meshVertices: vertices,
    meshFaces: faces,
    color: anyItem.color ?? anyItem.Color ?? '#9fb7ff',
    opacity: typeof anyItem.opacity === 'number' ? anyItem.opacity : typeof anyItem.Opacity === 'number' ? anyItem.Opacity : 1,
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

