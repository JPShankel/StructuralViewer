/**
 * Hedral Viewer v2
 * Main package export
 */

// Main component
export { HedralViewer } from './components/HedralViewer';
export type { HedralViewerProps } from './components/HedralViewer';
export { LeftSidebar } from './components/Sidebars/LeftSidebar/left-sidebar';
export { default as ViewsTab } from './components/Sidebars/LeftSidebar/views-tab';
export { default as DesignTab } from './components/Sidebars/LeftSidebar/design-tab';
export { default as ComputeTab } from './components/Sidebars/LeftSidebar/compute-tab';
export { default as WorkflowsTab } from './components/Sidebars/LeftSidebar/workflows-tab';
export { default as GenerationTab } from './components/Sidebars/LeftSidebar/generation-tab';
export { default as RendersTab } from './components/Sidebars/LeftSidebar/renders-tab';

// Host bridge (public embedding surface)
export {
  createHedralViewerBridge,
  type HedralHydrationEntityPayload,
  type HedralHydrationRequest,
  type HedralPingPayload,
  type HedralPingResponse,
  type HedralViewerBridge,
  type HedralViewerInput,
  type HedralViewerOutput,
  type HedralViewerReadyPayload,
} from './bridge/host-bridge';

// Core contexts (optional host composition)
export {
  EcsProvider,
  useEcsApi,
  useEcsStore,
  type EcsProviderProps, 
  type EcsStoreApi
} from './contexts/ECSContext';

export {
  createSelectionStore,
  SelectionProvider,
  useSelectionApi,
  useSelectionStore,
  type PickTarget,
  type SelectionProviderProps,
  type SelectionState,
  type SelectionStore,
} from './stores/selection-store';

export {
  ViewOptionsProvider,
  useViewOptionsApi,
  useViewOptionsStore,
  type ViewOptionsProviderProps,
  type ViewOptionsStoreApi,
} from './contexts/ViewOptionsContext';
