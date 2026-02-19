import { describe, expect, it } from 'vitest';
import { createInitialWorkspaceState, workspaceReducer } from '../src/components/PanelSystem/workspace-reducer';
import type { LeafNode, WorkspaceNode } from '../src/components/PanelSystem/workspace-types';

function collectLeaves(root: WorkspaceNode): LeafNode[] {
  const out: LeafNode[] = [];
  const walk = (n: WorkspaceNode) => {
    if (n.kind === 'leaf') out.push(n);
    else {
      walk(n.a);
      walk(n.b);
    }
  };
  walk(root);
  return out;
}

function findLeaf(root: WorkspaceNode, panelId: string): LeafNode {
  const leaf = collectLeaves(root).find((l) => l.panelId === panelId);
  if (!leaf) throw new Error(`Leaf not found: ${panelId}`);
  return leaf;
}

describe('PanelSystem workspaceReducer - multi panels', () => {
  it('supports tabbing (activate), tiling (split), and deleting (close -> prune empty panel)', () => {
    // Start with a single panel (p1) with one viewport tab (t1).
    let state = createInitialWorkspaceState();
    expect(state.root.kind).toBe('leaf');
    expect(findLeaf(state.root, 'p1').tabs.map((t) => t.id)).toEqual(['t1']);

    // Add two more tabs into the same panel, then activate a specific tab ("tabbing").
    state = workspaceReducer(state, { type: 'ADD_TAB', panelId: 'p1', panelType: 'viewport' }); // t2
    state = workspaceReducer(state, { type: 'ADD_TAB', panelId: 'p1', panelType: 'viewport' }); // t3
    expect(findLeaf(state.root, 'p1').tabs.map((t) => t.id)).toEqual(['t1', 't2', 't3']);
    expect(findLeaf(state.root, 'p1').activeTabId).toBe('t3');

    state = workspaceReducer(state, { type: 'ACTIVATE_TAB', panelId: 'p1', tabId: 't1' });
    expect(findLeaf(state.root, 'p1').activeTabId).toBe('t1');

    // Tile a single tab to the right, creating a second panel.
    state = workspaceReducer(state, {
      type: 'TILE_DROP',
      targetPanelId: 'p1',
      side: 'right',
      payload: { kind: 'tab', tabId: 't2', fromPanelId: 'p1' },
    });

    expect(state.root.kind).toBe('split');
    const leavesAfterTile = collectLeaves(state.root);
    expect(leavesAfterTile.map((l) => l.panelId).sort()).toEqual(['p1', 'p2']);

    // p1 should have t1 + t3, p2 should have the tiled t2.
    expect(findLeaf(state.root, 'p1').tabs.map((t) => t.id).sort()).toEqual(['t1', 't3']);
    expect(findLeaf(state.root, 'p2').tabs.map((t) => t.id)).toEqual(['t2']);
    expect(findLeaf(state.root, 'p2').activeTabId).toBe('t2');

    // Deleting: close the only tab in p2 -> leaf prunes away -> split collapses.
    state = workspaceReducer(state, { type: 'CLOSE_TAB', panelId: 'p2', tabId: 't2' });
    expect(state.root.kind).toBe('leaf');
    expect(findLeaf(state.root, 'p1').tabs.map((t) => t.id).sort()).toEqual(['t1', 't3']);
  });
});

