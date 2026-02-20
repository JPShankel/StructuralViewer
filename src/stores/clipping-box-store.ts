import { useEffect } from 'react';
import { create } from 'zustand';
import { SetGizmoToolModeCommand, dispatchClippingCommand } from '@/core/clipping/commands';

export type ClippingBoxMode = 'inside' | 'outside';

export type GizmoToolMode = 'translate' | 'rotate' | 'scale';

export type ClippingBoxState = {
  enabled: boolean;
  mode: ClippingBoxMode;
  /** World-space position, Z-up */
  position: [number, number, number];
  /** World-space rotation Euler (XYZ), radians */
  rotation: [number, number, number];
  /** Box size (full extents) in world units */
  size: [number, number, number];
};

const DEFAULT_BOX: ClippingBoxState = {
  enabled: false,
  mode: 'inside',
  position: [0.17, 0.38, 0.28],
  rotation: [0, 0, 0],
  size: [100, 100, 20],
};

/** Creates a fresh ClippingBoxState with cloned arrays to avoid shared references */
function createDefaultBox(): ClippingBoxState {
  return {
    enabled: DEFAULT_BOX.enabled,
    mode: DEFAULT_BOX.mode,
    position: [...DEFAULT_BOX.position],
    rotation: [...DEFAULT_BOX.rotation],
    size: [...DEFAULT_BOX.size],
  };
}

function clampSize(v: [number, number, number]): [number, number, number] {
  const min = 0.01;
  return [
    Math.max(min, Number.isFinite(v[0]) ? v[0] : DEFAULT_BOX.size[0]),
    Math.max(min, Number.isFinite(v[1]) ? v[1] : DEFAULT_BOX.size[1]),
    Math.max(min, Number.isFinite(v[2]) ? v[2] : DEFAULT_BOX.size[2]),
  ];
}

export interface ClippingBoxStore {
  boxesByViewportId: Record<string, ClippingBoxState | undefined>;
  /** Tracks whether gizmo drag is active per viewport for control gating */
  isGizmoDraggingByViewportId: Record<string, boolean | undefined>;

  /** Global gizmo tool mode shared across all viewports */
  gizmoToolMode: GizmoToolMode;

  initViewportBox: (viewportId: string) => void;
  deleteViewportBox: (viewportId: string) => void;

  setEnabled: (viewportId: string, enabled: boolean) => void;
  toggleEnabled: (viewportId: string) => void;
  setMode: (viewportId: string, mode: ClippingBoxMode) => void;
  setGizmoToolMode: (mode: GizmoToolMode) => void;
  setGizmoDragging: (viewportId: string, dragging: boolean) => void;
  setTransform: (
    viewportId: string,
    next: Partial<Pick<ClippingBoxState, 'position' | 'rotation' | 'size'>>
  ) => void;
}

export const useClippingBoxStore = create<ClippingBoxStore>((set, get) => ({
  boxesByViewportId: {},
  isGizmoDraggingByViewportId: {},
  gizmoToolMode: 'translate',

  initViewportBox: (viewportId) => {
    if (!viewportId) return;
    const cur = get().boxesByViewportId[viewportId];
    if (cur) return;
    set((s) => ({
      boxesByViewportId: { ...s.boxesByViewportId, [viewportId]: createDefaultBox() },
    }));
  },

  deleteViewportBox: (viewportId) => {
    if (!viewportId) return;
    set((s) => {
      const hasBox = !!s.boxesByViewportId[viewportId];
      const hasDragState = viewportId in s.isGizmoDraggingByViewportId;
      if (!hasBox && !hasDragState) return s;
      const next = { ...s.boxesByViewportId };
      const nextDrag = { ...s.isGizmoDraggingByViewportId };
      delete next[viewportId];
      delete nextDrag[viewportId];
      return { boxesByViewportId: next, isGizmoDraggingByViewportId: nextDrag };
    });
  },

  setEnabled: (viewportId, enabled) => {
    get().initViewportBox(viewportId);
    set((s) => ({
      boxesByViewportId: {
        ...s.boxesByViewportId,
        [viewportId]: { ...(s.boxesByViewportId[viewportId] ?? createDefaultBox()), enabled },
      },
    }));
  },

  toggleEnabled: (viewportId) => {
    get().initViewportBox(viewportId);
    set((s) => {
      const cur = s.boxesByViewportId[viewportId] ?? createDefaultBox();
      return {
        boxesByViewportId: {
          ...s.boxesByViewportId,
          [viewportId]: { ...cur, enabled: !cur.enabled },
        },
      };
    });
  },

  setMode: (viewportId, mode) => {
    get().initViewportBox(viewportId);
    set((s) => {
      const cur = s.boxesByViewportId[viewportId] ?? createDefaultBox();
      return {
        boxesByViewportId: { ...s.boxesByViewportId, [viewportId]: { ...cur, mode } },
      };
    });
  },

  setGizmoToolMode: (mode) => {
    set({ gizmoToolMode: mode });
  },

  setGizmoDragging: (viewportId, dragging) => {
    if (!viewportId) return;
    set((s) => ({
      isGizmoDraggingByViewportId: {
        ...s.isGizmoDraggingByViewportId,
        [viewportId]: dragging,
      },
    }));
  },

  setTransform: (viewportId, next) => {
    get().initViewportBox(viewportId);
    set((s) => {
      const cur = s.boxesByViewportId[viewportId] ?? createDefaultBox();
      return {
        boxesByViewportId: {
          ...s.boxesByViewportId,
          [viewportId]: {
            ...cur,
            position: next.position ?? cur.position,
            rotation: next.rotation ?? cur.rotation,
            size: next.size ? clampSize(next.size) : cur.size,
          },
        },
      };
    });
  },
}));

/** Module-level counter to track active gizmo keyboard listener registrations */
let gizmoKeyboardListenerCount = 0;
let gizmoKeyboardHandler: ((e: KeyboardEvent) => void) | null = null;

/**
 * Hook to register global keyboard shortcuts for gizmo tool mode.
 * Uses reference counting so multiple gizmo instances can safely call this hook,
 * but only one listener is registered. The listener is removed when the last
 * component using it unmounts.
 */
export function useGizmoKeyboardShortcuts() {
  useEffect(() => {
    gizmoKeyboardListenerCount++;

    if (gizmoKeyboardListenerCount === 1) {
      gizmoKeyboardHandler = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        const state = useClippingBoxStore.getState();
        const current = state.gizmoToolMode;
        const setMode = state.setGizmoToolMode;
        const next =
          k === 'g' || k === 't'
            ? 'translate'
            : k === 'r'
              ? 'rotate'
              : k === 's'
                ? 'scale'
                : k === 'escape'
                  ? 'translate'
                  : null;
        if (!next || next === current) return;
        // Keyboard tool switches are command-dispatched to keep undo/redo history consistent.
        dispatchClippingCommand(new SetGizmoToolModeCommand(current, next, setMode));
      };
      window.addEventListener('keydown', gizmoKeyboardHandler);
    }

    return () => {
      gizmoKeyboardListenerCount--;
      if (gizmoKeyboardListenerCount === 0 && gizmoKeyboardHandler) {
        window.removeEventListener('keydown', gizmoKeyboardHandler);
        gizmoKeyboardHandler = null;
      }
    };
  }, []);
}
