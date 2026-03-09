import { create } from 'zustand';
import type { Group } from 'three';

export type ClippingBoxMode = 'inside' | 'outside';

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

const isDev = import.meta.env.DEV;

// @ts-ignore TS6133: keep dev diagnostic helper defined even when call sites are toggled off
function clipDiag(viewportId: string, event: string, payload?: Record<string, unknown>) {
  if (!isDev) return;
  const t = typeof performance !== 'undefined' ? performance.now() : Date.now();
  console.debug('[ClipDiag][Store]', { t, viewportId, event, ...(payload ?? {}) });
}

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
  /** Runtime-only pointer to the viewport's model root group used by clipping controller */
  modelRootByViewportId: Record<string, Group | null | undefined>;
  /** Set when clipping is newly enabled; consumed by controller to run one-time auto-fit */
  autoFitPendingByViewportId: Record<string, boolean | undefined>;

  initViewportBox: (viewportId: string) => void;
  deleteViewportBox: (viewportId: string) => void;

  setEnabled: (viewportId: string, enabled: boolean) => void;
  toggleEnabled: (viewportId: string) => void;
  setMode: (viewportId: string, mode: ClippingBoxMode) => void;
  setGizmoDragging: (viewportId: string, dragging: boolean) => void;
  setModelRoot: (viewportId: string, modelRoot: Group | null) => void;
  consumeAutoFitPending: (viewportId: string) => boolean;
  setTransform: (
    viewportId: string,
    next: Partial<Pick<ClippingBoxState, 'position' | 'rotation' | 'size'>>
  ) => void;
}

export const useClippingBoxStore = create<ClippingBoxStore>((set, get) => ({
  boxesByViewportId: {},
  isGizmoDraggingByViewportId: {},
  modelRootByViewportId: {},
  autoFitPendingByViewportId: {},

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
      const hasModelRoot = viewportId in s.modelRootByViewportId;
      const hasAutoFitState = viewportId in s.autoFitPendingByViewportId;
      if (!hasBox && !hasDragState && !hasModelRoot && !hasAutoFitState) return s;
      const next = { ...s.boxesByViewportId };
      const nextDrag = { ...s.isGizmoDraggingByViewportId };
      const nextModelRoot = { ...s.modelRootByViewportId };
      const nextAutoFit = { ...s.autoFitPendingByViewportId };
      delete next[viewportId];
      delete nextDrag[viewportId];
      delete nextModelRoot[viewportId];
      delete nextAutoFit[viewportId];
      return {
        boxesByViewportId: next,
        isGizmoDraggingByViewportId: nextDrag,
        modelRootByViewportId: nextModelRoot,
        autoFitPendingByViewportId: nextAutoFit,
      };
    });
  },

  setEnabled: (viewportId, enabled) => {
    // Intentionally scoped to one viewport id; this is not a renderer-global switch.
    get().initViewportBox(viewportId);
    set((s) => {
      const cur = s.boxesByViewportId[viewportId] ?? createDefaultBox();
      const isEnabling = enabled && !cur.enabled;
      const nextBox = isEnabling
        ? {
            ...cur,
            enabled: true,
            // Start each enabled session from a deterministic baseline immediately.
            position: [...DEFAULT_BOX.position] as [number, number, number],
            rotation: [...DEFAULT_BOX.rotation] as [number, number, number],
            size: [...DEFAULT_BOX.size] as [number, number, number],
          }
        : { ...cur, enabled };
      // clipDiag(viewportId, 'setEnabled', {
      //   enabledBefore: cur.enabled,
      //   enabledAfter: nextBox.enabled,
      //   isEnabling,
      //   beforeTransform: { position: cur.position, rotation: cur.rotation, size: cur.size },
      //   afterTransform: { position: nextBox.position, rotation: nextBox.rotation, size: nextBox.size },
      //   autoFitPendingAfter: isEnabling,
      // });
      return {
        boxesByViewportId: {
          ...s.boxesByViewportId,
          [viewportId]: nextBox,
        },
        autoFitPendingByViewportId: {
          ...s.autoFitPendingByViewportId,
          [viewportId]: isEnabling,
        },
      };
    });
  },

  toggleEnabled: (viewportId) => {
    get().initViewportBox(viewportId);
    set((s) => {
      const cur = s.boxesByViewportId[viewportId] ?? createDefaultBox();
      const isEnabling = !cur.enabled;
      const nextBox = isEnabling
        ? {
            ...cur,
            enabled: true,
            // Mirror setEnabled behavior for deterministic session reset.
            position: [...DEFAULT_BOX.position] as [number, number, number],
            rotation: [...DEFAULT_BOX.rotation] as [number, number, number],
            size: [...DEFAULT_BOX.size] as [number, number, number],
          }
        : { ...cur, enabled: false };
      // clipDiag(viewportId, 'toggleEnabled', {
      //   enabledBefore: cur.enabled,
      //   enabledAfter: nextBox.enabled,
      //   isEnabling,
      //   beforeTransform: { position: cur.position, rotation: cur.rotation, size: cur.size },
      //   afterTransform: { position: nextBox.position, rotation: nextBox.rotation, size: nextBox.size },
      //   autoFitPendingAfter: isEnabling,
      // });
      return {
        boxesByViewportId: {
          ...s.boxesByViewportId,
          [viewportId]: nextBox,
        },
        autoFitPendingByViewportId: {
          ...s.autoFitPendingByViewportId,
          [viewportId]: isEnabling,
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

  setGizmoDragging: (viewportId, dragging) => {
    if (!viewportId) return;
    set((s) => ({
      isGizmoDraggingByViewportId: {
        ...s.isGizmoDraggingByViewportId,
        [viewportId]: dragging,
      },
    }));
  },

  setModelRoot: (viewportId, modelRoot) => {
    if (!viewportId) return;
    set((s) => ({
      modelRootByViewportId: {
        ...s.modelRootByViewportId,
        [viewportId]: modelRoot,
      },
    }));
  },

  consumeAutoFitPending: (viewportId) => {
    if (!viewportId) return false;
    const pending = !!get().autoFitPendingByViewportId[viewportId];
    // clipDiag(viewportId, 'consumeAutoFitPending:read', { pending });
    if (!pending) return false;
    set((s) => ({
      autoFitPendingByViewportId: {
        ...s.autoFitPendingByViewportId,
        [viewportId]: false,
      },
    }));
    // clipDiag(viewportId, 'consumeAutoFitPending:consume', { pendingBefore: true, pendingAfter: false });
    return true;
  },

  setTransform: (viewportId, next) => {
    get().initViewportBox(viewportId);
    set((s) => {
      const cur = s.boxesByViewportId[viewportId] ?? createDefaultBox();
      const nextTransform = {
        position: next.position ?? cur.position,
        rotation: next.rotation ?? cur.rotation,
        size: next.size ? clampSize(next.size) : cur.size,
      };
      // clipDiag(viewportId, 'setTransform', {
      //   beforeTransform: { position: cur.position, rotation: cur.rotation, size: cur.size },
      //   patch: next,
      //   afterTransform: nextTransform,
      // });
      return {
        boxesByViewportId: {
          ...s.boxesByViewportId,
          [viewportId]: {
            ...cur,
            position: nextTransform.position,
            rotation: nextTransform.rotation,
            size: nextTransform.size,
          },
        },
      };
    });
  },
}));

