// Internal export surface for advanced host composition.
// Not part of the stable public API; use with care.

export { ShellLayout } from './components/HedralViewer/shell-layout';
export { EmbeddedShell } from './components/HedralViewer/embedded-shell';
export { StandaloneShell } from './components/HedralViewer/standalone-shell';

export { CentralPanel } from './components/Panels/CentralPanel/central-panel';

export { PanelWorkspace } from './components/PanelSystem/panel-workspace';
export { PanelHost } from './components/PanelSystem/panel-host';
export { getPanelDefinition, PANEL_REGISTRY } from './components/PanelSystem/panel-registry';
export type { PanelDefinition } from './components/PanelSystem/panel-registry';
export type { PanelDefinition as PanelComponentDefinition, PanelId } from './components/PanelSystem/panel-types';
export type {
  DragPayload,
  LeafNode,
  PanelId as WorkspacePanelId,
  PanelTab,
  PanelType,
  SplitNode,
  SplitPath,
  TabId,
  WorkspaceNode,
  WorkspaceState,
} from './components/PanelSystem/workspace-types';
