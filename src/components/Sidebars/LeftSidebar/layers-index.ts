import {
  isAnalyticalEntity,
  isPhysicalEntity,
} from '@/components/3d/EcsDataToThreeMeshPipeline/utils/ecsDisplayValueMeshes';
import type { HedralDbEntityRow } from '../../../types/db';
import type {
  EcsEndLevelDependencyData,
  EcsDisplayValueComponentDataDb,
  EcsLevelDefinitionComponentData,
  EcsLevelDependencyData,
  EcsSerializedComponent,
  EcsSerializedEntityJson,
  EcsStartLevelDependencyData,
} from '../../../types/ecs';

export type EcsLevelOption = {
  /** Stable applicationId of the Level entity */
  applicationId: string;
  name: string;
  elevation: number;
  sortIndex: number;
};

export type LayerEntityItem = {
  applicationId: string;
  typeId: string;
  name: string;
  levelIds: string[];
  isPhysical: boolean;
  isAnalytical: boolean;
};

export type LayersIndex = {
  levels: EcsLevelOption[];
  typeIds: string[];
  entities: LayerEntityItem[];

  entitiesByApplicationId: Record<string, LayerEntityItem>;
  byLevel: Record<string, string[]>;
  byType: Record<string, string[]>;
  byLevelType: Record<string, string[]>;
};

function safeParseEntityJson(raw: string): EcsSerializedEntityJson | null {
  try {
    return JSON.parse(raw) as EcsSerializedEntityJson;
  } catch {
    return null;
  }
}

function allComponentWrappers(parsed: EcsSerializedEntityJson): EcsSerializedComponent[] {
  const out: EcsSerializedComponent[] = [];
  if (Array.isArray(parsed.uc)) out.push(...parsed.uc);
  if (parsed.cs && typeof parsed.cs === 'object') {
    for (const arr of Object.values(parsed.cs)) {
      if (Array.isArray(arr)) out.push(...arr);
    }
  }
  return out;
}

function typeMatchesSuffix(fullType: unknown, suffix: string): boolean {
  if (typeof fullType !== 'string') return false;
  return fullType === suffix || fullType.endsWith(suffix);
}

function findFirstComponentData<T>(parsed: EcsSerializedEntityJson, typeSuffix: string): T | null {
  for (const w of allComponentWrappers(parsed)) {
    if (typeMatchesSuffix((w as any)?._t, typeSuffix)) return ((w as any)?.d ?? null) as T | null;
  }
  return null;
}

function extractLevelEntityIds(parsed: EcsSerializedEntityJson): string[] {
  const levelIds: string[] = [];
  for (const w of allComponentWrappers(parsed)) {
    const t = (w as any)?._t;
    const d = (w as any)?.d;
    if (!d || typeof d !== 'object') continue;

    if (typeMatchesSuffix(t, 'StartLevelDependency')) {
      const v = (d as Partial<EcsStartLevelDependencyData>).startLevelEntityId ?? (d as any).levelEntityId ?? (d as any).levelGuid;
      if (typeof v === 'string' && v) levelIds.push(v);
      continue;
    }

    if (typeMatchesSuffix(t, 'EndLevelDependency')) {
      const v = (d as Partial<EcsEndLevelDependencyData>).endLevelEntityId ?? (d as any).levelEntityId ?? (d as any).levelGuid;
      if (typeof v === 'string' && v) levelIds.push(v);
      continue;
    }

    if (typeMatchesSuffix(t, 'LevelDependency')) {
      const v = (d as Partial<EcsLevelDependencyData>).levelEntityId ?? (d as any).levelGuid;
      if (typeof v === 'string' && v) levelIds.push(v);
    }
  }
  return Array.from(new Set(levelIds));
}

function extractDisplayName(parsed: EcsSerializedEntityJson): string | null {
  const candidates: (string | null)[] = [];

  // Try explicit fields if present.
  const direct = (parsed as any)?.name ?? (parsed as any)?.Name;
  if (typeof direct === 'string' && direct.trim()) candidates.push(direct.trim());

  // Search component payloads for a few common string fields.
  for (const w of allComponentWrappers(parsed)) {
    const d = (w as any)?.d;
    if (!d || typeof d !== 'object') continue;
    const fields = ['name', 'Name', 'label', 'Label', 'levelName', 'gridlineName'];
    for (const f of fields) {
      const v = (d as any)[f];
      if (typeof v === 'string' && v.trim()) candidates.push(v.trim());
    }
    if (candidates.length > 0) break;
  }

  return candidates.find(Boolean) ?? null;
}

function normalizeTypeId(raw: string): string {
  return raw.trim();
}

function hasDrawableDisplayValue(parsed: EcsSerializedEntityJson): boolean {
  const dv = findFirstComponentData<EcsDisplayValueComponentDataDb>(parsed, 'DisplayValueComponent');
  if (!dv) return false;
  return Array.isArray((dv as any).geometry) && (dv as any).geometry.length > 0;
}

/**
 * Returns entity ids to sync for visibility and which should be hidden on first load
 * (entities with AnalyticalFrame, AnalyticalNode, AnalyticalShell, or other Analytical components).
 * Used to bootstrap visibility so analytical entities are hidden before the Layers tab is opened.
 */
