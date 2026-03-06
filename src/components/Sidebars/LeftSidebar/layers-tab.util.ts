import type { LayerEntityItem, LayersIndex } from './layers-index';
import type { BuildLayerNodesParams, ScrollNode, ViewOptionsFilter } from './layers-tab.types';

const DEFAULT_VIEWPORT_ID = 'default';
const ORPHANED_MODEL_KEY = '__orphaned__';

/** Below this many scroll nodes we render the list without virtualization. */
const VIRTUALIZATION_THRESHOLD = 80;

const ROW_HEIGHT = 32;
const MODEL_HEADER_HEIGHT = 40;

/** Extra space between the arrangement dropdown and the tree list. */
const TREE_SELECTOR_MARGIN = 16;

/** Extra space between the View Options (Physical/Analytical) block and the Options Tree dropdown. */
const VIEW_OPTIONS_MARGIN = 6;

const ROW_HEIGHTS: Record<ScrollNode['type'], number> = {
  'model-header': MODEL_HEADER_HEIGHT,
  'orphan-header': MODEL_HEADER_HEIGHT,
  'view-options': 80 + VIEW_OPTIONS_MARGIN,
  'arrangement-selector': 60 + TREE_SELECTOR_MARGIN,
  'model-actions': 50,
  'empty-message': 40,
  'level-group': ROW_HEIGHT,
  'type-group': ROW_HEIGHT,
  'entity-row': ROW_HEIGHT,
};

const getNodeHeight = (node: ScrollNode | undefined): number =>
  (node && ROW_HEIGHTS[node.type]) ?? ROW_HEIGHT;

const GROUP_DEFAULTS = {
  'level-group': false,
  'type-nested': false,
  'type-top': false,
} as const;

function entityPassesViewFilter(
  entity: LayerEntityItem,
  physical: boolean,
  analytical: boolean
): boolean {
  if (!physical && !analytical) return false;
  const isPhys = entity.isPhysical;
  const isAnal = entity.isAnalytical;
  if ((isPhys && !physical) || (isAnal && !analytical)) return false;
  if (!isPhys && !isAnal && !physical) return false;
  return true;
}

function filterEntityIdsByViewOptions(
  idx: LayersIndex,
  entityIds: string[],
  viewOptions: ViewOptionsFilter
): string[] {
  const { physical, analytical } = viewOptions;
  return entityIds.filter((id) => {
    const e = idx.entitiesByApplicationId[id];
    return e ? entityPassesViewFilter(e, physical, analytical) : false;
  });
}

function buildEntityRows(
  modelKey: string,
  entityIds: string[],
  typeKey: string,
  indent: number
): ScrollNode[] {
  return entityIds.map((entityId) => ({
    type: 'entity-row' as const,
    key: `${typeKey}:entity:${entityId}`,
    modelId: modelKey,
    entityId,
    indent,
  }));
}

function buildTypeGroup(
  modelKey: string,
  typeId: string,
  ids: string[],
  typeKey: string,
  indent: number,
  expanded: Record<string, boolean>,
  parentLevelId?: string
): ScrollNode[] {
  const defaultKey = parentLevelId ? 'type-nested' : 'type-top';
  const isOpen = expanded[typeKey] ?? GROUP_DEFAULTS[defaultKey];

  return [
    {
      type: 'type-group',
      key: typeKey,
      modelId: modelKey,
      groupKey: typeKey,
      typeId,
      indent,
      entityIds: ids,
      ...(parentLevelId && { parentLevelId }),
    },
    ...(isOpen ? buildEntityRows(modelKey, ids, typeKey, indent + 1) : []),
  ];
}

function buildLevelGroup(
  modelKey: string,
  keyPrefix: string,
  levelId: string,
  levelName: string,
  typeEntries: [string, string[]][],
  expanded: Record<string, boolean>
): ScrollNode[] {
  const groupKey = `${keyPrefix}level:${levelId}`;
  const isOpen = expanded[groupKey] ?? GROUP_DEFAULTS['level-group'];
  const entityIds = typeEntries.flatMap(([, ids]) => ids);

  return [
    {
      type: 'level-group',
      key: groupKey,
      modelId: modelKey,
      groupKey,
      levelId,
      levelName,
      indent: 0,
      entityIds,
    },
    ...(isOpen
      ? typeEntries.flatMap(([typeId, ids]) =>
          buildTypeGroup(
            modelKey,
            typeId,
            ids,
            `${groupKey}:type:${typeId}`,
            1,
            expanded,
            levelId
          )
        )
      : []),
  ];
}

function buildByEntityType(
  modelKey: string,
  idx: LayersIndex,
  keyPrefix: string,
  expanded: Record<string, boolean>,
  viewOptions: ViewOptionsFilter
): ScrollNode[] {
  if (idx.typeIds.length === 0) {
    return [
      {
        type: 'empty-message',
        key: `${modelKey}-no-entities`,
        modelId: modelKey,
        message: 'No entities.',
      },
    ];
  }
  return idx.typeIds
    .map((typeId) => {
      const ids = filterEntityIdsByViewOptions(idx, idx.byType[typeId] ?? [], viewOptions);
      return [typeId, ids] as const;
    })
    .filter(([, ids]) => ids.length > 0)
    .flatMap(([typeId, ids]) =>
      buildTypeGroup(modelKey, typeId, ids, `${keyPrefix}type:${typeId}`, 0, expanded)
    );
}

