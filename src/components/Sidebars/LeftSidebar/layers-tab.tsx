import React, { useEffect, useMemo, useState } from 'react';
import { Settings } from 'lucide-react';

import { useEcsStore } from '@/contexts/ECSContext';
import { buildLayersIndex } from '@/runtime/ecs/layers-index';
import { useLayersVisibilityStore, type LayersTreeArrangement } from '@/stores/layers-visibility-store';
import { useViewOptionsStore } from '@/contexts/ViewOptionsContext';

import { sidebarTheme } from '../Shared/sidebar-theme';
import { leftSidebarBorder } from '../Shared/left-sidebar-styles';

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
  const btnStyle: React.CSSProperties = {
    width: 24,
    height: 24,
    borderRadius: 4,
    border: leftSidebarBorder,
    background: sidebarTheme.accentSoft,
    display: 'grid',
    placeItems: 'center',
    color: sidebarTheme.foreground,
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.5 : 1,
    flex: '0 0 auto',
  };

  return (
    <button type="button" title={title} onClick={onClick} disabled={disabled} style={btnStyle}>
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
  const rootStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '6px 8px',
    paddingLeft: 8 + indent * 14,
    borderRadius: 4,
  };
  const labelStyle: React.CSSProperties = {
    flex: '1 1 auto',
    minWidth: 0,
    fontSize: 12,
    color: muted ? sidebarTheme.mutedForeground : sidebarTheme.foreground,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    cursor: onClickLabel ? 'pointer' : 'default',
    userSelect: 'none',
  };

  return (
    <div style={rootStyle}>
      <div style={labelStyle} onClick={onClickLabel} title={label}>
        {label}
      </div>
      {right ? <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: '0 0 auto' }}>{right}</div> : null}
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
  const triggerStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    padding: '6px 8px',
    fontSize: 12,
    fontWeight: 500,
    color: sidebarTheme.foreground,
    background: 'transparent',
    border: 'none',
    borderRadius: 4,
    cursor: 'pointer',
    textAlign: 'left',
  };

  return (
    <div>
      <button
        type="button"
        style={triggerStyle}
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
      {open ? <div style={{ paddingLeft: 8 }}>{children}</div> : null}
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

  const physical = useViewOptionsStore((s) => s.physical);
  const analytical = useViewOptionsStore((s) => s.analytical);
  const setPhysical = useViewOptionsStore((s) => s.setPhysical);
  const setAnalytical = useViewOptionsStore((s) => s.setAnalytical);

  const styles = useMemo(() => ({
    root: {
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minHeight: 0,
    } as React.CSSProperties,
    topSection: {
      flexShrink: 0,
    } as React.CSSProperties,
    optionsTreeLabel: {
      padding: '4px 8px',
      fontSize: 12,
      fontWeight: 600,
      color: sidebarTheme.mutedForeground,
    } as React.CSSProperties,
    selectWrap: {
      padding: '8px 8px',
    } as React.CSSProperties,
    select: {
      height: 28,
      borderRadius: 6,
      border: leftSidebarBorder,
      background: sidebarTheme.accentSoft,
      color: sidebarTheme.foreground,
      padding: '0 8px',
      fontSize: 12,
      outline: 'none',
      width: '100%',
    } as React.CSSProperties,
    treeScroll: {
      flex: 1,
      minHeight: 0,
      overflowY: 'auto' as const,
    } as React.CSSProperties,
    treeInner: { marginTop: 4 } as React.CSSProperties,
    tree: { display: 'flex', flexDirection: 'column', gap: 2 } as React.CSSProperties,
    empty: { fontSize: 12, color: sidebarTheme.mutedForeground, padding: '8px 0' } as React.CSSProperties,
    bottomSection: {
      flexShrink: 0,
      borderTop: leftSidebarBorder,
      padding: '8px 8px',
    } as React.CSSProperties,
    showAllBtn: {
      width: '100%',
      height: 32,
      borderRadius: 6,
      border: leftSidebarBorder,
      background: sidebarTheme.accentSoft,
      color: sidebarTheme.foreground,
      fontSize: 12,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    } as React.CSSProperties,
    help: { fontSize: 12, color: sidebarTheme.mutedForeground, lineHeight: 1.45 } as React.CSSProperties,
  }), []);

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
      <div style={styles.root}>
        <div style={styles.topSection}>
          <ViewOptionsGroup>
            <div style={{ padding: '8px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={physical}
                  onChange={(e) => setPhysical(e.target.checked)}
                  style={{ accentColor: sidebarTheme.primary }}
                />
                <span>Physical</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={analytical}
                  onChange={(e) => setAnalytical(e.target.checked)}
                  style={{ accentColor: sidebarTheme.primary }}
                />
                <span>Analytical</span>
              </label>
            </div>
          </ViewOptionsGroup>
          <div style={styles.optionsTreeLabel}>Options Tree</div>
        </div>
        <div style={{ padding: 8, ...styles.help }}>Load a project to see levels and entity visibility.</div>
      </div>
    );
  }

  if (!index) {
    return (
      <div style={styles.root}>
        <div style={styles.topSection}>
          <ViewOptionsGroup>
            <div style={{ padding: '8px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={physical}
                  onChange={(e) => setPhysical(e.target.checked)}
                  style={{ accentColor: sidebarTheme.primary }}
                />
                <span>Physical</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={analytical}
                  onChange={(e) => setAnalytical(e.target.checked)}
                  style={{ accentColor: sidebarTheme.primary }}
                />
                <span>Analytical</span>
              </label>
            </div>
          </ViewOptionsGroup>
          <div style={styles.optionsTreeLabel}>Options Tree</div>
        </div>
        <div style={{ padding: 8, ...styles.help }}>No ECS index available.</div>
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
      <div style={styles.tree}>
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
    if (index.typeIds.length === 0) return <div style={styles.empty}>No entities.</div>;
    return (
      <div style={styles.tree}>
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
      <div style={{ padding: '8px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={physical}
            onChange={(e) => setPhysical(e.target.checked)}
            style={{ accentColor: sidebarTheme.primary }}
          />
          <span>Physical</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={analytical}
            onChange={(e) => setAnalytical(e.target.checked)}
            style={{ accentColor: sidebarTheme.primary }}
          />
          <span>Analytical</span>
        </label>
      </div>
    </ViewOptionsGroup>
  );

  return (
    <div style={styles.root}>
      <div style={styles.topSection}>
        {viewOptionsBlock}
        <div style={styles.optionsTreeLabel}>Options Tree</div>
        <div style={styles.selectWrap}>
          <select
            style={styles.select}
            value={arrangement}
            onChange={(e) => setArrangement(e.target.value as LayersTreeArrangement)}
            aria-label="Layers tree arrangement"
          >
            <option value="by-level">By Level</option>
            <option value="by-entity-type">By Entity Type</option>
          </select>
        </div>
      </div>

      <div style={styles.treeScroll}>
        <div style={styles.treeInner}>
          {index.entities.length === 0 ? (
            <div style={styles.empty}>No entities found in the active project.</div>
          ) : arrangement === 'by-level' ? (
            renderByLevel()
          ) : (
            renderByEntityType()
          )}
        </div>
      </div>

      <div style={styles.bottomSection}>
        <button
          type="button"
          onClick={() => showAll()}
          disabled={index.entities.length === 0}
          style={{
            ...styles.showAllBtn,
            cursor: index.entities.length === 0 ? 'not-allowed' : 'pointer',
            opacity: index.entities.length === 0 ? 0.6 : 1,
          }}
          title="Show all entities"
        >
          <EyeIcon off={false} /> Show All
        </button>
      </div>
    </div>
  );
}


