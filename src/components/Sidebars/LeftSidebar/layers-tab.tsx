import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Settings } from 'lucide-react';

import { useEcsStore } from '@/contexts/ECSContext';
import { buildLayersIndex, type LayersIndex } from './layers-index';
import { useLayersVisibilityStore, type LayersTreeArrangement } from '@/stores/layers-visibility-store';
import { useViewOptionsStore } from '@/contexts/ViewOptionsContext';
import type { HedralDbModelRow } from '@/types/db';
import styles from '../Shared/sidebar.module.css';

const DEFAULT_VIEWPORT_ID = 'default';
const ORPHANED_MODEL_KEY = '__orphaned__';

/** Number of dummy rows added to the layers scroll area for virtual-scrolling performance testing. */
const TEST_SCROLL_ITEMS = 1100;

/** Below this many scroll nodes we render the list without virtualization. */
const VIRTUALIZATION_THRESHOLD = 80;

const ROW_HEIGHT = 32;
const MODEL_HEADER_HEIGHT = 40;
const MODEL_BLOCK_ESTIMATE = 400;

type ScrollNode =
  | { type: 'model-header'; key: string; modelId: string; modelName: string; open: boolean }
  | { type: 'model-block'; key: string; modelId: string }
  | { type: 'orphan-header'; key: string; open: boolean }
  | { type: 'orphan-block'; key: string }
  | { type: 'test-row'; key: string; index: number };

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
  const isModelOpen = useCallback(
    (modelId: string) => modelOpen[modelId] !== false,
    [modelOpen]
  );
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
    const nodes: ScrollNode[] = [];
    for (const model of models) {
      const open = modelOpen[model.id] !== false;
      nodes.push({ type: 'model-header', key: model.id, modelId: model.id, modelName: model.name, open });
      if (open) nodes.push({ type: 'model-block', key: `block-${model.id}`, modelId: model.id });
    }
    if (hasOrphaned) {
      const open = modelOpen[ORPHANED_MODEL_KEY] !== false;
      nodes.push({ type: 'orphan-header', key: ORPHANED_MODEL_KEY, open });
      if (open) nodes.push({ type: 'orphan-block', key: `block-${ORPHANED_MODEL_KEY}` });
    }
    for (let i = 0; i < TEST_SCROLL_ITEMS; i++) {
      nodes.push({ type: 'test-row', key: `test-${i}`, index: i });
    }
    return nodes;
  }, [models, hasOrphaned, modelOpen]);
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

  const renderByLevel = (
    keyPrefix: string,
    idx: LayersIndex,
    unassignedIds: string[],
    unassignedByType: Map<string, string[]>
  ) => {
    if (idx.levels.length === 0) {
      return renderByEntityType(keyPrefix, idx);
    }

    return (
      <div className={styles.layersTree}>
        {idx.levels.map((lvl) => {
          const levelEntityIds = idx.byLevel[lvl.applicationId] ?? [];
          const levelKey = keyPrefix + `level:${lvl.applicationId}`;
          const open = expanded[levelKey] ?? true;

          return (
            <React.Fragment key={lvl.applicationId}>
              {renderGroupRow(levelKey, 0, lvl.name, levelEntityIds)}
              {open
                ? idx.typeIds.map((typeId) => {
                    const k = `${lvl.applicationId}::${typeId}`;
                    const ids = idx.byLevelType[k] ?? [];
                    const typeKey = keyPrefix + `level:${lvl.applicationId}:type:${typeId}`;
                    const openType = expanded[typeKey] ?? false;
                    return (
                      <React.Fragment key={typeKey}>
                        {renderGroupRow(typeKey, 1, `${typeId}`, ids)}
                        {openType ? ids.map((id) => renderEntityRow(idx, id, 2)) : null}
                      </React.Fragment>
                    );
                  })
                : null}
            </React.Fragment>
          );
        })}

        {unassignedIds.length > 0 ? (
          (() => {
            const groupKey = keyPrefix + 'level:__unassigned__';
            const open = expanded[groupKey] ?? true;
            return (
              <React.Fragment key={groupKey}>
                {renderGroupRow(groupKey, 0, 'Unassigned', unassignedIds)}
                {open
                  ? Array.from(unassignedByType.entries())
                      .sort((a, b) => a[0].localeCompare(b[0]))
                      .map(([typeId, ids]) => {
                        const typeKey = keyPrefix + `level:__unassigned__:type:${typeId}`;
                        const openType = expanded[typeKey] ?? false;
                        return (
                          <React.Fragment key={typeKey}>
                            {renderGroupRow(typeKey, 1, `${typeId}`, ids)}
                            {openType ? ids.map((id) => renderEntityRow(idx, id, 2)) : null}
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

  const renderByEntityType = (keyPrefix: string, idx: LayersIndex) => {
    if (idx.typeIds.length === 0) return <div className={styles.layersEmpty}>No entities.</div>;
    return (
      <div className={styles.layersTree}>
        {idx.typeIds.map((typeId) => {
          const ids = idx.byType[typeId] ?? [];
          const typeKey = keyPrefix + `type:${typeId}`;
          const open = expanded[typeKey] ?? true;
          return (
            <React.Fragment key={typeId}>
              {renderGroupRow(typeKey, 0, typeId, ids)}
              {open ? ids.map((id) => renderEntityRow(idx, id, 1)) : null}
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

  const renderModelBlockInner = (modelKey: string, idx: LayersIndex) => {
    const keyPrefix = `model:${modelKey}:`;
    const { unassignedIds, unassignedByType } = getUnassignedForIndex(idx);
    const modelEntityIds = idx.entities.map((e) => e.applicationId);

    return (
      <div key={modelKey} className={styles.layersModelBlock}>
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
        <div className={styles.layersTreeScroll}>
          <div className={styles.layersTreeInner}>
            {idx.entities.length === 0 ? (
              <div className={styles.layersEmpty}>No entities in this model.</div>
            ) : arrangement === 'by-level' ? (
              renderByLevel(keyPrefix, idx, unassignedIds, unassignedByType)
            ) : (
              renderByEntityType(keyPrefix, idx)
            )}
          </div>
        </div>
        <div className={styles.layersBottomSection}>
          <button
            type="button"
            onClick={() => setEntitiesVisible(viewportId, modelEntityIds, true)}
            disabled={modelEntityIds.length === 0}
            className={styles.buttonPrimary}
            title="Show all entities in this model"
          >
            <EyeIcon off={false} /> Show All
          </button>
        </div>
      </div>
    );
  };

  const renderModelBlock = (model: HedralDbModelRow) => {
    const idx = indexByModel![model.id];
    return renderModelBlockInner(model.id, idx);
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
        case 'model-block':
        case 'orphan-block':
          return MODEL_BLOCK_ESTIMATE;
        case 'test-row':
          return ROW_HEIGHT;
        default:
          return ROW_HEIGHT;
      }
    },
    getItemKey: (index: number) => flatScrollNodes[index].key,
  });

  const renderScrollNode = useCallback(
    (node: ScrollNode) => {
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
        case 'model-block': {
          const model = models.find((m) => m.id === node.modelId);
          if (!model) return null;
          return (
            <div className={styles.layersModelBlockWrap} data-layer-key={node.key} data-layer-type="model-block">
              {renderModelBlock(model)}
            </div>
          );
        }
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
        case 'orphan-block':
          return (
            <div className={styles.layersModelBlockWrap} data-layer-key={node.key} data-layer-type="orphan-block">
              {renderModelBlockInner(ORPHANED_MODEL_KEY, indexByModel![ORPHANED_MODEL_KEY])}
            </div>
          );
        case 'test-row':
          return (
            <Row
              key={node.key}
              indent={0}
              label={`Test layer ${node.index + 1}`}
              tabIndex={0}
              data-layer-key={node.key}
              data-layer-type="test-row"
            />
          );
        default:
          return null;
      }
    },
    [
      models,
      setModelOpenById,
      renderModelBlock,
      renderModelBlockInner,
      indexByModel,
    ]
  );

  const useVirtualization = flatScrollNodes.length > VIRTUALIZATION_THRESHOLD;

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
                >
                  {renderScrollNode(node)}
                </div>
              );
            })}
          </div>
        ) : (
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
                  >
                    {open ? (
                      <GroupChevron open={true} />
                    ) : (
                      <GroupChevron open={false} />
                    )}
                    <span>{model.name}</span>
                  </button>
                  {open ? (
                    <div className={styles.layersModelBlockWrap}>{renderModelBlock(model)}</div>
                  ) : null}
                </div>
              );
            })}
            {hasOrphaned ? (() => {
              const open = isModelOpen(ORPHANED_MODEL_KEY);
              return (
                <div key={ORPHANED_MODEL_KEY}>
                  <button
                    type="button"
                    className={styles.layersViewOptionsTrigger}
                    onClick={() => setModelOpenById(ORPHANED_MODEL_KEY, !open)}
                    aria-expanded={open}
                  >
                    {open ? (
                      <GroupChevron open={true} />
                    ) : (
                      <GroupChevron open={false} />
                    )}
                    <span>Orphaned</span>
                  </button>
                  {open ? (
                    <div className={styles.layersModelBlockWrap}>
                      {renderModelBlockInner(ORPHANED_MODEL_KEY, indexByModel![ORPHANED_MODEL_KEY])}
                    </div>
                  ) : null}
                </div>
              );
            })() : null}
            {Array.from({ length: TEST_SCROLL_ITEMS }, (_, i) => (
              <Row key={`test-scroll-${i}`} indent={0} label={`Test layer ${i + 1}`} tabIndex={0} data-layer-key={`test-${i}`} data-layer-type="test-row" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


