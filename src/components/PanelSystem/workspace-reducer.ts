import type {
  DragPayload,
  LeafNode,
  PanelId,
  PanelTab,
  SplitNode,
  SplitPath,
  TabId,
  WorkspaceNode,
  WorkspaceState,
} from './workspace-types';

export type TileSide = 'left' | 'right' | 'top' | 'bottom';

export type WorkspaceAction =
  | { type: 'ADD_TAB'; panelId: PanelId; panelType: PanelTab['type'] }
  | { type: 'ACTIVATE_TAB'; panelId: PanelId; tabId: TabId }
  | { type: 'CLOSE_TAB'; panelId: PanelId; tabId: TabId }
  | { type: 'MOVE_TAB'; tabId: TabId; fromPanelId: PanelId; toPanelId: PanelId }
  | { type: 'MERGE_PANEL'; fromPanelId: PanelId; toPanelId: PanelId }
  | { type: 'TILE_DROP'; targetPanelId: PanelId; side: TileSide; payload: DragPayload }
  | { type: 'RESIZE_SPLIT'; path: SplitPath; ratio: number };

function clone<T>(v: T): T {
  return structuredClone(v);
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function isLeaf(n: WorkspaceNode): n is LeafNode {
  return n.kind === 'leaf';
}

function isSplit(n: WorkspaceNode): n is SplitNode {
  return n.kind === 'split';
}

function walk(node: WorkspaceNode, fn: (node: WorkspaceNode) => void) {
  fn(node);
  if (isSplit(node)) {
    walk(node.a, fn);
    walk(node.b, fn);
  }
}

/** Collect all panel IDs from the workspace tree (leaf nodes only). */
export function getAllPanelIds(root: WorkspaceNode): PanelId[] {
  const ids: PanelId[] = [];
  walk(root, (n) => {
    if (isLeaf(n)) ids.push(n.panelId);
  });
  return ids;
}

export function findLeaf(node: WorkspaceNode, panelId: PanelId): LeafNode | null {
  let found: LeafNode | null = null;
  walk(node, (n) => {
    if (found) return;
    if (isLeaf(n) && n.panelId === panelId) found = n;
  });
  return found;
}

/** Panel that currently contains the given tab (tab identity is stable across move/merge). */
export function findPanelIdByTabId(root: WorkspaceNode, tabId: TabId): PanelId | null {
  let found: PanelId | null = null;
  walk(root, (n) => {
    if (found) return;
    if (isLeaf(n) && n.tabs.some((t) => t.id === tabId)) found = n.panelId;
  });
  return found;
}

function mapTree(node: WorkspaceNode, fn: (node: WorkspaceNode) => WorkspaceNode): WorkspaceNode {
  const mapped = fn(node);
  // Important: if `fn` replaces the current node (returns a different object),
  // do NOT traverse into its children. This prevents infinite recursion for
  // transforms like "replace leaf with split that contains the original leaf".
  if (mapped !== node) return mapped;

  if (!isSplit(mapped)) return mapped;
  return { ...mapped, a: mapTree(mapped.a, fn), b: mapTree(mapped.b, fn) };
}

function removeEmptyLeaves(node: WorkspaceNode): WorkspaceNode | null {
  if (isLeaf(node)) {
    if (node.tabs.length === 0) return null;
    return node;
  }

  const a = removeEmptyLeaves(node.a);
  const b = removeEmptyLeaves(node.b);
  if (!a && !b) return null;
  if (!a) return b;
  if (!b) return a;
  return { ...node, a, b };
}

function getNodeAtPath(root: WorkspaceNode, path: SplitPath): SplitNode | null {
  let cur: WorkspaceNode = root;
  for (const step of path) {
    if (!isSplit(cur)) return null;
    cur = step === 'a' ? cur.a : cur.b;
  }
  return isSplit(cur) ? cur : null;
}

function setSplitRatio(root: WorkspaceNode, path: SplitPath, ratio: number): WorkspaceNode {
  if (path.length === 0) {
    if (!isSplit(root)) return root;
    return { ...root, ratio };
  }
  if (!isSplit(root)) return root;
  const [head, ...rest] = path;
  if (head === 'a') return { ...root, a: setSplitRatio(root.a, rest, ratio) };
  return { ...root, b: setSplitRatio(root.b, rest, ratio) };
}

function genTab(state: WorkspaceState, type: PanelTab['type']): { tab: PanelTab; nextTabNum: number } {
  // Keep reducer free of UI/component imports (e.g. R3F) so it can be tested in Node.
  const TITLE_BY_TYPE: Record<PanelTab['type'], string> = {
    viewport: 'Viewport',
  };
  const baseTitle = TITLE_BY_TYPE[type] ?? String(type);
  const num = state.nextTabNum;
  const title = num === 1 ? baseTitle : `${baseTitle} ${num}`;
  return { tab: { id: `t${num}`, type, title }, nextTabNum: num + 1 };
}

function genPanelId(state: WorkspaceState): { panelId: PanelId; nextPanelNum: number } {
  const num = state.nextPanelNum;
  return { panelId: `p${num}`, nextPanelNum: num + 1 };
}

function removeTabFromLeaf(leaf: LeafNode, tabId: TabId): { leaf: LeafNode; removed: PanelTab | null } {
  const idx = leaf.tabs.findIndex((t) => t.id === tabId);
  if (idx < 0) return { leaf, removed: null };
  const removed = leaf.tabs[idx];
  const tabs = leaf.tabs.slice(0, idx).concat(leaf.tabs.slice(idx + 1));
  const activeTabId = leaf.activeTabId === tabId ? (tabs[0]?.id ?? leaf.activeTabId) : leaf.activeTabId;
  return { leaf: { ...leaf, tabs, activeTabId }, removed };
}

function addTabToLeaf(leaf: LeafNode, tab: PanelTab): LeafNode {
  return { ...leaf, tabs: [...leaf.tabs, tab], activeTabId: tab.id };
}

function replaceLeaf(root: WorkspaceNode, panelId: PanelId, newLeaf: LeafNode): WorkspaceNode {
  return mapTree(root, (n) => {
    if (isLeaf(n) && n.panelId === panelId) return newLeaf;
    return n;
  });
}

function updateLeaf(root: WorkspaceNode, panelId: PanelId, updater: (leaf: LeafNode) => LeafNode): WorkspaceNode {
  return mapTree(root, (n) => {
    if (isLeaf(n) && n.panelId === panelId) return updater(n);
    return n;
  });
}

function splitLeafWithNewLeaf(root: WorkspaceNode, targetPanelId: PanelId, side: TileSide, newLeaf: LeafNode): WorkspaceNode {
  return mapTree(root, (n) => {
    if (!isLeaf(n) || n.panelId !== targetPanelId) return n;

    const direction: SplitNode['direction'] = side === 'left' || side === 'right' ? 'row' : 'col';
    const splitId = `s-${targetPanelId}-${newLeaf.panelId}`;
    const aFirst = side === 'left' || side === 'top';
    const a = aFirst ? newLeaf : n;
    const b = aFirst ? n : newLeaf;
    return { kind: 'split', id: splitId, direction, ratio: 0.5, a, b } satisfies SplitNode;
  });
}

export function createInitialWorkspaceState(): WorkspaceState {
  const initial: WorkspaceState = {
    root: {
      kind: 'leaf',
      panelId: 'p1',
      tabs: [{ id: 't1', type: 'viewport', title: 'Viewport' }],
      activeTabId: 't1',
    },
    nextTabNum: 2,
    nextPanelNum: 2,
  };
  return initial;
}

export function workspaceReducer(state: WorkspaceState, action: WorkspaceAction): WorkspaceState {
  switch (action.type) {
    case 'ADD_TAB': {
      const { tab, nextTabNum } = genTab(state, action.panelType);
      const root = updateLeaf(state.root, action.panelId, (leaf) => addTabToLeaf(leaf, tab));
      return { ...state, root, nextTabNum };
    }
    case 'ACTIVATE_TAB': {
      const root = updateLeaf(state.root, action.panelId, (leaf) => ({ ...leaf, activeTabId: action.tabId }));
      return { ...state, root };
    }
    case 'CLOSE_TAB': {
      const root = updateLeaf(state.root, action.panelId, (leaf) => removeTabFromLeaf(leaf, action.tabId).leaf);
      const pruned = removeEmptyLeaves(root) ?? state.root;
      return { ...state, root: pruned };
    }
    case 'MOVE_TAB': {
      const from = findLeaf(state.root, action.fromPanelId);
      const to = findLeaf(state.root, action.toPanelId);
      if (!from || !to) return state;

      const { leaf: fromUpdated, removed } = removeTabFromLeaf(from, action.tabId);
      if (!removed) return state;
      const toUpdated = addTabToLeaf(to, removed);

      let root = replaceLeaf(state.root, action.fromPanelId, fromUpdated);
      root = replaceLeaf(root, action.toPanelId, toUpdated);
      root = removeEmptyLeaves(root) ?? root;
      return { ...state, root };
    }
    case 'MERGE_PANEL': {
      const from = findLeaf(state.root, action.fromPanelId);
      const to = findLeaf(state.root, action.toPanelId);
      if (!from || !to) return state;
      if (from.panelId === to.panelId) return state;

      const toUpdated: LeafNode = {
        ...to,
        tabs: [...to.tabs, ...from.tabs],
        activeTabId: from.activeTabId,
      };
      let root = replaceLeaf(state.root, action.toPanelId, toUpdated);
      // empty out source leaf -> pruning will remove it
      root = replaceLeaf(root, action.fromPanelId, { ...from, tabs: [], activeTabId: from.activeTabId });
      root = removeEmptyLeaves(root) ?? root;
      return { ...state, root };
    }
    case 'TILE_DROP': {
      // Clone to simplify multi-step updates.
      let next: WorkspaceState = clone(state);
      const target = findLeaf(next.root, action.targetPanelId);
      if (!target) return state;

      if (action.payload.kind === 'tab') {
        const { tabId, fromPanelId } = action.payload;
        const from = findLeaf(next.root, fromPanelId);
        if (!from) return state;

        const { leaf: fromUpdated, removed } = removeTabFromLeaf(from, tabId);
        if (!removed) return state;

        // Create a new leaf containing the dropped tab
        const { panelId, nextPanelNum } = genPanelId(next);
        const newLeaf: LeafNode = { kind: 'leaf', panelId, tabs: [removed], activeTabId: removed.id };
        next.nextPanelNum = nextPanelNum;

        next.root = replaceLeaf(next.root, fromPanelId, fromUpdated);
        next.root = removeEmptyLeaves(next.root) ?? next.root;
        next.root = splitLeafWithNewLeaf(next.root, action.targetPanelId, action.side, newLeaf);
        return next;
      }

      // payload.kind === 'panel' => tile whole leaf (all its tabs)
      const from = findLeaf(next.root, action.payload.panelId);
      if (!from) return state;
      if (from.panelId === target.panelId) return state;

      // Split by inserting the existing leaf as a new sibling, and removing it from its old spot.
      const newLeaf = from;
      next.root = replaceLeaf(next.root, from.panelId, { ...from, tabs: [], activeTabId: from.activeTabId });
      next.root = removeEmptyLeaves(next.root) ?? next.root;
      next.root = splitLeafWithNewLeaf(next.root, action.targetPanelId, action.side, newLeaf);
      next.root = removeEmptyLeaves(next.root) ?? next.root;
      return next;
    }
    case 'RESIZE_SPLIT': {
      const split = getNodeAtPath(state.root, action.path);
      if (!split) return state;
      const ratio = clamp(action.ratio, 0.15, 0.85);
      const root = setSplitRatio(state.root, action.path, ratio);
      return { ...state, root };
    }
    default:
      return state;
  }
}



