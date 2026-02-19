import React, { useEffect, useMemo, useState } from 'react';
import { Settings } from 'lucide-react';

import { useEcsStore } from '@/contexts/ECSContext';
import { buildLayersIndex } from '@/runtime/ecs/layers-index';
import { useLayersVisibilityStore, type LayersTreeArrangement } from '@/stores/layers-visibility-store';
import { useViewOptionsStore } from '@/contexts/ViewOptionsContext';
import styles from '../Shared/sidebar.module.css';

const DEFAULT_VIEWPORT_ID = 'default';

/** Viewport id used when no active viewport is set (e.g. before workspace has mounted). */
function useActiveViewportId(): string {
  const activeViewportTabId = useViewOptionsStore((s) => s.activeViewportTabId);
  return activeViewportTabId ?? DEFAULT_VIEWPORT_ID;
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

  const viewportId = useActiveViewportId();
  const viewportOptions = useViewOptionsStore(
    (s) => s.optionsByViewportId[viewportId] ?? { physical: true, analytical: false }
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
                  onChange={(e) => setPhysicalForViewport(viewportId, e.target.checked)}
                />
                <span>Physical</span>
              </label>
              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  className={styles.checkboxInput}
                  checked={analytical}
                  onChange={(e) => setAnalyticalForViewport(viewportId, e.target.checked)}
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
                  onChange={(e) => setPhysicalForViewport(viewportId, e.target.checked)}
                />
                <span>Physical</span>
              </label>
              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  className={styles.checkboxInput}
                  checked={analytical}
                  onChange={(e) => setAnalyticalForViewport(viewportId, e.target.checked)}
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
            onChange={(e) => setPhysicalForViewport(viewportId, e.target.checked)}
          />
          <span>Physical</span>
        </label>
        <label className={styles.checkboxRow}>
          <input
            type="checkbox"
            className={styles.checkboxInput}
            checked={analytical}
            onChange={(e) => setAnalyticalForViewport(viewportId, e.target.checked)}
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


