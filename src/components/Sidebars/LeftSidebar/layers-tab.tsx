import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
<<<<<<< HEAD
import { useVirtualizer } from '@tanstack/react-virtual';
=======
>>>>>>> e39a5a3 (debug: benchmark)
import { Settings } from 'lucide-react';

import { useEcsStore } from '@/contexts/ECSContext';
import { buildLayersIndex, type LayersIndex } from './layers-index';
import { useLayersVisibilityStore, type LayersTreeArrangement } from '@/stores/layers-visibility-store';
import { useViewOptionsStore } from '@/contexts/ViewOptionsContext';
import styles from '../Shared/sidebar.module.css';

const DEFAULT_VIEWPORT_ID = 'default';
const ORPHANED_MODEL_KEY = '__orphaned__';

/** Below this many scroll nodes we render the list without virtualization. */
const VIRTUALIZATION_THRESHOLD = 80;

const ROW_HEIGHT = 32;
const MODEL_HEADER_HEIGHT = 40;

type ScrollNode =
  | { type: 'model-header'; key: string; modelId: string; modelName: string; open: boolean }
  | { type: 'view-options'; key: string; modelId: string }
  | { type: 'arrangement-selector'; key: string; modelId: string }
  | { type: 'level-group'; key: string; modelId: string; groupKey: string; levelId: string; levelName: string; indent: number; entityIds: string[] }
  | { type: 'type-group'; key: string; modelId: string; groupKey: string; typeId: string; indent: number; entityIds: string[]; parentLevelId?: string }
  | { type: 'entity-row'; key: string; modelId: string; entityId: string; indent: number }
  | { type: 'empty-message'; key: string; modelId: string; message: string }
  | { type: 'model-actions'; key: string; modelId: string; entityIds: string[] }
  | { type: 'orphan-header'; key: string; open: boolean };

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
  tabIndex,
  'data-layer-key': dataLayerKey,
  'data-layer-type': dataLayerType,
}: {
  indent: number;
  label: string;
  right?: React.ReactNode;
  onClickLabel?: () => void;
  muted?: boolean;
  tabIndex?: number;
  'data-layer-key'?: string;
  'data-layer-type'?: string;
}) {
  return (
    <div
      className={styles.layersRowRoot}
      style={{ paddingLeft: 8 + indent * 14 }}
      tabIndex={tabIndex}
      data-layer-key={dataLayerKey}
      data-layer-type={dataLayerType}
    >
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
  const models = useEcsStore((s) => s.models);

  const arrangement = useLayersVisibilityStore((s) => s.arrangement);
  const setArrangement = useLayersVisibilityStore((s) => s.setArrangement);
  const expanded = useLayersVisibilityStore((s) => s.expanded);
  const toggleExpanded = useLayersVisibilityStore((s) => s.toggleExpanded);

  const viewportId = useActiveViewportId();
  const entityVisibility = useLayersVisibilityStore((s) => s.entityVisibilityByViewport[viewportId] ?? {});
  const syncEntities = useLayersVisibilityStore((s) => s.syncEntities);
  const setEntitiesVisible = useLayersVisibilityStore((s) => s.setEntitiesVisible);
  const toggleEntityVisible = useLayersVisibilityStore((s) => s.toggleEntityVisible);

  const indexByModel = useMemo(() => {
    if (ecsStatus !== 'ready' || models.length === 0) return null;
    const out: Record<string, LayersIndex> = {};
    const orphanedEntities: typeof entitiesByApplicationId = {};
    for (const model of models) {
      const filtered: Record<string, typeof entitiesByApplicationId[string]> = {};
      for (const [appId, row] of Object.entries(entitiesByApplicationId)) {
        if (row.modelId === model.id) filtered[appId] = row;
      }
      out[model.id] = buildLayersIndex(filtered);
    }
    // Collect orphaned entities
    const modelIds = new Set(models.map(m => m.id));
    for (const [appId, row] of Object.entries(entitiesByApplicationId)) {
      if (!modelIds.has(row.modelId)) {
        orphanedEntities[appId] = row;
      }
    }
    // Add orphaned entities to a special section or default model
    if (Object.keys(orphanedEntities).length > 0) {
      out[ORPHANED_MODEL_KEY] = buildLayersIndex(orphanedEntities);
    }
    return out;
  }, [ecsStatus, entitiesByApplicationId, models]);

  const allEntityIds = useMemo(() => {
    if (!indexByModel) return [];
    const ids: string[] = [];
    for (const index of Object.values(indexByModel)) {
      ids.push(...index.entities.map((e) => e.applicationId));
    }
    return ids;
  }, [indexByModel]);

  useEffect(() => {
    if (allEntityIds.length === 0) return;
    syncEntities(viewportId, allEntityIds);
  }, [viewportId, allEntityIds, syncEntities]);

  const [modelOpen, setModelOpen] = useState<Record<string, boolean>>(() => ({}));
  const setModelOpenById = useCallback((modelId: string, open: boolean) => {
    setModelOpen((prev) => ({ ...prev, [modelId]: open }));
  }, []);
  useEffect(() => {
    if (models.length === 0) return;
    setModelOpen((prev) => {
      const next = { ...prev };
      for (const m of models) {
        if (!(m.id in next)) next[m.id] = true;
      }
      return next;
    });
  }, [models]);

  const hasOrphaned = indexByModel != null && ORPHANED_MODEL_KEY in indexByModel;
  useEffect(() => {
    if (!hasOrphaned) return;
    setModelOpen((prev) => {
      if (ORPHANED_MODEL_KEY in prev) return prev;
      return { ...prev, [ORPHANED_MODEL_KEY]: true };
    });
  }, [hasOrphaned]);

  const flatScrollNodes = useMemo((): ScrollNode[] => {
    if (!indexByModel) return [];

    const nodes: ScrollNode[] = [];

    const addModelRows = (modelKey: string, idx: LayersIndex, modelName?: string) => {
      const isOpen = modelOpen[modelKey] !== false;

      // Add model header
      if (modelName) {
        nodes.push({ type: 'model-header', key: modelKey, modelId: modelKey, modelName, open: isOpen });
      } else {
        nodes.push({ type: 'orphan-header', key: modelKey, open: isOpen });
      }

      if (!isOpen) return;

      // Add view options
      nodes.push({ type: 'view-options', key: `${modelKey}-view-options`, modelId: modelKey });

      // Add arrangement selector
      nodes.push({ type: 'arrangement-selector', key: `${modelKey}-arrangement`, modelId: modelKey });

      const keyPrefix = `model:${modelKey}:`;
      const { unassignedIds, unassignedByType } = getUnassignedForIndex(idx);

      // If no entities, show empty message
      if (idx.entities.length === 0) {
        nodes.push({ type: 'empty-message', key: `${modelKey}-empty`, modelId: modelKey, message: 'No entities in this model.' });
      } else if (arrangement === 'by-level') {
        // Render by level
        if (idx.levels.length === 0) {
          // Fall back to by-entity-type
          addEntityTypeRows(modelKey, idx, keyPrefix);
        } else {
          // Add level groups
          for (const lvl of idx.levels) {
            const levelEntityIds = idx.byLevel[lvl.applicationId] ?? [];
            const levelKey = keyPrefix + `level:${lvl.applicationId}`;
            const levelOpen = expanded[levelKey] ?? true;

            nodes.push({
              type: 'level-group',
              key: levelKey,
              modelId: modelKey,
              groupKey: levelKey,
              levelId: lvl.applicationId,
              levelName: lvl.name,
              indent: 0,
              entityIds: levelEntityIds,
            });

            if (levelOpen) {
              // Add type groups under this level
              for (const typeId of idx.typeIds) {
                const k = `${lvl.applicationId}::${typeId}`;
                const ids = idx.byLevelType[k] ?? [];
                const typeKey = keyPrefix + `level:${lvl.applicationId}:type:${typeId}`;
                const typeOpen = expanded[typeKey] ?? false;

                nodes.push({
                  type: 'type-group',
                  key: typeKey,
                  modelId: modelKey,
                  groupKey: typeKey,
                  typeId,
                  indent: 1,
                  entityIds: ids,
                  parentLevelId: lvl.applicationId,
                });

                if (typeOpen) {
                  // Add entity rows
                  for (const entityId of ids) {
                    nodes.push({
                      type: 'entity-row',
                      key: `${typeKey}:entity:${entityId}`,
                      modelId: modelKey,
                      entityId,
                      indent: 2,
                    });
                  }
                }
              }
            }
          }

          // Add unassigned section if there are unassigned entities
          if (unassignedIds.length > 0) {
            const groupKey = keyPrefix + 'level:__unassigned__';
            const groupOpen = expanded[groupKey] ?? true;

            nodes.push({
              type: 'level-group',
              key: groupKey,
              modelId: modelKey,
              groupKey,
              levelId: '__unassigned__',
              levelName: 'Unassigned',
              indent: 0,
              entityIds: unassignedIds,
            });

            if (groupOpen) {
              const sortedTypes = Array.from(unassignedByType.entries()).sort((a, b) => a[0].localeCompare(b[0]));
              for (const [typeId, ids] of sortedTypes) {
                const typeKey = keyPrefix + `level:__unassigned__:type:${typeId}`;
                const typeOpen = expanded[typeKey] ?? false;

                nodes.push({
                  type: 'type-group',
                  key: typeKey,
                  modelId: modelKey,
                  groupKey: typeKey,
                  typeId,
                  indent: 1,
                  entityIds: ids,
                  parentLevelId: '__unassigned__',
                });

                if (typeOpen) {
                  for (const entityId of ids) {
                    nodes.push({
                      type: 'entity-row',
                      key: `${typeKey}:entity:${entityId}`,
                      modelId: modelKey,
                      entityId,
                      indent: 2,
                    });
                  }
                }
              }
            }
          }
        }
      } else {
        // Render by entity type
        addEntityTypeRows(modelKey, idx, keyPrefix);
      }

      // Add model actions (show all button)
      const modelEntityIds = idx.entities.map((e) => e.applicationId);
      nodes.push({ type: 'model-actions', key: `${modelKey}-actions`, modelId: modelKey, entityIds: modelEntityIds });
    };

    const addEntityTypeRows = (modelKey: string, idx: LayersIndex, keyPrefix: string) => {
      if (idx.typeIds.length === 0) {
        nodes.push({ type: 'empty-message', key: `${modelKey}-no-entities`, modelId: modelKey, message: 'No entities.' });
        return;
      }

      for (const typeId of idx.typeIds) {
        const ids = idx.byType[typeId] ?? [];
        const typeKey = keyPrefix + `type:${typeId}`;
        const typeOpen = expanded[typeKey] ?? true;

        nodes.push({
          type: 'type-group',
          key: typeKey,
          modelId: modelKey,
          groupKey: typeKey,
          typeId,
          indent: 0,
          entityIds: ids,
        });

        if (typeOpen) {
          for (const entityId of ids) {
            nodes.push({
              type: 'entity-row',
              key: `${typeKey}:entity:${entityId}`,
              modelId: modelKey,
              entityId,
              indent: 1,
            });
          }
        }
      }
    };

    // Add all models
    for (const model of models) {
      const idx = indexByModel[model.id];
      if (idx) {
        addModelRows(model.id, idx, model.name);
      }
    }

    // Add orphaned section if it exists
    if (hasOrphaned && indexByModel[ORPHANED_MODEL_KEY]) {
      addModelRows(ORPHANED_MODEL_KEY, indexByModel[ORPHANED_MODEL_KEY]);
    }

    return nodes;
  }, [models, hasOrphaned, modelOpen, indexByModel, arrangement, expanded, getUnassignedForIndex]);

  const viewportOptions = useViewOptionsStore(
    (s) => s.optionsByViewportId[viewportId] ?? { physical: true, analytical: false }
  );
  const setPhysicalForViewport = useViewOptionsStore((s) => s.setPhysicalForViewport);
  const setAnalyticalForViewport = useViewOptionsStore((s) => s.setAnalyticalForViewport);
  const physical = viewportOptions.physical;
  const analytical = viewportOptions.analytical;

  function getUnassignedForIndex(idx: LayersIndex) {
    if (idx.levels.length === 0) {
      return { unassignedIds: [] as string[], unassignedByType: new Map<string, string[]>() };
    }
    const levelIdSet = new Set(idx.levels.map((l) => l.applicationId));
    const unassignedIds = idx.entities
      .filter((e) => !e.levelIds.some((id) => levelIdSet.has(id)))
      .map((e) => e.applicationId);
    const unassignedByType = new Map<string, string[]>();
    for (const id of unassignedIds) {
      const e = idx.entitiesByApplicationId[id];
      if (!e) continue;
      const arr = unassignedByType.get(e.typeId) ?? [];
      arr.push(id);
      unassignedByType.set(e.typeId, arr);
    }
    for (const [, arr] of unassignedByType) {
      arr.sort((a, b) => (idx.entitiesByApplicationId[a]?.name ?? '').localeCompare(idx.entitiesByApplicationId[b]?.name ?? ''));
    }
    return { unassignedIds, unassignedByType };
  }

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

  if (!indexByModel || models.length === 0) {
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

  const renderEntityRow = (idx: LayersIndex, appId: string, indent: number) => {
    const e = idx.entitiesByApplicationId[appId];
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
            onClick={() => toggleEntityVisible(viewportId, appId)}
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
              onClick={() => setEntitiesVisible(viewportId, entityIds, !allVisible)}
              disabled={entityIds.length === 0}
            >
              <EyeIcon off={!allVisible} />
            </IconButton>
          </>
        }
      />
    );
  };

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: flatScrollNodes.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: (index: number) => {
      const n = flatScrollNodes[index];
      if (!n) return ROW_HEIGHT;
      switch (n.type) {
        case 'model-header':
        case 'orphan-header':
          return MODEL_HEADER_HEIGHT;
        case 'view-options':
          return 80; // Approximate height for view options block
        case 'arrangement-selector':
          return 60; // Approximate height for arrangement selector
        case 'model-actions':
          return 50; // Height for show all button
        case 'empty-message':
          return 40;
        case 'level-group':
        case 'type-group':
        case 'entity-row':
          return ROW_HEIGHT;
        default:
          return ROW_HEIGHT;
      }
    },
    getItemKey: (index: number) => flatScrollNodes[index].key,
  });

  const renderScrollNode = useCallback(
    (node: ScrollNode) => {
      if (!indexByModel) return null;

      switch (node.type) {
        case 'model-header':
          return (
            <button
              type="button"
              className={styles.layersViewOptionsTrigger}
              onClick={() => setModelOpenById(node.modelId, !node.open)}
              aria-expanded={node.open}
              data-layer-key={node.key}
              data-layer-type="model-header"
            >
              {node.open ? <GroupChevron open={true} /> : <GroupChevron open={false} />}
              <span>{node.modelName}</span>
            </button>
          );

        case 'orphan-header':
          return (
            <button
              type="button"
              className={styles.layersViewOptionsTrigger}
              onClick={() => setModelOpenById(ORPHANED_MODEL_KEY, !node.open)}
              aria-expanded={node.open}
              data-layer-key={node.key}
              data-layer-type="orphan-header"
            >
              {node.open ? <GroupChevron open={true} /> : <GroupChevron open={false} />}
              <span>Orphaned</span>
            </button>
          );

        case 'view-options':
          return (
            <div style={{ padding: '8px' }}>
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
            </div>
          );

        case 'arrangement-selector':
          return (
            <div style={{ padding: '8px' }}>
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
          );

        case 'level-group':
          return renderGroupRow(node.groupKey, node.indent, node.levelName, node.entityIds);

        case 'type-group':
          return renderGroupRow(node.groupKey, node.indent, node.typeId, node.entityIds);

        case 'entity-row': {
          const idx = indexByModel[node.modelId];
          if (!idx) return null;
          return renderEntityRow(idx, node.entityId, node.indent);
        }

        case 'empty-message':
          return <div className={styles.layersEmpty}>{node.message}</div>;

        case 'model-actions':
          return (
            <div className={styles.layersBottomSection}>
              <button
                type="button"
                onClick={() => setEntitiesVisible(viewportId, node.entityIds, true)}
                disabled={node.entityIds.length === 0}
                className={styles.buttonPrimary}
                title="Show all entities in this model"
              >
                <EyeIcon off={false} /> Show All
              </button>
            </div>
          );

        default:
          return null;
      }
    },
    [
      indexByModel,
      setModelOpenById,
      physical,
      analytical,
      viewportId,
      setPhysicalForViewport,
      setAnalyticalForViewport,
      arrangement,
      setArrangement,
      isEntityVisible,
      renderGroupRow,
      renderEntityRow,
      setEntitiesVisible,
    ]
  );

  /** Virtualization runs over the full flat list (including every entity-row). So 1k+ entities only render visible rows (HEDSWE-150). */
  const useVirtualization = flatScrollNodes.length > VIRTUALIZATION_THRESHOLD;

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    let scrollTime = 0;
    let rafId: number;
    const handleScroll = () => {
      scrollTime = performance.now();
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(function afterPaint() {
        rafId = requestAnimationFrame(function afterPaint2() {
          const renderMs = performance.now() - scrollTime;
          const fps = renderMs > 0 ? 1000 / renderMs : 0;
          console.log('[LayersTab] scroll render time:', renderMs.toFixed(2), 'ms', 'FPS:', fps.toFixed(1));
        });
      });
    };
    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className={styles.layersRoot}>
      <div className={styles.layersTopSection}>
        <div className={styles.layersOptionsTreeLabel}>Models</div>
      </div>
      <div ref={scrollContainerRef} className={styles.layersTreeScroll}>
<<<<<<< HEAD
        {useVirtualization ? (
          <div
            className={styles.layersTreeInner}
            style={{
              height: virtualizer.getTotalSize(),
              position: 'relative',
              width: '100%',
            }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const node = flatScrollNodes[virtualRow.index];
              return (
                <div
                  key={node.key}
                  data-layer-index={virtualRow.index}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
=======
        <div className={styles.layersTreeInner}>
          {models.map((model) => {
            const open = isModelOpen(model.id);
            return (
              <div key={model.id}>
                <button
                  type="button"
                  className={styles.layersViewOptionsTrigger}
                  onClick={() => setModelOpenById(model.id, !open)}
                  aria-expanded={open}
>>>>>>> e39a5a3 (debug: benchmark)
                >
                  {renderScrollNode(node)}
                </div>
              );
            })}
          </div>
        ) : (
          <div className={styles.layersTreeInner}>
            {flatScrollNodes.map((node) => (
              <div key={node.key}>{renderScrollNode(node)}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


