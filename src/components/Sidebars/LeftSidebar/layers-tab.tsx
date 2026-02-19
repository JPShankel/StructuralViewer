import React, { useEffect, useMemo, useState } from 'react';
import { Settings } from 'lucide-react';

import { useEcsStore } from '@/contexts/ECSContext';
import { useLayersVisibilityStore, type LayersTreeArrangement } from '@/stores/layers-visibility-store';
import { useViewOptionsStore } from '@/contexts/ViewOptionsContext';
import type { HedralDbEntityRow } from '@/types/db';
import type {
  EcsEndLevelDependencyData,
  EcsDisplayValueComponentDataDb,
  EcsLevelDefinitionComponentData,
  EcsLevelDependencyData,
  EcsSerializedComponent,
  EcsSerializedEntityJson,
  EcsStartLevelDependencyData,
} from '@/types/ecs';
import styles from '../Shared/sidebar.module.css';

const DEFAULT_VIEWPORT_ID = 'default';

type EcsLevelOption = {
  applicationId: string;
  name: string;
  elevation: number;
  sortIndex: number;
};

type LayerEntityItem = {
  applicationId: string;
  typeId: string;
  name: string;
  levelIds: string[];
};

type LayersIndex = {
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
  const direct = (parsed as any)?.name ?? (parsed as any)?.Name;
  if (typeof direct === 'string' && direct.trim()) candidates.push(direct.trim());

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

function hasDrawableDisplayValue(parsed: EcsSerializedEntityJson): boolean {
  const dv = findFirstComponentData<EcsDisplayValueComponentDataDb>(parsed, 'DisplayValueComponent');
  if (!dv) return false;
  return Array.isArray((dv as any).geometry) && (dv as any).geometry.length > 0;
}

export function buildLayersIndex(entitiesByApplicationId: Record<string, HedralDbEntityRow>): LayersIndex {
  const levels: EcsLevelOption[] = [];
  const entities: LayerEntityItem[] = [];
  const excludedTypes = new Set<string>(['ProjectSettings', 'Report', 'Site', 'GridLine']);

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

  for (const [appId, row] of Object.entries(entitiesByApplicationId)) {
    const parsed = safeParseEntityJson(row.jsonData);
    if (!parsed) continue;

    const rowType = typeof row.type === 'string' ? row.type : null;
    if (rowType === 'Level') continue;
    if (rowType && excludedTypes.has(rowType)) continue;
    if (!hasDrawableDisplayValue(parsed)) continue;

    const typeId = (rowType ?? (extractDisplayName(parsed) ? 'Entity' : 'Unknown')).trim();
    const name = extractDisplayName(parsed) ?? `${typeId} ${appId.slice(0, 8)}`;
    const levelIds = extractLevelEntityIds(parsed);

    entities.push({
      applicationId: appId,
      typeId,
      name,
      levelIds,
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

function EyeIcon({ off }: { off: boolean }) {
  // Minimal inline icon (no external deps).
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"
        stroke="currentColor"
        strokeWidth="1.7"
        opacity={off ? 0.55 : 0.95}
      />
      {!off ? (
        <>
          <circle cx="12" cy="12" r="2.8" stroke="currentColor" strokeWidth="1.7" />
        </>
      ) : (
        <>
          <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.7" />
        </>
      )}
    </svg>
  );
}

function IconButton({
  title,
  onClick,
  disabled,
  children,
}: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button type="button" title={title} onClick={onClick} disabled={disabled} className={styles.layersIconButton}>
      {children}
    </button>
  );
}

function Row({
  indent,
  label,
  right,
  onClickLabel,
  muted,
}: {
  indent: number;
  label: string;
  right?: React.ReactNode;
  onClickLabel?: () => void;
  muted?: boolean;
}) {
  return (
    <div className={styles.layersRowRoot} style={{ paddingLeft: 8 + indent * 14 }}>
      <div
        className={`${styles.layersRowLabel} ${muted ? styles.layersRowLabelMuted : ''} ${onClickLabel ? styles.layersRowLabelClickable : ''}`.trim()}
        onClick={onClickLabel}
        title={label}
      >
        {label}
      </div>
      {right ? <div className={styles.layersRowRight}>{right}</div> : null}
    </div>
  );
}

function GroupChevron({ open }: { open: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={open ? 'M6 9l6 6 6-6' : 'M9 6l6 6-6 6'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ViewOptionsGroup({
  children,
  defaultOpen = true,
}: {
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div>
      <button
        type="button"
        className={styles.layersViewOptionsTrigger}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        {open ? (
          <GroupChevron open={true} />
        ) : (
          <GroupChevron open={false} />
        )}
        <Settings size={14} style={{ flexShrink: 0 }} />
        <span>View Options</span>
      </button>
      {open ? <div className={styles.layersViewOptionsContent}>{children}</div> : null}
    </div>
  );
}

export function LayersTab() {
  const ecsStatus = useEcsStore((s) => s.status);
  const entitiesByApplicationId = useEcsStore((s) => s.entitiesByApplicationId);

  const arrangement = useLayersVisibilityStore((s) => s.arrangement);
  const setArrangement = useLayersVisibilityStore((s) => s.setArrangement);
  const expanded = useLayersVisibilityStore((s) => s.expanded);
  const toggleExpanded = useLayersVisibilityStore((s) => s.toggleExpanded);

  const entityVisibility = useLayersVisibilityStore((s) => s.entityVisibility);
  const syncEntities = useLayersVisibilityStore((s) => s.syncEntities);
  const setEntitiesVisible = useLayersVisibilityStore((s) => s.setEntitiesVisible);
  const toggleEntityVisible = useLayersVisibilityStore((s) => s.toggleEntityVisible);
  const showAll = useLayersVisibilityStore((s) => s.showAll);

  const index = useMemo(() => {
    if (ecsStatus !== 'ready') return null;
    return buildLayersIndex(entitiesByApplicationId);
  }, [ecsStatus, entitiesByApplicationId]);

  // Keep visibility map aligned with whatever ECS is currently loaded.
  useEffect(() => {
    if (!index) return;
    syncEntities(index.entities.map((e) => e.applicationId));
  }, [index, syncEntities]);

  const viewportOptions = useViewOptionsStore(
    (s) => s.optionsByViewportId[DEFAULT_VIEWPORT_ID] ?? { physical: true, analytical: false }
  );
  const setPhysicalForViewport = useViewOptionsStore((s) => s.setPhysicalForViewport);
  const setAnalyticalForViewport = useViewOptionsStore((s) => s.setAnalyticalForViewport);
  const physical = viewportOptions.physical;
  const analytical = viewportOptions.analytical;

  // Memoize expensive unassigned entity filtering and grouping
  const { unassignedIds, unassignedByType } = useMemo(() => {
    if (!index || index.levels.length === 0) {
      return { unassignedIds: [] as string[], unassignedByType: new Map<string, string[]>() };
    }

    const levelIdSet = new Set(index.levels.map((l) => l.applicationId));
    const unassignedIds = index.entities
      .filter((e) => !e.levelIds.some((id) => levelIdSet.has(id)))
      .map((e) => e.applicationId);

    const unassignedByType = new Map<string, string[]>();
    for (const id of unassignedIds) {
      const e = index.entitiesByApplicationId[id];
      if (!e) continue;
      const arr = unassignedByType.get(e.typeId) ?? [];
      arr.push(id);
      unassignedByType.set(e.typeId, arr);
    }
    for (const [, arr] of unassignedByType) {
      arr.sort((a, b) => (index.entitiesByApplicationId[a]?.name ?? '').localeCompare(index.entitiesByApplicationId[b]?.name ?? ''));
    }

    return { unassignedIds, unassignedByType };
  }, [index]);

  if (ecsStatus !== 'ready') {
    return (
      <div className={styles.layersRoot}>
        <div className={styles.layersTopSection}>
          <ViewOptionsGroup>
            <div className={styles.checkboxGroup}>
              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  className={styles.checkboxInput}
                  checked={physical}
                  onChange={(e) => setPhysicalForViewport(DEFAULT_VIEWPORT_ID, e.target.checked)}
                />
                <span>Physical</span>
              </label>
              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  className={styles.checkboxInput}
                  checked={analytical}
                  onChange={(e) => setAnalyticalForViewport(DEFAULT_VIEWPORT_ID, e.target.checked)}
                />
                <span>Analytical</span>
              </label>
            </div>
          </ViewOptionsGroup>
          <div className={styles.layersOptionsTreeLabel}>Options Tree</div>
        </div>
        <div className={styles.layersHelpBlock}>Load a project to see levels and entity visibility.</div>
      </div>
    );
  }

  if (!index) {
    return (
      <div className={styles.layersRoot}>
        <div className={styles.layersTopSection}>
          <ViewOptionsGroup>
            <div className={styles.checkboxGroup}>
              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  className={styles.checkboxInput}
                  checked={physical}
                  onChange={(e) => setPhysicalForViewport(DEFAULT_VIEWPORT_ID, e.target.checked)}
                />
                <span>Physical</span>
              </label>
              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  className={styles.checkboxInput}
                  checked={analytical}
                  onChange={(e) => setAnalyticalForViewport(DEFAULT_VIEWPORT_ID, e.target.checked)}
                />
                <span>Analytical</span>
              </label>
            </div>
          </ViewOptionsGroup>
          <div className={styles.layersOptionsTreeLabel}>Options Tree</div>
        </div>
        <div className={styles.layersHelpBlock}>No ECS index available.</div>
      </div>
    );
  }

  const isEntityVisible = (applicationId: string) => entityVisibility[applicationId] ?? true;

  const renderEntityRow = (appId: string, indent: number) => {
    const e = index.entitiesByApplicationId[appId];
    if (!e) return null;
    const visible = isEntityVisible(appId);
    return (
      <Row
        key={appId}
        indent={indent}
        label={e.name}
        muted={!visible}
        right={
          <IconButton
            title={visible ? 'Hide entity' : 'Show entity'}
            onClick={() => toggleEntityVisible(appId)}
          >
            <EyeIcon off={!visible} />
          </IconButton>
        }
      />
    );
  };

  const renderGroupRow = (groupKey: string, indent: number, label: string, entityIds: string[]) => {
    const open = expanded[groupKey] ?? true;
    const allVisible = entityIds.length === 0 ? true : entityIds.every((id) => isEntityVisible(id));
    return (
      <Row
        indent={indent}
        label={label}
        muted={!allVisible}
        onClickLabel={() => toggleExpanded(groupKey)}
        right={
          <>
            <IconButton
              title={open ? 'Collapse' : 'Expand'}
              onClick={() => toggleExpanded(groupKey)}
              disabled={entityIds.length === 0}
            >
              <GroupChevron open={open} />
            </IconButton>
            <IconButton
              title={allVisible ? 'Hide all in group' : 'Show all in group'}
              onClick={() => setEntitiesVisible(entityIds, !allVisible)}
              disabled={entityIds.length === 0}
            >
              <EyeIcon off={!allVisible} />
            </IconButton>
          </>
        }
      />
    );
  };

  const renderByLevel = () => {
    if (index.levels.length === 0) {
      // Fall back: group by type only
      return renderByEntityType();
    }

    return (
      <div className={styles.layersTree}>
        {index.levels.map((lvl) => {
          const levelEntityIds = index.byLevel[lvl.applicationId] ?? [];
          const levelKey = `level:${lvl.applicationId}`;
          const open = expanded[levelKey] ?? true;

          return (
            <React.Fragment key={lvl.applicationId}>
              {renderGroupRow(levelKey, 0, lvl.name, levelEntityIds)}
              {open
                ? index.typeIds.map((typeId) => {
                    const k = `${lvl.applicationId}::${typeId}`;
                    const ids = index.byLevelType[k] ?? [];
                    const typeKey = `level:${lvl.applicationId}:type:${typeId}`;
                    const openType = expanded[typeKey] ?? false;
                    return (
                      <React.Fragment key={typeKey}>
                        {renderGroupRow(typeKey, 1, `${typeId}`, ids)}
                        {openType ? ids.map((id) => renderEntityRow(id, 2)) : null}
                      </React.Fragment>
                    );
                  })
                : null}
            </React.Fragment>
          );
        })}

        {unassignedIds.length > 0 ? (
          (() => {
            const groupKey = 'level:__unassigned__';
            const open = expanded[groupKey] ?? true;
            return (
              <React.Fragment key={groupKey}>
                {renderGroupRow(groupKey, 0, 'Unassigned', unassignedIds)}
                {open
                  ? Array.from(unassignedByType.entries())
                      .sort((a, b) => a[0].localeCompare(b[0]))
                      .map(([typeId, ids]) => {
                        const typeKey = `level:__unassigned__:type:${typeId}`;
                        const openType = expanded[typeKey] ?? false;
                        return (
                          <React.Fragment key={typeKey}>
                            {renderGroupRow(typeKey, 1, `${typeId}`, ids)}
                            {openType ? ids.map((id) => renderEntityRow(id, 2)) : null}
                          </React.Fragment>
                        );
                      })
                  : null}
              </React.Fragment>
            );
          })()
        ) : null}
      </div>
    );
  };

  const renderByEntityType = () => {
    if (index.typeIds.length === 0) return <div className={styles.layersEmpty}>No entities.</div>;
    return (
      <div className={styles.layersTree}>
        {index.typeIds.map((typeId) => {
          const ids = index.byType[typeId] ?? [];
          const typeKey = `type:${typeId}`;
          const open = expanded[typeKey] ?? true;
          return (
            <React.Fragment key={typeId}>
              {renderGroupRow(typeKey, 0, typeId, ids)}
              {open ? ids.map((id) => renderEntityRow(id, 1)) : null}
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  const viewOptionsBlock = (
    <ViewOptionsGroup>
      <div className={styles.checkboxGroup}>
        <label className={styles.checkboxRow}>
          <input
            type="checkbox"
            className={styles.checkboxInput}
            checked={physical}
            onChange={(e) => setPhysicalForViewport(DEFAULT_VIEWPORT_ID, e.target.checked)}
          />
          <span>Physical</span>
        </label>
        <label className={styles.checkboxRow}>
          <input
            type="checkbox"
            className={styles.checkboxInput}
            checked={analytical}
            onChange={(e) => setAnalyticalForViewport(DEFAULT_VIEWPORT_ID, e.target.checked)}
          />
          <span>Analytical</span>
        </label>
      </div>
    </ViewOptionsGroup>
  );

  return (
    <div className={styles.layersRoot}>
      <div className={styles.layersTopSection}>
        {viewOptionsBlock}
        <div className={styles.layersOptionsTreeLabel}>Options Tree</div>
        <div className={styles.selectWrap}>
          <select
            className={styles.select}
            value={arrangement}
            onChange={(e) => setArrangement(e.target.value as LayersTreeArrangement)}
            aria-label="Layers tree arrangement"
          >
            <option value="by-level">By Level</option>
            <option value="by-entity-type">By Entity Type</option>
            <option value="by-category">By Category</option>
          </select>
        </div>
      </div>

      <div className={styles.layersTreeScroll}>
        <div className={styles.layersTreeInner}>
          {index.entities.length === 0 ? (
            <div className={styles.layersEmpty}>No entities found in the active project.</div>
          ) : arrangement === 'by-level' ? (
            renderByLevel()
          ) : (
            renderByEntityType()
          )}
        </div>
      </div>

      <div className={styles.layersBottomSection}>
        <button
          type="button"
          onClick={() => showAll()}
          disabled={index.entities.length === 0}
          className={styles.buttonPrimary}
          title="Show all entities"
        >
          <EyeIcon off={false} /> Show All
        </button>
      </div>
    </div>
  );
}


