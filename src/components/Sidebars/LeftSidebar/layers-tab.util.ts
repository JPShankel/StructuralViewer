import type { ScrollNode } from './layers-tab.types';

const DEFAULT_VIEWPORT_ID = 'default';
const ORPHANED_MODEL_KEY = '__orphaned__';

/** Below this many scroll nodes we render the list without virtualization. */
const VIRTUALIZATION_THRESHOLD = 80;

const ROW_HEIGHT = 32;
const MODEL_HEADER_HEIGHT = 40;

const ROW_HEIGHTS: Record<ScrollNode['type'], number> = {
  'model-header': MODEL_HEADER_HEIGHT,
  'orphan-header': MODEL_HEADER_HEIGHT,
  'view-options': 80,
  'arrangement-selector': 60,
  'model-actions': 50,
  'empty-message': 40,
  'level-group': ROW_HEIGHT,
  'type-group': ROW_HEIGHT,
  'entity-row': ROW_HEIGHT,
};

const getNodeHeight = (node: ScrollNode | undefined): number =>
  (node && ROW_HEIGHTS[node.type]) ?? ROW_HEIGHT;

export {
  DEFAULT_VIEWPORT_ID,
  getNodeHeight,
  MODEL_HEADER_HEIGHT,
  ORPHANED_MODEL_KEY,
  ROW_HEIGHT,
  VIRTUALIZATION_THRESHOLD,
};
