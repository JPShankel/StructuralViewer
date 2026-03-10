import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import classNames from 'classnames';
import type { DragPayload, LeafNode, PanelId, SplitNode, SplitPath, WorkspaceNode } from './workspace-types';
import { createInitialWorkspaceState, getViewportTabIds, workspaceReducer, type TileSide } from './workspace-reducer';
import { getPanelDefinition } from './panel-registry';
import { getVisibilityBootstrapData } from '@/components/Sidebars/LeftSidebar/layers-index';
import { useEcsStore } from '@/contexts/ECSContext';
import { useViewOptionsStore } from '@/contexts/ViewOptionsContext';
import { useLayersVisibilityStore } from '@/stores/layers-visibility-store';
import { useViewportRuntimeStore } from '@/stores/viewport-runtime-store';

import styles from './panel-workspace.module.css';

const DRAG_MIME = 'application/x-hedral-panel-dnd';

const SIDES: TileSide[] = ['left', 'right', 'top', 'bottom'];

const sideStyles: Record<TileSide, string> = {
  left: styles.dropZoneLeft,
  right: styles.dropZoneRight,
  top: styles.dropZoneTop,
  bottom: styles.dropZoneBottom,
};

// ---- HTML5 DnD robustness (extension-friendly) --------------------------------
// Some extensions interfere with native DnD by:
// - clearing `dataTransfer.getData(...)`, and/or
// - preventing `drop` from firing.
//
// We keep a minimal in-memory payload + "last hovered drop zone" so we can complete
// tiling on `dragend` when `drop` is blocked.
let inMemoryDragPayload: DragPayload | null = null;
let isInternalDragActive = false;
let didAnyDrop = false;
let lastHover: { targetPanelId: PanelId; side: TileSide; atMs: number } | null = null;
const HOVER_LATCH_MS = 250;

function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();
}

function startInternalDrag(payload: DragPayload) {
  isInternalDragActive = true;
  inMemoryDragPayload = payload;
  didAnyDrop = false;
  lastHover = null;
}

function markDidDrop() {
  didAnyDrop = true;
  lastHover = null;
}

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

function resolvePayload(dt: DataTransfer): DragPayload | null {
  return parsePayload(dt) ?? (isInternalDragActive ? inMemoryDragPayload : null);
}

