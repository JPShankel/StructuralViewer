import React, { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import type { DragPayload, LeafNode, PanelId, SplitNode, SplitPath, WorkspaceNode } from './workspace-types';
import { createInitialWorkspaceState, findLeaf, findPanelIdByTabId, getAllPanelIds, workspaceReducer, type TileSide } from './workspace-reducer';
import { getPanelDefinition } from './panel-registry';
import { useActivePanel } from '@/contexts/ActivePanelContext';
import { sidebarTheme } from '@/components/Sidebars/Shared/sidebar-theme';

const DRAG_MIME = 'application/x-hedral-panel-dnd';

function countTabs(node: WorkspaceNode): number {
  return node.kind === 'leaf' ? node.tabs.length : countTabs(node.a) + countTabs(node.b);
}

function parsePayload(dt: DataTransfer): DragPayload | null {
  // Note: Some browsers do not expose custom mime data during `dragover`,
  // but will provide it during `drop`. We also mirror into `text/plain`
  // for better compatibility.
  const raw = dt.getData(DRAG_MIME) || dt.getData('text/plain');
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as DragPayload;
    if (parsed && (parsed.kind === 'tab' || parsed.kind === 'panel')) return parsed;
    return null;
  } catch {
    return null;
  }
}

function LeafPanel({
  leaf,
  canCloseTabs,
  isActive,
  onSelectPanel,
  onSelectTab,
  onAddTab,
  onActivateTab,
  onCloseTab,
  onHeaderDrop,
  onTileDrop,
  onBeginPanelDrag,
  onBeginAnyDrag,
  onEndAnyDrag,
  isAnyDragActive,
}: {
  leaf: LeafNode;
  canCloseTabs: boolean;
  isActive: boolean;
  onSelectPanel: (panelId: PanelId) => void;
  onSelectTab: (tabId: string) => void;
  onAddTab: (panelId: PanelId) => void;
  onActivateTab: (panelId: PanelId, tabId: string) => void;
  onCloseTab: (panelId: PanelId, tabId: string) => void;
  onHeaderDrop: (targetPanelId: PanelId, payload: DragPayload) => void;
  onTileDrop: (targetPanelId: PanelId, side: TileSide, payload: DragPayload) => void;
  onBeginPanelDrag: (e: React.DragEvent, panelId: PanelId) => void;
  onBeginAnyDrag: () => void;
  onEndAnyDrag: () => void;
  isAnyDragActive: boolean;
}) {
  const [dragOverSide, setDragOverSide] = useState<TileSide | null>(null);

  const styles = useMemo(() => {
    const border = `1px solid ${sidebarTheme.borderSubtle}`;
    const muted = sidebarTheme.mutedForeground;
    const activeOutline = '2px solid oklch(0.702 0.183 293.541)';
    return {
      root: {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        minHeight: 0,
        border,
        borderRadius: 10,
        overflow: 'hidden',
        background: 'oklch(0.2223 0.0060 271.1393 / 0.15)',
        outline: isActive ? activeOutline : 'none',
        outlineOffset: -1,
        boxShadow: isActive ? '0 0 0 1px oklch(0.702 0.183 293.541 / 0.4)' : undefined,
        cursor: 'pointer',
      } as React.CSSProperties,
      header: {
        height: 36,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '0 8px',
        borderBottom: border,
        background: 'oklch(0.2223 0.0060 271.1393 / 0.6)',
        userSelect: 'none',
      } as React.CSSProperties,
      dragHandle: {
        width: 20,
        height: 20,
        borderRadius: 6,
        border,
        background: sidebarTheme.accentSoft,
        color: muted,
        display: 'grid',
        placeItems: 'center',
        cursor: 'grab',
        flex: '0 0 auto',
      } as React.CSSProperties,
      tabs: { display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: '1 1 auto' } as React.CSSProperties,
      tab: (active: boolean) =>
        ({
          height: 24,
          maxWidth: 220,
          padding: '0 8px',
          borderRadius: 8,
          border,
          background: active ? 'rgba(255,255,255,0.12)' : 'transparent',
          color: active ? '#e7eaf3' : muted,
          fontSize: 12,
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }) as React.CSSProperties,
      close: {
        width: 16,
        height: 16,
        borderRadius: 6,
        border,
        background: 'rgba(255,255,255,0.06)',
        color: muted,
        display: 'grid',
        placeItems: 'center',
        cursor: 'pointer',
        lineHeight: 1,
        fontSize: 11,
      } as React.CSSProperties,
      plus: {
        height: 24,
        width: 28,
        borderRadius: 8,
        border,
        background: 'rgba(255,255,255,0.06)',
        color: muted,
        cursor: 'pointer',
        flex: '0 0 auto',
      } as React.CSSProperties,
      body: { position: 'relative', flex: '1 1 auto', minHeight: 0 } as React.CSSProperties,
      content: { position: 'relative', height: '100%', width: '100%' } as React.CSSProperties,
      dropZone: (side: TileSide) =>
        ({
          position: 'absolute',
          ...(side === 'left' ? { left: 0, top: 0, bottom: 0, width: '18%' } : {}),
          ...(side === 'right' ? { right: 0, top: 0, bottom: 0, width: '18%' } : {}),
          ...(side === 'top' ? { left: 0, right: 0, top: 0, height: '18%' } : {}),
          ...(side === 'bottom' ? { left: 0, right: 0, bottom: 0, height: '18%' } : {}),
          outline: dragOverSide === side ? '2px solid rgba(110,168,255,0.75)' : '2px solid transparent',
          background: dragOverSide === side ? sidebarTheme.accentSoft : 'transparent',
          pointerEvents: isAnyDragActive ? 'auto' : 'none',
          zIndex: isAnyDragActive ? 1 : -1,
        }) as React.CSSProperties,
      hint: {
        position: 'absolute',
        right: 8,
        top: 8,
        padding: '4px 8px',
        borderRadius: 10,
        border,
        background: 'oklch(0.2223 0.0060 271.1393 / 0.65)',
        color: muted,
        fontSize: 11,
        pointerEvents: 'none',
      } as React.CSSProperties,
    };
  }, [dragOverSide, isAnyDragActive, isActive]);

  const onTabDragStart = useCallback(
    (e: React.DragEvent, tabId: string) => {
      onBeginAnyDrag();
      const payload: DragPayload = { kind: 'tab', tabId, fromPanelId: leaf.panelId };
      const text = JSON.stringify(payload);
      e.dataTransfer.setData(DRAG_MIME, text);
      e.dataTransfer.setData('text/plain', text);
      e.dataTransfer.effectAllowed = 'move';
    },
    [leaf.panelId, onBeginAnyDrag]
  );

  const onHeaderDragOver = useCallback((e: React.DragEvent) => {
    // Always allow drop; payload parsing happens on `drop` for compatibility.
    e.preventDefault();
  }, []);

  const onHeaderDropLocal = useCallback(
    (e: React.DragEvent) => {
      const payload = parsePayload(e.dataTransfer);
      if (!payload) return;
      e.preventDefault();
      onEndAnyDrag();
      onHeaderDrop(leaf.panelId, payload);
    },
    [leaf.panelId, onEndAnyDrag, onHeaderDrop]
  );

  const makeZoneHandlers = useCallback(
    (side: TileSide) => {
      return {
        onDragOver: (e: React.DragEvent) => {
          // Always allow drop; payload parsing happens on `drop` for compatibility.
          e.preventDefault();
          if (parsePayload(e.dataTransfer)) setDragOverSide(side);
        },
        onDragLeave: () => setDragOverSide((cur) => (cur === side ? null : cur)),
        onDrop: (e: React.DragEvent) => {
          const payload = parsePayload(e.dataTransfer);
          if (!payload) return;
          e.preventDefault();
          setDragOverSide(null);
          onEndAnyDrag();
          onTileDrop(leaf.panelId, side, payload);
        },
      };
    },
    [leaf.panelId, onEndAnyDrag, onTileDrop]
  );

  const handlePanelClick = useCallback(
    (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest('button, [draggable]')) return;
      onSelectPanel(leaf.panelId);
      onSelectTab(leaf.activeTabId);
    },
    [leaf.panelId, leaf.activeTabId, onSelectPanel, onSelectTab]
  );

  return (
    <div
      style={styles.root}
      onClick={handlePanelClick}
      role="button"
      tabIndex={0}
      aria-pressed={isActive}
      aria-label={isActive ? 'Active view panel' : 'View panel'}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectPanel(leaf.panelId);
          onSelectTab(leaf.activeTabId);
        }
      }}
    >
      <div style={styles.header} onDragOver={onHeaderDragOver} onDrop={onHeaderDropLocal}>
        <div
          draggable
          style={styles.dragHandle}
          onDragStart={(e) => {
            onBeginAnyDrag();
            onBeginPanelDrag(e, leaf.panelId);
          }}
          onDragEnd={onEndAnyDrag}
          title="Drag panel"
        >
          ::
        </div>
        <div style={styles.tabs}>
          {leaf.tabs.map((t) => (
            <div
              key={t.id}
              draggable
              style={styles.tab(t.id === leaf.activeTabId)}
              onClick={() => {
                onActivateTab(leaf.panelId, t.id);
                onSelectPanel(leaf.panelId);
                onSelectTab(t.id);
              }}
              onDragStart={(e) => onTabDragStart(e, t.id)}
              onDragEnd={onEndAnyDrag}
              title="Drag tab to move/tile"
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.title}</span>
              {canCloseTabs && (
                <span
                  style={styles.close}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(leaf.panelId, t.id);
                  }}
                  title="Close tab"
                >
                  ×
                </span>
              )}
            </div>
          ))}
        </div>
        <button style={styles.plus} onClick={() => onAddTab(leaf.panelId)} title="Add tab">
          +
        </button>
      </div>

      <div style={styles.body}>
        <div style={styles.content}>
          {leaf.tabs.map((tab) => {
            const panelDef = getPanelDefinition(tab.type);
            const isActive = tab.id === leaf.activeTabId;
            return (
              <div
                key={tab.id}
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: isActive ? 'block' : 'none',
                  width: '100%',
                  height: '100%',
                }}
              >
                {panelDef ? panelDef.render(tab, leaf.panelId) : null}
              </div>
            );
          })}
        </div>

        {/* Edge drop zones for tiling */}
        {(['left', 'right', 'top', 'bottom'] as TileSide[]).map((side) => (
          <div key={side} style={styles.dropZone(side)} {...makeZoneHandlers(side)} />
        ))}

        <div style={styles.hint}>Drop tab on edges to tile • Drop on header to merge</div>
      </div>
    </div>
  );
}

