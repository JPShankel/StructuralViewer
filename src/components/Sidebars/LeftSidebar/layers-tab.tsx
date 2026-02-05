import React, { useEffect, useMemo } from 'react';

import { useEcsStore } from '@/contexts/ECSContext';
import { buildLayersIndex } from '@/runtime/ecs/layers-index';
import { useLayersVisibilityStore, type LayersTreeArrangement } from '@/stores/layers-visibility-store';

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
  const styles = useMemo(() => {
    const border = '1px solid rgba(255,255,255,0.08)';
    return {
      btn: {
        width: 24,
        height: 24,
        borderRadius: 8,
        border,
        background: 'rgba(255,255,255,0.04)',
        display: 'grid',
        placeItems: 'center',
        color: 'rgba(231,234,243,0.82)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        flex: '0 0 auto',
      } as React.CSSProperties,
    };
  }, [disabled]);

  return (
    <button type="button" title={title} onClick={onClick} disabled={disabled} style={styles.btn}>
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
  const styles = useMemo(() => {
    return {
      root: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '4px 6px',
        paddingLeft: 6 + indent * 14,
        borderRadius: 8,
      } as React.CSSProperties,
      label: {
        flex: '1 1 auto',
        minWidth: 0,
        fontSize: 12,
        color: muted ? 'rgba(231,234,243,0.62)' : 'rgba(231,234,243,0.88)',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        cursor: onClickLabel ? 'pointer' : 'default',
        userSelect: 'none',
      } as React.CSSProperties,
      right: { display: 'flex', alignItems: 'center', gap: 6, flex: '0 0 auto' } as React.CSSProperties,
    };
  }, [indent, muted, onClickLabel]);

  return (
    <div style={styles.root}>
      <div style={styles.label} onClick={onClickLabel} title={label}>
        {label}
      </div>
      {right ? <div style={styles.right}>{right}</div> : null}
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

  const styles = useMemo(() => {
    const border = '1px solid rgba(255,255,255,0.08)';
    const muted = 'rgba(231,234,243,0.72)';
    return {
      sectionTitle: { fontSize: 12, fontWeight: 650, marginBottom: 8 } as React.CSSProperties,
      help: { fontSize: 12, color: muted, lineHeight: 1.45 } as React.CSSProperties,
      toolbar: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 0 10px',
        borderBottom: border,
        marginBottom: 10,
      } as React.CSSProperties,
      select: {
        height: 28,
        borderRadius: 8,
        border,
        background: 'rgba(255,255,255,0.03)',
        color: 'rgba(231,234,243,0.88)',
        padding: '0 8px',
        fontSize: 12,
        outline: 'none',
      } as React.CSSProperties,
      spacer: { flex: '1 1 auto' } as React.CSSProperties,
      tree: { display: 'flex', flexDirection: 'column', gap: 2 } as React.CSSProperties,
      empty: { fontSize: 12, color: muted, padding: '8px 0' } as React.CSSProperties,
      groupRowLeft: { display: 'inline-flex', alignItems: 'center', gap: 6 } as React.CSSProperties,
      tiny: { fontSize: 11, color: muted } as React.CSSProperties,
    };
  }, []);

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
      <div>
        <div style={styles.sectionTitle}>Layers</div>
        <div style={styles.help}>Load a project to see levels and entity visibility.</div>
      </div>
    );
  }

  if (!index) {
    return (
      <div>
        <div style={styles.sectionTitle}>Layers</div>
        <div style={styles.help}>No ECS index available.</div>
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

  return (
    <div>
      <div style={styles.sectionTitle}>Layers</div>
      <div style={styles.toolbar}>
        <select
          style={styles.select}
          value={arrangement}
          onChange={(e) => setArrangement(e.target.value as LayersTreeArrangement)}
          aria-label="Layers tree arrangement"
        >
          <option value="by-level">By level</option>
          <option value="by-entity-type">By entity type</option>
        </select>
        <div style={styles.spacer} />
        <button
          type="button"
          onClick={() => showAll()}
          disabled={index.entities.length === 0}
          style={{
            height: 28,
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.08)',
            background: 'rgba(255,255,255,0.04)',
            color: 'rgba(231,234,243,0.88)',
            fontSize: 12,
            padding: '0 10px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            cursor: index.entities.length === 0 ? 'not-allowed' : 'pointer',
            opacity: index.entities.length === 0 ? 0.6 : 1,
          }}
          title="Show all entities"
        >
          <EyeIcon off={false} /> Show all
        </button>
      </div>

      {index.entities.length === 0 ? (
        <div style={styles.empty}>No entities found in the active project.</div>
      ) : arrangement === 'by-level' ? (
        renderByLevel()
      ) : (
        renderByEntityType()
      )}

      <div style={{ height: 10 }} />
      <div style={styles.tiny}>Visibility is applied by entity `applicationId` (meshes are hidden without rebuilding geometry).</div>
    </div>
  );
}