describe('PanelSystem workspaceReducer - active/selected panel tab', () => {
  it('initial state has single leaf with activeTabId and activeViewportTabId', () => {
    const state = createInitialWorkspaceState();
    expect(state.root.kind).toBe('leaf');
    const leaf = state.root;
    if (leaf.kind !== 'leaf') return;
    expect(leaf.activeTabId).toBe('t1');
    expect(state.activeViewportTabId).toBe('t1');
    expect(leaf.tabs).toHaveLength(1);
    expect(leaf.tabs[0].id).toBe('t1');
  });

  it('ADD_TAB makes the new tab the active tab in that leaf and updates activeViewportTabId when viewport', () => {
    let state = createInitialWorkspaceState();
    state = workspaceReducer(state, { type: 'ADD_TAB', panelId: 'p1', panelType: 'viewport' });
    const leaf = findLeaf(state.root, 'p1');
    expect(leaf.tabs.map((t) => t.id)).toEqual(['t1', 't2']);
    expect(leaf.activeTabId).toBe('t2');
    expect(state.activeViewportTabId).toBe('t2');
  });

  it('ACTIVATE_TAB updates leaf activeTabId and activeViewportTabId when activating a viewport tab', () => {
    let state = createInitialWorkspaceState();
    state = workspaceReducer(state, { type: 'ADD_TAB', panelId: 'p1', panelType: 'viewport' });
    state = workspaceReducer(state, { type: 'ADD_TAB', panelId: 'p1', panelType: 'viewport' });
    expect(findLeaf(state.root, 'p1').activeTabId).toBe('t3');
    expect(state.activeViewportTabId).toBe('t3');

    state = workspaceReducer(state, { type: 'ACTIVATE_TAB', panelId: 'p1', tabId: 't1' });
    expect(findLeaf(state.root, 'p1').activeTabId).toBe('t1');
    expect(state.activeViewportTabId).toBe('t1');

    state = workspaceReducer(state, { type: 'ACTIVATE_TAB', panelId: 'p1', tabId: 't2' });
    expect(findLeaf(state.root, 'p1').activeTabId).toBe('t2');
    expect(state.activeViewportTabId).toBe('t2');
  });

  it('SET_ACTIVE_VIEWPORT_TAB updates only activeViewportTabId', () => {
    let state = createInitialWorkspaceState();
    state = workspaceReducer(state, { type: 'ADD_TAB', panelId: 'p1', panelType: 'viewport' });
    state = workspaceReducer(state, { type: 'ADD_TAB', panelId: 'p1', panelType: 'viewport' });
    expect(state.activeViewportTabId).toBe('t3');

    state = workspaceReducer(state, { type: 'SET_ACTIVE_VIEWPORT_TAB', tabId: 't1' });
    expect(state.activeViewportTabId).toBe('t1');
    expect(findLeaf(state.root, 'p1').activeTabId).toBe('t3');

    state = workspaceReducer(state, { type: 'SET_ACTIVE_VIEWPORT_TAB', tabId: 't2' });
    expect(state.activeViewportTabId).toBe('t2');
  });

  it('SET_ACTIVE_VIEWPORT_TAB is no-op when tabId is not a viewport tab in the tree', () => {
    const state = createInitialWorkspaceState();
    const before = state.activeViewportTabId;
    const next = workspaceReducer(state, { type: 'SET_ACTIVE_VIEWPORT_TAB', tabId: 'nonexistent' });
    expect(next.activeViewportTabId).toBe(before);
    expect(next).toBe(state);
  });

  it('CLOSE_TAB updates leaf activeTabId to another tab when closing the active tab', () => {
    let state = createInitialWorkspaceState();
    state = workspaceReducer(state, { type: 'ADD_TAB', panelId: 'p1', panelType: 'viewport' });
    state = workspaceReducer(state, { type: 'ADD_TAB', panelId: 'p1', panelType: 'viewport' });
    state = workspaceReducer(state, { type: 'ACTIVATE_TAB', panelId: 'p1', tabId: 't2' });
    expect(findLeaf(state.root, 'p1').activeTabId).toBe('t2');

    state = workspaceReducer(state, { type: 'CLOSE_TAB', panelId: 'p1', tabId: 't2' });
    const leaf = findLeaf(state.root, 'p1');
    expect(leaf.tabs.map((t) => t.id)).toEqual(['t1', 't3']);
    expect(leaf.activeTabId).toBe('t1');
  });

  it('CLOSE_TAB updates activeViewportTabId when closing the active viewport tab', () => {
    let state = createInitialWorkspaceState();
    state = workspaceReducer(state, { type: 'ADD_TAB', panelId: 'p1', panelType: 'viewport' });
    expect(state.activeViewportTabId).toBe('t2');
    state = workspaceReducer(state, { type: 'CLOSE_TAB', panelId: 'p1', tabId: 't2' });
    expect(state.activeViewportTabId).toBe('t1');
  });
});