export function getVisibilityBootstrapData(
  entitiesByApplicationId: Record<string, HedralDbEntityRow>
): { allEntityIds: string[]; defaultHiddenEntityIds: Set<string> } {
  const allEntityIds: string[] = [];
  const defaultHiddenEntityIds = new Set<string>();
  const excludedTypes = new Set<string>(['ProjectSettings', 'Report', 'Site', 'GridLine']);

  for (const [appId, row] of Object.entries(entitiesByApplicationId)) {
    const parsed = safeParseEntityJson(row.jsonData);
    if (!parsed) continue;

    const rowType = typeof row.type === 'string' ? row.type : null;
    if (rowType === 'Level') continue;
    if (rowType && excludedTypes.has(rowType)) continue;
    if (!hasDrawableDisplayValue(parsed)) continue;

    allEntityIds.push(appId);
    if (isAnalyticalEntity(parsed)) defaultHiddenEntityIds.add(appId);
  }

  return { allEntityIds, defaultHiddenEntityIds };
}

export function buildLayersIndex(entitiesByApplicationId: Record<string, HedralDbEntityRow>): LayersIndex {
  const levels: EcsLevelOption[] = [];
  const entities: LayerEntityItem[] = [];
  const excludedTypes = new Set<string>(['ProjectSettings', 'Report', 'Site', 'GridLine']);

  // 1) Extract levels
  for (const [appId, row] of Object.entries(entitiesByApplicationId)) {
    const parsed = safeParseEntityJson(row.jsonData);
    if (!parsed) continue;

    const levelDef = findFirstComponentData<EcsLevelDefinitionComponentData>(parsed, 'LevelDefinitionComponent');
    if (!levelDef) continue;

    const name = typeof (levelDef as any).levelName === 'string' && (levelDef as any).levelName.trim()
      ? (levelDef as any).levelName.trim()
      : `Level ${appId.slice(0, 8)}`;

    levels.push({
      applicationId: appId,
      name,
      elevation: typeof (levelDef as any).elevation === 'number' ? (levelDef as any).elevation : 0,
      sortIndex: typeof (levelDef as any).levelSortIndex === 'number' ? (levelDef as any).levelSortIndex : 0,
    });
  }

  levels.sort((a, b) => (a.sortIndex - b.sortIndex) || (a.elevation - b.elevation) || a.name.localeCompare(b.name));

  // 2) Extract entity items
  for (const [appId, row] of Object.entries(entitiesByApplicationId)) {
    const parsed = safeParseEntityJson(row.jsonData);
    if (!parsed) continue;

    // Skip Level entities from the "items" list; they're groups in the tree.
    const rowType = typeof row.type === 'string' ? row.type : null;
    if (rowType === 'Level') continue;
    if (rowType && excludedTypes.has(rowType)) continue;
    if (!hasDrawableDisplayValue(parsed)) continue;

    const typeId = normalizeTypeId(rowType ?? (extractDisplayName(parsed) ? 'Entity' : 'Unknown'));
    const name = extractDisplayName(parsed) ?? `${typeId} ${appId.slice(0, 8)}`;
    const levelIds = extractLevelEntityIds(parsed);
    const isPhysical = isPhysicalEntity(parsed);
    const isAnalytical = isAnalyticalEntity(parsed);

    entities.push({
      applicationId: appId,
      typeId,
      name,
      levelIds,
      isPhysical,
      isAnalytical,
    });
  }

  const typeSet = new Set<string>();
  const entitiesById: Record<string, LayerEntityItem> = {};
  const byLevel: Record<string, string[]> = {};
  const byType: Record<string, string[]> = {};
  const byLevelType: Record<string, string[]> = {};

  const levelIdSet = new Set(levels.map((l) => l.applicationId));

  for (const e of entities) {
    entitiesById[e.applicationId] = e;
    typeSet.add(e.typeId);
    (byType[e.typeId] ??= []).push(e.applicationId);

    for (const levelId of e.levelIds) {
      if (!levelIdSet.has(levelId)) continue;
      (byLevel[levelId] ??= []).push(e.applicationId);
      const k = `${levelId}::${e.typeId}`;
      (byLevelType[k] ??= []).push(e.applicationId);
    }
  }

  const typeIds = Array.from(typeSet).sort((a, b) => a.localeCompare(b));
  for (const ids of Object.values(byType)) ids.sort((a, b) => (entitiesById[a]?.name ?? '').localeCompare(entitiesById[b]?.name ?? ''));
  for (const ids of Object.values(byLevel)) ids.sort((a, b) => (entitiesById[a]?.name ?? '').localeCompare(entitiesById[b]?.name ?? ''));
  for (const ids of Object.values(byLevelType))
    ids.sort((a, b) => (entitiesById[a]?.name ?? '').localeCompare(entitiesById[b]?.name ?? ''));

  return {
    levels,
    typeIds,
    entities,
    entitiesByApplicationId: entitiesById,
    byLevel,
    byType,
    byLevelType,
  };
}