function buildByLevel(
  modelKey: string,
  idx: LayersIndex,
  keyPrefix: string,
  expanded: Record<string, boolean>,
  getUnassignedForIndex: BuildLayerNodesParams['getUnassignedForIndex'],
  viewOptions: ViewOptionsFilter
): ScrollNode[] {
  if (idx.levels.length === 0) {
    return buildByEntityType(modelKey, idx, keyPrefix, expanded, viewOptions);
  }

  const levelNodes = idx.levels.flatMap((lvl) => {
    const typeEntries: [string, string[]][] = idx.typeIds
      .map((typeId) => [
        typeId,
        filterEntityIdsByViewOptions(
          idx,
          idx.byLevelType[`${lvl.applicationId}::${typeId}`] ?? [],
          viewOptions
        ),
      ] as [string, string[]])
      .filter(([, ids]) => ids.length > 0);
    if (typeEntries.length === 0) return [];
    return buildLevelGroup(
      modelKey,
      keyPrefix,
      lvl.applicationId,
      lvl.name,
      typeEntries,
      expanded
    );
  });

  const { unassignedByType } = getUnassignedForIndex(idx);
  const sorted: [string, string[]][] = Array.from(unassignedByType.entries())
    .map(
      ([typeId, ids]): [string, string[]] => [
        typeId,
        filterEntityIdsByViewOptions(idx, ids, viewOptions),
      ]
    )
    .filter(([, ids]) => ids.length > 0)
    .sort((a, b) => a[0].localeCompare(b[0]));

  const unassignedNodes =
    sorted.length > 0
      ? buildLevelGroup(
          modelKey,
          keyPrefix,
          '__unassigned__',
          'Unassigned',
          sorted,
          expanded
        )
      : [];

  return [...levelNodes, ...unassignedNodes];
}

function buildModelRows(
  modelKey: string,
  idx: LayersIndex,
  arrangement: string,
  expanded: Record<string, boolean>,
  modelOpen: Record<string, boolean>,
  getUnassignedForIndex: BuildLayerNodesParams['getUnassignedForIndex'],
  viewOptionsParam: ViewOptionsFilter,
  modelName?: string
): ScrollNode[] {
  const isOpen = modelOpen[modelKey] !== false;
  const keyPrefix = `model:${modelKey}:`;

  const header: ScrollNode = modelName
    ? {
        type: 'model-header',
        key: modelKey,
        modelId: modelKey,
        modelName,
        open: isOpen,
      }
    : { type: 'orphan-header', key: modelKey, open: isOpen };

  if (!isOpen) return [header];

  const viewOptions = viewOptionsParam;
  const filteredEntityIds = filterEntityIdsByViewOptions(
    idx,
    idx.entities.map((e) => e.applicationId),
    viewOptions
  );

  const contentNodes =
    idx.entities.length === 0
      ? [
          {
            type: 'empty-message' as const,
            key: `${modelKey}-empty`,
            modelId: modelKey,
            message: 'No entities in this model.',
          },
        ]
      : filteredEntityIds.length === 0
        ? [
            {
              type: 'empty-message' as const,
              key: `${modelKey}-no-match`,
              modelId: modelKey,
              message: 'No entities match the current view options.',
            },
          ]
        : arrangement === 'by-level'
          ? buildByLevel(
              modelKey,
              idx,
              keyPrefix,
              expanded,
              getUnassignedForIndex,
              viewOptions
            )
          : buildByEntityType(modelKey, idx, keyPrefix, expanded, viewOptions);

  return [
    header,
    { type: 'view-options', key: `${modelKey}-view-options`, modelId: modelKey },
    {
      type: 'arrangement-selector',
      key: `${modelKey}-arrangement`,
      modelId: modelKey,
    },
    ...contentNodes,
    {
      type: 'model-actions',
      key: `${modelKey}-actions`,
      modelId: modelKey,
      entityIds: filteredEntityIds,
    },
  ];
}

export function buildLayerNodes({
  models,
  indexByModel,
  modelOpen,
  arrangement,
  expanded,
  getUnassignedForIndex,
  hasOrphaned,
  viewOptions,
}: BuildLayerNodesParams): ScrollNode[] {
  if (!indexByModel) return [];

  const modelNodes = models.flatMap((model) => {
    const idx = indexByModel[model.id];
    return idx
      ? buildModelRows(
          model.id,
          idx,
          arrangement,
          expanded,
          modelOpen,
          getUnassignedForIndex,
          viewOptions,
          model.name
        )
      : [];
  });

  const orphanNodes =
    hasOrphaned && indexByModel[ORPHANED_MODEL_KEY]
      ? buildModelRows(
          ORPHANED_MODEL_KEY,
          indexByModel[ORPHANED_MODEL_KEY],
          arrangement,
          expanded,
          modelOpen,
          getUnassignedForIndex,
          viewOptions
        )
      : [];

  return [...modelNodes, ...orphanNodes];
}

export {
  DEFAULT_VIEWPORT_ID,
  getNodeHeight,
  MODEL_HEADER_HEIGHT,
  ORPHANED_MODEL_KEY,
  ROW_HEIGHT,
  VIRTUALIZATION_THRESHOLD,
};
