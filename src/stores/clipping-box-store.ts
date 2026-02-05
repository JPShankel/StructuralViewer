import { create } from 'zustand';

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
  position: [0, 0, 0.5],
  rotation: [0, 0, 0],
  size: [2, 2, 2],
};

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

  initViewportBox: (viewportId: string) => void;
  deleteViewportBox: (viewportId: string) => void;

  setEnabled: (viewportId: string, enabled: boolean) => void;
  toggleEnabled: (viewportId: string) => void;
  setMode: (viewportId: string, mode: ClippingBoxMode) => void;
  setTransform: (
    viewportId: string,
    next: Partial<Pick<ClippingBoxState, 'position' | 'rotation' | 'size'>>
  ) => void;
}

export const useClippingBoxStore = create<ClippingBoxStore>((set, get) => ({
  boxesByViewportId: {},

  initViewportBox: (viewportId) => {
    if (!viewportId) return;
    const cur = get().boxesByViewportId[viewportId];
    if (cur) return;
    set((s) => ({
      boxesByViewportId: { ...s.boxesByViewportId, [viewportId]: { ...DEFAULT_BOX } },
    }));
  },

  deleteViewportBox: (viewportId) => {
    if (!viewportId) return;
    set((s) => {
      if (!s.boxesByViewportId[viewportId]) return s;
      const next = { ...s.boxesByViewportId };
      delete next[viewportId];
      return { boxesByViewportId: next };
    });
  },

  setEnabled: (viewportId, enabled) => {
    get().initViewportBox(viewportId);
    set((s) => ({
      boxesByViewportId: {
        ...s.boxesByViewportId,
        [viewportId]: { ...(s.boxesByViewportId[viewportId] ?? DEFAULT_BOX), enabled },
      },
    }));
  },

  toggleEnabled: (viewportId) => {
    get().initViewportBox(viewportId);
    set((s) => {
      const cur = s.boxesByViewportId[viewportId] ?? DEFAULT_BOX;
      return {
        boxesByViewportId: { ...s.boxesByViewportId, [viewportId]: { ...cur, enabled: !cur.enabled } },
      };
    });
  },

  setMode: (viewportId, mode) => {
    get().initViewportBox(viewportId);
    set((s) => {
      const cur = s.boxesByViewportId[viewportId] ?? DEFAULT_BOX;
      return {
        boxesByViewportId: { ...s.boxesByViewportId, [viewportId]: { ...cur, mode } },
      };
    });
  },

  setTransform: (viewportId, next) => {
    get().initViewportBox(viewportId);
    set((s) => {
      const cur = s.boxesByViewportId[viewportId] ?? DEFAULT_BOX;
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


