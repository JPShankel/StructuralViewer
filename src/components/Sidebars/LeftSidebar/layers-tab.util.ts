import type { LayerEntityItem, LayersIndex } from './layers-index';
import type { BuildLayerNodesParams, ScrollNode } from './layers-tab.types';

const DEFAULT_VIEWPORT_ID = 'default';
const ORPHANED_MODEL_KEY = '__orphaned__';

/** Below this many scroll nodes we render the list without virtualization. */
const VIRTUALIZATION_THRESHOLD = 80;

const ROW_HEIGHT = 32;
const MODEL_HEADER_HEIGHT = 40;

const ROW_HEIGHTS: Record<ScrollNode['type'], number> = {
  'model-header': MODEL_HEADER_HEIGHT,
  'orphan-header': MODEL_HEADER_HEIGHT,
  'physical-section-header': ROW_HEIGHT,
  'analytical-section-header': ROW_HEIGHT,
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
  physical: boolean,
  analytical: boolean
): string[] {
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
  expanded: Record<string, boolean>,
  sectionIndent: number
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
      indent: sectionIndent,
      entityIds,
    },
    ...(isOpen
      ? typeEntries.flatMap(([typeId, ids]) =>
          buildTypeGroup(
            modelKey,
            typeId,
            ids,
            `${groupKey}:type:${typeId}`,
            sectionIndent + 1,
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
  physical: boolean,
  analytical: boolean,
  sectionIndent: number
): ScrollNode[] {
  if (idx.typeIds.length === 0) {
    return [
      {
        type: 'empty-message',
        key: `${keyPrefix}no-entities`,
        modelId: modelKey,
        message: 'No entities.',
      },
    ];
  }
  return idx.typeIds
    .map((typeId) => {
      const ids = filterEntityIdsByViewOptions(idx, idx.byType[typeId] ?? [], physical, analytical);
      return [typeId, ids] as const;
    })
    .filter(([, ids]) => ids.length > 0)
    .flatMap(([typeId, ids]) =>
      buildTypeGroup(modelKey, typeId, ids, `${keyPrefix}type:${typeId}`, sectionIndent, expanded)
    );
}

function buildByLevel(
  modelKey: string,
  idx: LayersIndex,
  keyPrefix: string,
  expanded: Record<string, boolean>,
  getUnassignedForIndex: BuildLayerNodesParams['getUnassignedForIndex'],
  physical: boolean,
  analytical: boolean,
  sectionIndent: number
): ScrollNode[] {
  if (idx.levels.length === 0) {
    return buildByEntityType(modelKey, idx, keyPrefix, expanded, physical, analytical, sectionIndent);
  }

  const levelNodes = idx.levels.flatMap((lvl) => {
    const typeEntries: [string, string[]][] = idx.typeIds
      .map((typeId) => [
        typeId,
        filterEntityIdsByViewOptions(
          idx,
          idx.byLevelType[`${lvl.applicationId}::${typeId}`] ?? [],
          physical,
          analytical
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
      expanded,
      sectionIndent
    );
  });

  const { unassignedByType } = getUnassignedForIndex(idx);
  const sorted: [string, string[]][] = Array.from(unassignedByType.entries())
    .map(
      ([typeId, ids]): [string, string[]] => [
        typeId,
        filterEntityIdsByViewOptions(idx, ids, physical, analytical),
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
          expanded,
          sectionIndent
        )
      : [];

  return [...levelNodes, ...unassignedNodes];
}

function buildSectionContent(
  modelKey: string,
  idx: LayersIndex,
  keyPrefix: string,
  arrangement: string,
  expanded: Record<string, boolean>,
  getUnassignedForIndex: BuildLayerNodesParams['getUnassignedForIndex'],
  physical: boolean,
  analytical: boolean
): ScrollNode[] {
  if (idx.entities.length === 0) {
    return [
      {
        type: 'empty-message',
        key: `${keyPrefix}empty`,
        modelId: modelKey,
        message: 'No entities in this model.',
      },
    ];
  }
  const filteredIds = filterEntityIdsByViewOptions(
    idx,
    idx.entities.map((e) => e.applicationId),
    physical,
    analytical
  );
  if (filteredIds.length === 0) {
    return [
      {
        type: 'empty-message',
        key: `${keyPrefix}no-match`,
        modelId: modelKey,
        message: physical ? 'No physical entities.' : 'No analytical entities.',
      },
    ];
  }
  const sectionIndent = 1;
  return arrangement === 'by-level'
    ? buildByLevel(
        modelKey,
        idx,
        keyPrefix,
        expanded,
        getUnassignedForIndex,
        physical,
        analytical,
        sectionIndent
      )
    : buildByEntityType(modelKey, idx, keyPrefix, expanded, physical, analytical, sectionIndent);
}

function buildModelRows(
  modelKey: string,
  idx: LayersIndex,
  arrangement: string,
  expanded: Record<string, boolean>,
  modelOpen: Record<string, boolean>,
  sectionOpen: Record<string, boolean>,
  getUnassignedForIndex: BuildLayerNodesParams['getUnassignedForIndex'],
  modelName?: string
): ScrollNode[] {
  const isOpen = modelOpen[modelKey] !== false;
  const physicalSectionKey = `${modelKey}:physical`;
  const analyticalSectionKey = `${modelKey}:analytical`;
  const physicalOpen = sectionOpen[physicalSectionKey] !== false;
  const analyticalOpen = sectionOpen[analyticalSectionKey] !== false;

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

  const physicalPrefix = `model:${modelKey}:physical:`;
  const analyticalPrefix = `model:${modelKey}:analytical:`;

  const physicalContent = buildSectionContent(
    modelKey,
    idx,
    physicalPrefix,
    arrangement,
    expanded,
    getUnassignedForIndex,
    true,
    false
  );
  const analyticalContent = buildSectionContent(
    modelKey,
    idx,
    analyticalPrefix,
    arrangement,
    expanded,
    getUnassignedForIndex,
    false,
    true
  );

  const physicalEntityIds = filterEntityIdsByViewOptions(
    idx,
    idx.entities.map((e) => e.applicationId),
    true,
    false
  );
  const analyticalEntityIds = filterEntityIdsByViewOptions(
    idx,
    idx.entities.map((e) => e.applicationId),
    false,
    true
  );
  const allEntityIds = [
    ...new Set([...physicalEntityIds, ...analyticalEntityIds]),
  ];

  return [
    header,
    {
      type: 'physical-section-header',
      key: `${modelKey}-physical`,
      modelId: modelKey,
      open: physicalOpen,
      entityIds: physicalEntityIds,
    },
    ...(physicalOpen ? physicalContent : []),
    {
      type: 'analytical-section-header',
      key: `${modelKey}-analytical`,
      modelId: modelKey,
      open: analyticalOpen,
      entityIds: analyticalEntityIds,
    },
    ...(analyticalOpen ? analyticalContent : []),
    {
      type: 'model-actions',
      key: `${modelKey}-actions`,
      modelId: modelKey,
      entityIds: allEntityIds,
    },
  ];
}

export function buildLayerNodes({
  models,
  indexByModel,
  modelOpen,
  sectionOpen,
  arrangement,
  expanded,
  getUnassignedForIndex,
  hasOrphaned,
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
          sectionOpen,
          getUnassignedForIndex,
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
          sectionOpen,
          getUnassignedForIndex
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