function SplitView({
  node,
  path,
  onResize,
  renderNode,
}: {
  node: SplitNode;
  path: SplitPath;
  onResize: (path: SplitPath, ratio: number) => void;
  renderNode: (node: WorkspaceNode, path: SplitPath) => React.ReactNode;
}) {
  const styles = useMemo(() => {
    const bar = 'rgba(255,255,255,0.06)';
    return {
      root: {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: node.direction === 'row' ? 'row' : 'column',
        minWidth: 0,
        minHeight: 0,
        gap: 8,
      } as React.CSSProperties,
      a: {
        flex: `${node.ratio} 1 0%`,
        minWidth: 0,
        minHeight: 0,
        display: 'flex',
      } as React.CSSProperties,
      b: {
        flex: `${1 - node.ratio} 1 0%`,
        minWidth: 0,
        minHeight: 0,
        display: 'flex',
      } as React.CSSProperties,
      handle: {
        // flex: '0 0 auto',
        display: 'flex',
        width: node.direction === 'row' ? 6 : 'auto',
        height: node.direction === 'col' ? 6 : 'auto',
        cursor: node.direction === 'row' ? 'col-resize' : 'row-resize',
        background: bar,
        borderRadius: 999,
        touchAction: 'none',
      } as React.CSSProperties,
    };
  }, [node.direction, node.ratio]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      const el = e.currentTarget.parentElement;
      if (!el) return;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

      const rect = el.getBoundingClientRect();
      const start = node.direction === 'row' ? e.clientX - rect.left : e.clientY - rect.top;
      const total = node.direction === 'row' ? rect.width : rect.height;
      const startRatio = node.ratio;

      const move = (ev: PointerEvent) => {
        const cur = node.direction === 'row' ? ev.clientX - rect.left : ev.clientY - rect.top;
        const delta = (cur - start) / total;
        onResize(path, startRatio + delta);
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
      };

      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    },
    [node.direction, node.ratio, onResize, path]
  );

  return (
    <div style={styles.root}>
      <div style={styles.a}>{renderNode(node.a, [...path, 'a'])}</div>
      <div style={styles.handle} onPointerDown={onPointerDown} />
      <div style={styles.b}>{renderNode(node.b, [...path, 'b'])}</div>
    </div>
  );
}

