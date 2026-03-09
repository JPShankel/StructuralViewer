import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo } from 'react';
import { Box, Circle, Layers, LineChart, Package } from 'lucide-react';

import { useEcsStore } from '@/contexts/ECSContext';
import { buildLayersIndex, type LayersIndex } from './layers-index';
import {
  useLayersVisibilityStore,
  type LayersTreeArrangement,
} from '@/stores/layers-visibility-store';
import { useSelectionStore } from '@/stores/selection-store';
import { useViewOptionsStore } from '@/contexts/ViewOptionsContext';
import styles from '../Shared/sidebar.module.css';
import { DEFAULT_VIEWPORT_ID, ORPHANED_MODEL_KEY } from './layers-tab.util';
import type { ScrollNode } from './layers-tab.types';
import { LayerRow } from './layer-row';
import { LayersTree } from './layers-tree';
import { useLayersTreeNodes } from './use-layers-tree-nodes';
import {
  EyeIcon,
  GroupChevron,
  LayersIconButton,
} from './layers-tree-primitives';

const GROUP_ICON_SIZE = 14;

function useActiveViewportId(): string {
  const activeViewportTabId = useViewOptionsStore((s) => s.activeViewportTabId);
  return activeViewportTabId ?? DEFAULT_VIEWPORT_ID;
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
  const visibilityVersion = useLayersVisibilityStore(
    (s) => s.visibilityVersionByViewport[viewportId] ?? 0
  );
  const syncEntities = useLayersVisibilityStore((s) => s.syncEntities);
  const setEntitiesVisible = useLayersVisibilityStore((s) => s.setEntitiesVisible);
  const toggleEntityVisible = useLayersVisibilityStore((s) => s.toggleEntityVisible);

  const { selected, setSelected, hovered, setHovered } = useSelectionStore((state) => ({
    selected: state.selected,
    setSelected: state.setSelected,
    hovered: state.hovered,
    setHovered: state.setHovered,
  }));

  const indexByModel = useMemo(() => {
    if (ecsStatus !== 'ready' || models.length === 0) return null;
    const out: Record<string, LayersIndex> = {};
    const orphanedEntities: typeof entitiesByApplicationId = {};
    for (const model of models) {
      const filtered: Record<string, (typeof entitiesByApplicationId)[string]> = {};
      for (const [appId, row] of Object.entries(entitiesByApplicationId)) {
        if (row.modelId === model.id) filtered[appId] = row;
      }
      out[model.id] = buildLayersIndex(filtered);
    }
    const modelIds = new Set(models.map((m) => m.id));
    for (const [appId, row] of Object.entries(entitiesByApplicationId)) {
      if (!modelIds.has(row.modelId)) {
        orphanedEntities[appId] = row;
      }
    }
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

  const defaultHiddenEntityIds = useMemo(() => {
    if (!indexByModel) return new Set<string>();
    const set = new Set<string>();
    for (const index of Object.values(indexByModel)) {
      for (const e of index.entities) {
        if (e.isAnalytical) set.add(e.applicationId);
      }
    }
    return set;
  }, [indexByModel]);

  useEffect(() => {
    if (allEntityIds.length === 0) return;
    syncEntities(viewportId, allEntityIds, defaultHiddenEntityIds);
  }, [viewportId, allEntityIds, defaultHiddenEntityIds, syncEntities]);

  const hasOrphaned =
    indexByModel != null && ORPHANED_MODEL_KEY in indexByModel;
  const { flatScrollNodes, setModelOpenById, setSectionOpenById } = useLayersTreeNodes({
    models,
    indexByModel,
    arrangement,
    expanded,
    hasOrphaned,
  });

  if (ecsStatus !== 'ready') {
    return (
      <div className={styles.layersRoot}>
        <div className={styles.layersTopSection}>
          <div className={styles.layersOptionsTreeLabel}>Options Tree</div>
        </div>
        <div className={styles.layersHelpBlock}>
          Load a project to see levels and entity visibility.
        </div>
      </div>
    );
  }

  if (!indexByModel || models.length === 0) {
    return (
      <div className={styles.layersRoot}>
        <div className={styles.layersTopSection}>
          <div className={styles.layersOptionsTreeLabel}>Options Tree</div>
        </div>
        <div className={styles.layersHelpBlock}>No ECS index available.</div>
      </div>
    );
  }

  const entityVisibility =
    useLayersVisibilityStore.getState().entityVisibilityByViewport[viewportId] ?? {};
  const isEntityVisible = (applicationId: string) =>
    entityVisibility[applicationId] ?? true;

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
      <LayerRow
        key={appId}
        indent={indent}
        label={e.name}
        icon={<Circle size={GROUP_ICON_SIZE} />}
        iconClassName={styles.layersRowIconEntity}
        muted={!visible}
        isSelected={isSelectedEntity}
        isHoveredFromViewport={isHoveredFromViewport}
        onClickLabel={() =>
          setSelected(
            isSelectedEntity ? null : { applicationId: appId, meshKey: appId }
          )
        }
        onMouseEnter={() =>
          setHovered({ applicationId: appId, meshKey: appId }, 'sidebar')
        }
        onMouseLeave={() => setHovered(null)}
        dataLayerKey={dataLayerKey}
        dataLayerType={dataLayerType}
        right={
          <LayersIconButton
            title={visible ? 'Hide entity' : 'Show entity'}
            onClick={() => toggleEntityVisible(viewportId, appId)}
          >
            <EyeIcon off={!visible} />
          </LayersIconButton>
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
      entityIds.length === 0 || entityIds.some((id) => isEntityVisible(id));
    const groupIcon =
      dataLayerType === 'level-group' ? (
        <Layers size={GROUP_ICON_SIZE} />
      ) : dataLayerType === 'type-group' ? (
        <Box size={GROUP_ICON_SIZE} />
      ) : undefined;
    return (
      <LayerRow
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
            <LayersIconButton
              title={open ? 'Collapse' : 'Expand'}
              onClick={() => toggleExpanded(groupKey)}
              disabled={entityIds.length === 0}
            >
              <GroupChevron open={open} />
            </LayersIconButton>
            <LayersIconButton
              title={anyVisible ? 'Hide all in group' : 'Show all in group'}
              onClick={() =>
                setEntitiesVisible(viewportId, entityIds, !anyVisible)
              }
              disabled={entityIds.length === 0}
            >
              <EyeIcon off={!anyVisible} />
            </LayersIconButton>
          </>
        }
      />
    );
  };

  const renderSectionHeaderRow = (
    sectionKey: string,
    label: string,
    open: boolean,
    entityIds: string[],
    dataLayerKey: string,
    dataLayerType: 'physical-section-header' | 'analytical-section-header',
    icon: ReactNode,
    iconClassName: string | undefined
  ) => {
    const anyVisible =
      entityIds.length === 0 || entityIds.some((id) => isEntityVisible(id));
    const toggleSection = () => setSectionOpenById(sectionKey, !open);
    return (
      <LayerRow
        indent={0}
        label={label}
        icon={icon}
        iconClassName={iconClassName}
        muted={!anyVisible}
        onClickLabel={toggleSection}
        dataLayerKey={dataLayerKey}
        dataLayerType={dataLayerType}
        right={
          <>
            <LayersIconButton
              title={open ? 'Collapse' : 'Expand'}
              onClick={toggleSection}
              disabled={entityIds.length === 0}
            >
              <GroupChevron open={open} />
            </LayersIconButton>
            <LayersIconButton
              title={anyVisible ? 'Hide all in section' : 'Show all in section'}
              onClick={() =>
                setEntitiesVisible(viewportId, entityIds, !anyVisible)
              }
              disabled={entityIds.length === 0}
            >
              <EyeIcon off={!anyVisible} />
            </LayersIconButton>
          </>
        }
      />
    );
  };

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
              <GroupChevron open={node.open} />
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
              <GroupChevron open={node.open} />
              <span>Orphaned</span>
            </button>
          );

        case 'physical-section-header':
          return renderSectionHeaderRow(
            `${node.modelId}:physical`,
            'Physical',
            node.open,
            node.entityIds,
            node.key,
            'physical-section-header',
            <Package size={GROUP_ICON_SIZE} />,
            styles.layersRowIconPhysical
          );

        case 'analytical-section-header':
          return renderSectionHeaderRow(
            `${node.modelId}:analytical`,
            'Analytical',
            node.open,
            node.entityIds,
            node.key,
            'analytical-section-header',
            <LineChart size={GROUP_ICON_SIZE} />,
            styles.layersRowIconAnalytical
          );

        case 'level-group':
          return renderGroupRow(
            node.groupKey,
            node.indent,
            node.levelName,
            node.entityIds,
            node.key,
            node.type
          );

        case 'type-group':
          return renderGroupRow(
            node.groupKey,
            node.indent,
            node.typeId,
            node.entityIds,
            node.key,
            node.type
          );

        case 'entity-row': {
          const idx = indexByModel[node.modelId];
          if (!idx) return null;
          return renderEntityRow(
            idx,
            node.entityId,
            node.indent,
            node.key,
            node.type
          );
        }

        case 'empty-message':
          return <div className={styles.layersEmpty}>{node.message}</div>;

        case 'model-actions':
          return (
            <div className={styles.layersBottomSection}>
              <button
                type="button"
                onClick={() =>
                  setEntitiesVisible(viewportId, node.entityIds, true)
                }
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
      setSectionOpenById,
      viewportId,
      visibilityVersion,
      arrangement,
      setArrangement,
      isEntityVisible,
      expanded,
      toggleExpanded,
      setEntitiesVisible,
      toggleEntityVisible,
      selected,
      setSelected,
      hovered,
      setHovered,
    ]
  );

  return (
    <div className={styles.layersRoot}>
      <div className={styles.layersTopSection}>
        <div className={styles.layersOptionsTreeLabel}>Options Tree</div>
        <div className={styles.selectWrap}>
          <select
            className={styles.select}
            value={arrangement}
            onChange={(e) =>
              setArrangement(e.target.value as LayersTreeArrangement)
            }
            aria-label="Layers tree arrangement"
          >
            <option value="by-level">By Level</option>
            <option value="by-entity-type">By Entity Type</option>
            <option value="by-category">By Category</option>
          </select>
        </div>
        <div className={styles.layersOptionsTreeLabel}>Models</div>
      </div>
      <LayersTree
        nodes={flatScrollNodes}
        renderNode={renderScrollNode}
        className={styles.layersTreeScroll}
      />
    </div>
  );
}
