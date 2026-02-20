export type PanelType = 'viewport';

export type PanelId = string;
export type TabId = string;

export interface PanelTab {
  id: TabId;
  type: PanelType;
  title: string;
}

export type WorkspaceNode = SplitNode | LeafNode;

export interface SplitNode {
  kind: 'split';
  id: string;
  direction: 'row' | 'col'; // row = left/right, col = top/bottom
  ratio: number; // 0..1 size of `a`
  a: WorkspaceNode;
  b: WorkspaceNode;
}

export interface LeafNode {
  kind: 'leaf';
  panelId: PanelId;
  tabs: PanelTab[];
  activeTabId: TabId;
}

export type SplitPath = Array<'a' | 'b'>;

export interface WorkspaceState {
  root: WorkspaceNode;
  nextTabNum: number;
  nextPanelNum: number;
  /** Tab id of the single viewport panel considered "active" (highlighted). */
  activeViewportTabId: TabId;
}

export type DragPayload =
  | { kind: 'tab'; tabId: TabId; fromPanelId: PanelId }
  | { kind: 'panel'; panelId: PanelId };



