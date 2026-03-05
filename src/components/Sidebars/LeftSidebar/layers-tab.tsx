import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Box, Circle, Layers, Settings } from 'lucide-react';

import { useEcsStore } from '@/contexts/ECSContext';
import { buildLayersIndex, type LayersIndex } from './layers-index';
import { useLayersVisibilityStore, type LayersTreeArrangement } from '@/stores/layers-visibility-store';
import { useSelectionStore } from '@/stores/selection-store';
import { useViewOptionsStore } from '@/contexts/ViewOptionsContext';
import styles from '../Shared/sidebar.module.css';
import {
  DEFAULT_VIEWPORT_ID,
  getNodeHeight,
  ORPHANED_MODEL_KEY,
  VIRTUALIZATION_THRESHOLD,
} from './layers-tab.util';
import { buildLayerNodes } from './layers-tab.util';
import type { ScrollNode } from './layers-tab.types';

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

const GROUP_ICON_SIZE = 14;

function Row({
  indent,
  label,
  icon,
  iconClassName,
  right,
  onClickLabel,
  muted,
  isSelected,
  isHoveredFromViewport,
  onMouseEnter,
  onMouseLeave,
  tabIndex,
  dataLayerKey,
  dataLayerType,
}: {
  indent: number;
  label: string;
  icon?: React.ReactNode;
  iconClassName?: string;
  right?: React.ReactNode;
  onClickLabel?: () => void;
  muted?: boolean;
  isSelected?: boolean;
  isHoveredFromViewport?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  tabIndex?: number;
  dataLayerKey?: string;
  dataLayerType?: string;
}) {
  const rootClassName = [
    styles.layersRowRoot,
    isSelected ? styles.layersRowRootSelected : '',
    isHoveredFromViewport ? styles.layersRowRootViewportHovered : '',
    onMouseEnter ? styles.layersRowRootHoverable : '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div
      className={rootClassName}
      style={{ paddingLeft: 8 + indent * 14 }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      tabIndex={tabIndex}
      data-layer-key={dataLayerKey}
      data-layer-type={dataLayerType}
    >
      <div
        className={`${styles.layersRowLabel} ${muted ? styles.layersRowLabelMuted : ''} ${onClickLabel ? styles.layersRowLabelClickable : ''}`.trim()}
        onClick={onClickLabel}
        title={label}
      >
        {icon ? (
          <span className={styles.layersRowLabelWithIcon}>
            <span
              className={[styles.layersRowIcon, iconClassName].filter(Boolean).join(' ')}
              aria-hidden="true"
            >
              {icon}
            </span>
            <span className={styles.layersRowLabelText}>{label}</span>
          </span>
        ) : (
          label
        )}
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

export default function LayersTab() {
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

  const selected = useSelectionStore((s) => s.selected);
  const setSelected = useSelectionStore((s) => s.setSelected);
  const hovered = useSelectionStore((s) => s.hovered);
  const setHovered = useSelectionStore((s) => s.setHovered);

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

  const flatScrollNodes = useMemo(
    () =>
      buildLayerNodes({
        models,
        indexByModel,
        modelOpen,
        arrangement,
        expanded,
        getUnassignedForIndex,
        hasOrphaned,
      }),
    [
      models,
      indexByModel,
      modelOpen,
      arrangement,
      expanded,
      getUnassignedForIndex,
      hasOrphaned,
    ]
  );

  const viewportOptions = useViewOptionsStore(
    (s) => s.optionsByViewportId[viewportId] ?? { physical: true, analytical: false }
  );
  const setPhysicalForViewport = useViewOptionsStore((s) => s.setPhysicalForViewport);
  const setAnalyticalForViewport = useViewOptionsStore((s) => s.setAnalyticalForViewport);
  const physical = viewportOptions.physical;
  const analytical = viewportOptions.analytical;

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

  const renderEntityRow = (
    idx: LayersIndex,
    appId: string,
    indent: number,
    dataLayerKey?: string,
    dataLayerType?: string
  ) => {
    const e = idx.entitiesByApplicationId[appId];
    if (!e) return null;
    const visible = isEntityVisible(appId);
    const isSelectedEntity = selected?.applicationId === appId;
    const isHoveredFromViewport = hovered?.applicationId === appId;
    return (
      <Row
        key={appId}
        indent={indent}
        label={e.name}
        icon={<Circle size={GROUP_ICON_SIZE} />}
        iconClassName={styles.layersRowIconEntity}
        muted={!visible}
        isSelected={isSelectedEntity}
        isHoveredFromViewport={isHoveredFromViewport}
        onClickLabel={() =>
          setSelected(isSelectedEntity ? null : { applicationId: appId, meshKey: appId })
        }
        onMouseEnter={() => setHovered({ applicationId: appId, meshKey: appId }, 'sidebar')}
        onMouseLeave={() => setHovered(null)}
        dataLayerKey={dataLayerKey}
        dataLayerType={dataLayerType}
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

  const renderGroupRow = (
    groupKey: string,
    indent: number,
    label: string,
    entityIds: string[],
    dataLayerKey?: string,
    dataLayerType?: 'level-group' | 'type-group'
  ) => {
    const open = expanded[groupKey] ?? false;
    const anyVisible =
      entityIds.length === 0 ? true : entityIds.some((id) => isEntityVisible(id));
    const groupIcon =
      dataLayerType === 'level-group' ? (
        <Layers size={GROUP_ICON_SIZE} />
      ) : dataLayerType === 'type-group' ? (
        <Box size={GROUP_ICON_SIZE} />
      ) : undefined;
    return (
      <Row
        indent={indent}
        label={label}
        icon={groupIcon}
        iconClassName={
          dataLayerType === 'level-group'
            ? styles.layersRowIconLevel
            : dataLayerType === 'type-group'
              ? styles.layersRowIconType
              : undefined
        }
        muted={!anyVisible}
        onClickLabel={() => toggleExpanded(groupKey)}
        dataLayerKey={dataLayerKey}
        dataLayerType={dataLayerType}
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
              title={anyVisible ? 'Hide all in group' : 'Show all in group'}
              onClick={() => setEntitiesVisible(viewportId, entityIds, !anyVisible)}
              disabled={entityIds.length === 0}
            >
              <EyeIcon off={!anyVisible} />
            </IconButton>
          </>
        }
      />
    );
  };

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  // flatScrollNodes includes every entity-row; virtualization applies to rows, not just model blocks (HEDSWE-150).
  const virtualizer = useVirtualizer({
    count: flatScrollNodes.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: (index) => getNodeHeight(flatScrollNodes[index]),
    getItemKey: (index) => flatScrollNodes[index].key,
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
            <div className={styles.layersTreeViewOptionsBlock}>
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
          return renderGroupRow(node.groupKey, node.indent, node.levelName, node.entityIds, node.key, node.type);

        case 'type-group':
          return renderGroupRow(node.groupKey, node.indent, node.typeId, node.entityIds, node.key, node.type);

        case 'entity-row': {
          const idx = indexByModel[node.modelId];
          if (!idx) return null;
          return renderEntityRow(idx, node.entityId, node.indent, node.key, node.type);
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
                  ref={virtualizer.measureElement}
                  data-index={virtualRow.index}
                  data-layer-index={virtualRow.index}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    minHeight: getNodeHeight(node),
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
            {flatScrollNodes.map((node) => (
              <div
                key={node.key}
                style={{
                  minHeight: getNodeHeight(node),
                }}
              >
                {renderScrollNode(node)}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