export function PanelWorkspace() {
  const { activePanelId, activeTabId, setActivePanelId, setActiveTabId } = useActivePanel();
  const [state, dispatch] = useReducer(workspaceReducer, undefined, createInitialWorkspaceState);
  const totalTabs = useMemo(() => countTabs(state.root), [state.root]);
  const [isAnyDragActive, setIsAnyDragActive] = useState(false);

  const panelIds = useMemo(() => getAllPanelIds(state.root), [state.root]);

  // Derive active panel from active tab (tab identity is stable across drag/merge).
  useEffect(() => {
    if (panelIds.length === 0) {
      setActivePanelId(null);
      setActiveTabId(null);
      return;
    }
    if (!activeTabId) {
      const firstPanelId = panelIds[0];
      const leaf = findLeaf(state.root, firstPanelId);
      setActivePanelId(firstPanelId);
      setActiveTabId(leaf?.activeTabId ?? null);
      return;
    }
    const panelId = findPanelIdByTabId(state.root, activeTabId);
    if (panelId === null) {
      const firstPanelId = panelIds[0];
      const leaf = findLeaf(state.root, firstPanelId);
      setActivePanelId(firstPanelId);
      setActiveTabId(leaf?.activeTabId ?? null);
      return;
    }
    setActivePanelId(panelId);
  }, [panelIds, activeTabId, setActivePanelId, setActiveTabId, state.root]);

  const styles = useMemo(() => {
    return {
      root: { width: '100%', height: '100%', padding: 8, boxSizing: 'border-box', minWidth: 0, minHeight: 0 } as React.CSSProperties,
      fill: { width: '100%', height: '100%', minWidth: 0, minHeight: 0 } as React.CSSProperties,
    };
  }, []);

  const onAddTab = useCallback((panelId: PanelId) => {
    dispatch({ type: 'ADD_TAB', panelId, panelType: 'viewport' });
  }, []);

  const onActivateTab = useCallback((panelId: PanelId, tabId: string) => {
    dispatch({ type: 'ACTIVATE_TAB', panelId, tabId });
  }, []);

  const onCloseTab = useCallback((panelId: PanelId, tabId: string) => {
    if (totalTabs <= 1) return; // don't allow closing the last remaining tab
    // Each viewport tab owns its camera instance; drop it when the tab is closed.
    dispatch({ type: 'CLOSE_TAB', panelId, tabId });
  }, [totalTabs]);

  const onHeaderDrop = useCallback((targetPanelId: PanelId, payload: DragPayload) => {
    if (payload.kind === 'tab') {
      dispatch({ type: 'MOVE_TAB', tabId: payload.tabId, fromPanelId: payload.fromPanelId, toPanelId: targetPanelId });
    } else {
      dispatch({ type: 'MERGE_PANEL', fromPanelId: payload.panelId, toPanelId: targetPanelId });
    }
  }, []);

  const onTileDrop = useCallback((targetPanelId: PanelId, side: TileSide, payload: DragPayload) => {
    dispatch({ type: 'TILE_DROP', targetPanelId, side, payload });
  }, []);

  const onResize = useCallback((path: SplitPath, ratio: number) => {
    dispatch({ type: 'RESIZE_SPLIT', path, ratio });
  }, []);

  const onBeginPanelDrag = useCallback((e: React.DragEvent, panelId: PanelId) => {
    setIsAnyDragActive(true);
    const payload: DragPayload = { kind: 'panel', panelId };
    const text = JSON.stringify(payload);
    e.dataTransfer.setData(DRAG_MIME, text);
    e.dataTransfer.setData('text/plain', text);
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const onBeginAnyDrag = useCallback(() => setIsAnyDragActive(true), []);
  const onEndAnyDrag = useCallback(() => setIsAnyDragActive(false), []);

  const onSelectPanel = useCallback(
    (panelId: PanelId) => {
      const leaf = findLeaf(state.root, panelId);
      if (leaf) setActiveTabId(leaf.activeTabId);
    },
    [state.root, setActiveTabId]
  );

  const renderNode = useCallback(
    (node: WorkspaceNode, path: SplitPath): React.ReactNode => {
      if (node.kind === 'leaf') {
        return (
          <LeafPanel
            leaf={node}
            canCloseTabs={totalTabs > 1}
            isActive={activePanelId === node.panelId}
            onSelectPanel={onSelectPanel}
            onSelectTab={setActiveTabId}
            onAddTab={onAddTab}
            onActivateTab={onActivateTab}
            onCloseTab={onCloseTab}
            onHeaderDrop={onHeaderDrop}
            onTileDrop={onTileDrop}
            onBeginPanelDrag={onBeginPanelDrag}
            onBeginAnyDrag={onBeginAnyDrag}
            onEndAnyDrag={onEndAnyDrag}
            isAnyDragActive={isAnyDragActive}
          />
        );
      }
      return <SplitView node={node} path={path} onResize={onResize} renderNode={renderNode} />;
    },
    [activePanelId, isAnyDragActive, onActivateTab, onAddTab, onBeginAnyDrag, onBeginPanelDrag, onCloseTab, onEndAnyDrag, onHeaderDrop, onResize, onSelectPanel, onTileDrop, setActiveTabId, totalTabs]
  );

  return (
    <div style={styles.root}>
      <div style={styles.fill}>{renderNode(state.root, [])}</div>
    </div>
  );
}