function LeafPanel({
  leaf,
  canCloseTabs,
  activeViewportTabId,
  onAddTab,
  onActivateTab,
  onSetActiveViewport,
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
  activeViewportTabId: string;
  onAddTab: (panelId: PanelId) => void;
  onActivateTab: (panelId: PanelId, tabId: string) => void;
  onSetActiveViewport: (tabId: string) => void;
  onCloseTab: (panelId: PanelId, tabId: string) => void;
  onHeaderDrop: (targetPanelId: PanelId, payload: DragPayload) => void;
  onTileDrop: (targetPanelId: PanelId, side: TileSide, payload: DragPayload) => void;
  onBeginPanelDrag: (e: React.DragEvent, panelId: PanelId) => void;
  onBeginAnyDrag: () => void;
  onEndAnyDrag: () => void;
  isAnyDragActive: boolean;
}) {
  const activeTab = leaf.tabs.find((t) => t.id === leaf.activeTabId) ?? leaf.tabs[0];
  const def = activeTab ? getPanelDefinition(activeTab.type) : null;
  const isViewportTab = activeTab?.type === 'viewport';
  const isActiveViewport = isViewportTab && activeTab.id === activeViewportTabId;

  const [dragOverSide, setDragOverSide] = useState<TileSide | null>(null);

  const leafRootClass = classNames(
    styles.leafRoot,
    isActiveViewport && styles.leafRootActiveViewport,
    isViewportTab && styles.leafRootViewportTab,
  );

  const onTabDragStart = useCallback(
    (e: React.DragEvent, tabId: string) => {
      onBeginAnyDrag();
      const payload: DragPayload = { kind: 'tab', tabId, fromPanelId: leaf.panelId };
      const text = JSON.stringify(payload);
      e.dataTransfer.setData(DRAG_MIME, text);
      e.dataTransfer.setData('text/plain', text);
      e.dataTransfer.effectAllowed = 'move';
      startInternalDrag(payload);
    },
    [leaf.panelId, onBeginAnyDrag]
  );

  const onHeaderDragOver = useCallback((e: React.DragEvent) => {
    // Always allow drop; payload parsing happens on `drop` for compatibility.
    e.preventDefault();
  }, []);

  const onHeaderDropLocal = useCallback(
    (e: React.DragEvent) => {
      const payload = resolvePayload(e.dataTransfer);
      if (!payload) return;
      e.preventDefault();
      markDidDrop();
      onHeaderDrop(leaf.panelId, payload);
      onEndAnyDrag();
    },
    [leaf.panelId, onEndAnyDrag, onHeaderDrop]
  );

  const makeZoneHandlers = useCallback(
    (side: TileSide) => {
      return {
        onDragOver: (e: React.DragEvent) => {
          // Always allow drop; payload parsing happens on `drop` for compatibility.
          e.preventDefault();
          if (resolvePayload(e.dataTransfer)) {
            setDragOverSide(side);
            lastHover = { targetPanelId: leaf.panelId, side, atMs: nowMs() };
          }
        },
        onDragLeave: () => setDragOverSide((cur) => (cur === side ? null : cur)),
        onDrop: (e: React.DragEvent) => {
          const payload = resolvePayload(e.dataTransfer);
          if (!payload) return;
          e.preventDefault();
          setDragOverSide(null);
          markDidDrop();
          onTileDrop(leaf.panelId, side, payload);
          onEndAnyDrag();
        },
      };
    },
    [leaf.panelId, onEndAnyDrag, onTileDrop]
  );

  return (
    <div className={leafRootClass}>
      <div
        className={styles.header}
        onDragOver={onHeaderDragOver}
        onDrop={onHeaderDropLocal}
        onClick={
          isViewportTab && activeTab ? () => onSetActiveViewport(activeTab.id) : undefined
        }
      >
        <div
          draggable
          className={styles.dragHandle}
          onDragStart={(e) => {
            onBeginAnyDrag();
            onBeginPanelDrag(e, leaf.panelId);
          }}
          onDragEnd={onEndAnyDrag}
          title="Drag panel"
        >
          ::
        </div>
        <div className={styles.tabs}>
          {leaf.tabs.map((t) => (
            <div
              key={t.id}
              draggable
              className={`${styles.tab} ${t.id === leaf.activeTabId ? styles.tabActive : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                onActivateTab(leaf.panelId, t.id);
              }}
              onDragStart={(e) => onTabDragStart(e, t.id)}
              onDragEnd={onEndAnyDrag}
              title="Drag tab to move/tile"
            >
              <span className={styles.tabLabel}>{t.title}</span>
              {canCloseTabs && (
                <span
                  className={styles.close}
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
        <button
          type="button"
          className={styles.plus}
          onClick={(e) => {
            e.stopPropagation();
            onAddTab(leaf.panelId);
          }}
          title="Add tab"
        >
          +
        </button>
      </div>

      <div
        className={styles.body}
        onClickCapture={(e) => {
          if (!isViewportTab || !activeTab) return;
          if (
            e.target instanceof HTMLElement &&
            e.target.closest('input, button, select, textarea, [role="checkbox"]')
          ) return;
          onSetActiveViewport(activeTab.id);
        }}
      >
        <div className={styles.content}>{activeTab && def ? def.render(activeTab) : null}</div>

        {/* Edge drop zones for tiling */}
        {SIDES.map((side) => (
          <div
            key={side}
            className={classNames(
              styles.dropZone,
              sideStyles[side],
              isAnyDragActive && styles.dropZoneVisible,
              dragOverSide === side && styles.dropZoneHover,
            )}
            {...makeZoneHandlers(side)}
          />
        ))}

        <div className={styles.hint}>Drop tab on edges to tile • Drop on header to merge</div>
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
  const splitRootClass = `${styles.splitRoot} ${node.direction === 'row' ? styles.splitRootRow : styles.splitRootCol}`;
  const handleClass = `${styles.splitHandle} ${node.direction === 'row' ? styles.splitHandleRow : styles.splitHandleCol}`;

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
    <div className={splitRootClass}>
      <div className={styles.splitA} style={{ flex: `${node.ratio} 1 0%` }}>
        {renderNode(node.a, [...path, 'a'])}
      </div>
      <div className={handleClass} onPointerDown={onPointerDown} />
      <div className={styles.splitB} style={{ flex: `${1 - node.ratio} 1 0%` }}>
        {renderNode(node.b, [...path, 'b'])}
      </div>
    </div>
  );
}

export function PanelWorkspace() {
  const [state, dispatch] = useReducer(workspaceReducer, undefined, createInitialWorkspaceState);
  const totalTabs = useMemo(() => countTabs(state.root), [state.root]);
  const [isAnyDragActive, setIsAnyDragActive] = useState(false);
  const status = useEcsStore((s) => s.status);
  const entitiesByApplicationId = useEcsStore((s) => s.entitiesByApplicationId);
  const syncEntities = useLayersVisibilityStore((s) => s.syncEntities);
  const clearViewportVisibility = useLayersVisibilityStore((s) => s.clearViewportVisibility);
  const clearViewportRuntime = useViewportRuntimeStore((s) => s.clearViewportRuntime);
  const setActiveViewportTabId = useViewOptionsStore((s) => s.setActiveViewportTabId);

  const bootstrapData = useMemo(() => {
    if (status !== 'ready' || Object.keys(entitiesByApplicationId).length === 0) return null;
    const data = getVisibilityBootstrapData(entitiesByApplicationId);
    return data.allEntityIds.length === 0 ? null : data;
  }, [status, entitiesByApplicationId]);

  const viewportIds = useMemo(() => getViewportTabIds(state.root), [state.root]);

  const initializedViewportIdsRef = useRef<Set<string>>(new Set());
  const currentViewportIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setActiveViewportTabId(state.activeViewportTabId);
  }, [state.activeViewportTabId, setActiveViewportTabId]);

  useEffect(() => {
    currentViewportIdsRef.current = new Set(viewportIds);
    if (!bootstrapData) return;
    for (const viewportId of viewportIds) {
      if (!initializedViewportIdsRef.current.has(viewportId)) {
        syncEntities(viewportId, bootstrapData.allEntityIds, bootstrapData.defaultHiddenEntityIds);
        initializedViewportIdsRef.current.add(viewportId);
      }
    }
    for (const id of initializedViewportIdsRef.current) {
      if (!viewportIds.includes(id)) initializedViewportIdsRef.current.delete(id);
    }
  }, [viewportIds, bootstrapData, syncEntities]);

  useEffect(() => {
    if (!bootstrapData) return;
    for (const viewportId of currentViewportIdsRef.current) {
      syncEntities(viewportId, bootstrapData.allEntityIds, bootstrapData.defaultHiddenEntityIds);
    }
  }, [bootstrapData, syncEntities]);

  const onAddTab = useCallback((panelId: PanelId) => {
    dispatch({ type: 'ADD_TAB', panelId, panelType: 'viewport' });
  }, []);

  const onActivateTab = useCallback((panelId: PanelId, tabId: string) => {
    dispatch({ type: 'ACTIVATE_TAB', panelId, tabId });
  }, []);

  const onSetActiveViewport = useCallback((tabId: string) => {
    dispatch({ type: 'SET_ACTIVE_VIEWPORT_TAB', tabId });
  }, []);

  const onCloseTab = useCallback((panelId: PanelId, tabId: string) => {
    if (totalTabs <= 1) return; // don't allow closing the last remaining tab
    // Each viewport tab owns its camera instance; drop it when the tab is closed.
    clearViewportVisibility(tabId);
    clearViewportRuntime(tabId);
    dispatch({ type: 'CLOSE_TAB', panelId, tabId });
  }, [clearViewportVisibility, clearViewportRuntime, totalTabs]);

  const onHeaderDrop = useCallback((targetPanelId: PanelId, payload: DragPayload) => {
    didAnyDrop = true;
    if (payload.kind === 'tab') {
      dispatch({ type: 'MOVE_TAB', tabId: payload.tabId, fromPanelId: payload.fromPanelId, toPanelId: targetPanelId });
    } else {
      dispatch({ type: 'MERGE_PANEL', fromPanelId: payload.panelId, toPanelId: targetPanelId });
    }
  }, []);

  const onTileDrop = useCallback((targetPanelId: PanelId, side: TileSide, payload: DragPayload) => {
    didAnyDrop = true;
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
    startInternalDrag(payload);
  }, []);

  const onBeginAnyDrag = useCallback(() => setIsAnyDragActive(true), []);
  const onEndAnyDrag = useCallback(() => {
    // If `drop` didn't fire (extension interference), but the user released while hovering a zone,
    // complete the tile operation on drag end.
    if (!didAnyDrop && isInternalDragActive && inMemoryDragPayload && lastHover) {
      const age = nowMs() - lastHover.atMs;
      if (age >= 0 && age <= HOVER_LATCH_MS) {
        dispatch({ type: 'TILE_DROP', targetPanelId: lastHover.targetPanelId, side: lastHover.side, payload: inMemoryDragPayload });
      }
    }

    setIsAnyDragActive(false);
    // Reset internal drag state.
    isInternalDragActive = false;
    inMemoryDragPayload = null;
    didAnyDrop = false;
    lastHover = null;
  }, []);

  const renderNode = useCallback(
    (node: WorkspaceNode, path: SplitPath): React.ReactNode => {
      if (node.kind === 'leaf') {
        return (
          <LeafPanel
            leaf={node}
            canCloseTabs={totalTabs > 1}
            activeViewportTabId={state.activeViewportTabId}
            onAddTab={onAddTab}
            onActivateTab={onActivateTab}
            onSetActiveViewport={onSetActiveViewport}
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
    [isAnyDragActive, onActivateTab, onAddTab, onBeginAnyDrag, onBeginPanelDrag, onCloseTab, onEndAnyDrag, onHeaderDrop, onResize, onSetActiveViewport, onTileDrop, state.activeViewportTabId, totalTabs]
  );

  return (
    <div className={styles.root} id="panel-workspace-root">
      <div className={styles.fill} id="panel-workspace-fill">
        {renderNode(state.root, [])}
      </div>
    </div>
  );
}



