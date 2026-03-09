import type { LayersIndex } from './layers-index';

export interface BuildLayerNodesParams {
  models: { id: string; name: string }[];
  indexByModel: Record<string, LayersIndex> | null;
  modelOpen: Record<string, boolean>;
  sectionOpen: Record<string, boolean>;
  arrangement: string;
  expanded: Record<string, boolean>;
  getUnassignedForIndex: (idx: LayersIndex) => {
    unassignedIds: string[];
    unassignedByType: Map<string, string[]>;
  };
  hasOrphaned: boolean;
}

type BaseNode = {
  key: string;
};

type ModelNode = BaseNode & {
  modelId: string;
};

type NodeMap = {
  'model-header': ModelNode & { modelName: string; open: boolean };
  'physical-section-header': ModelNode & { open: boolean; entityIds: string[] };
  'analytical-section-header': ModelNode & { open: boolean; entityIds: string[] };
  'level-group': ModelNode & {
    groupKey: string;
    levelId: string;
    levelName: string;
    indent: number;
    entityIds: string[];
  };
  'type-group': ModelNode & {
    groupKey: string;
    typeId: string;
    indent: number;
    entityIds: string[];
    parentLevelId?: string;
  };
  'entity-row': ModelNode & { entityId: string; indent: number };
  'empty-message': ModelNode & { message: string };
  'model-actions': ModelNode & { entityIds: string[] };
  'orphan-header': BaseNode & { open: boolean };
};

export type ScrollNode = {
  [K in keyof NodeMap]: NodeMap[K] & { type: K };
}[keyof NodeMap];
