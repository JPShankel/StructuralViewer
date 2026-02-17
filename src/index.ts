/**
 * Hedral Viewer v2
 * Main package export
 */

// Main component
export { HedralViewer } from './components/HedralViewer';
export type { HedralViewerProps } from './components/HedralViewer';
export { LeftSidebar } from './components/Sidebars/LeftSidebar/left-sidebar';
export { ViewsTab } from './components/Sidebars/LeftSidebar/views-tab';
export { DesignTab } from './components/Sidebars/LeftSidebar/design-tab';
export { ComputeTab } from './components/Sidebars/LeftSidebar/compute-tab';
export { WorkflowsTab } from './components/Sidebars/LeftSidebar/workflows-tab';
export { GenerationTab } from './components/Sidebars/LeftSidebar/generation-tab';
export { RendersTab } from './components/Sidebars/LeftSidebar/renders-tab';

// Host bridge (public embedding surface)
export { createHedralViewerBridge } from './bridge/host-bridge';
export type {
  HedralHydrationEntityPayload,
  HedralHydrationRequest,
  HedralPingPayload,
  HedralPingResponse,
  HedralViewerBridge,
  HedralViewerInput,
  HedralViewerOutput,
  HedralViewerReadyPayload,
} from './bridge/host-bridge';

// Core contexts (optional host composition)
export {
  EcsProvider,
  useEcsApi,
  useEcsStore,
} from './contexts/ECSContext';
export type { EcsProviderProps, EcsStoreApi } from './contexts/ECSContext';

export {
  createSelectionStore,
  useSelectionApi,
  useSelectionStore,
} from './stores/selection-store';
export type {
  PickTarget,
  SelectionState,
  SelectionStore,
} from './stores/selection-store';

export {
  ViewOptionsProvider,
  useViewOptionsApi,
  useViewOptionsStore,
} from './contexts/ViewOptionsContext';
export type {
  ViewOptionsProviderProps,
  ViewOptionsStoreApi,
} from './contexts/ViewOptionsContext';
