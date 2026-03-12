import { create } from 'zustand';
import type { Camera, Vector3 } from 'three';

export interface ViewportOrbitControlsLike {
  target: Vector3;
  update: () => void;
  addEventListener: (type: 'change', listener: () => void) => void;
  removeEventListener: (type: 'change', listener: () => void) => void;
  clearDeltas?: () => void;
}

export interface ViewportRuntimeEntry {
  camera: Camera | null;
  controls: ViewportOrbitControlsLike | null;
}

export interface ViewportRuntimeStore {
  runtimeByViewportId: Record<string, ViewportRuntimeEntry | undefined>;
  setViewportCamera: (viewportId: string, camera: Camera | null) => void;
  setViewportControls: (viewportId: string, controls: ViewportOrbitControlsLike | null) => void;
  clearViewportRuntime: (viewportId: string) => void;
}

const EMPTY_RUNTIME: ViewportRuntimeEntry = {
  camera: null,
  controls: null,
};

export const useViewportRuntimeStore = create<ViewportRuntimeStore>((set) => ({
  runtimeByViewportId: {},

  setViewportCamera: (viewportId, camera) => {
    if (!viewportId) return;
    set((state) => {
      const prev = state.runtimeByViewportId[viewportId] ?? EMPTY_RUNTIME;
      if (prev.camera === camera) return state;
      return {
        runtimeByViewportId: {
          ...state.runtimeByViewportId,
          [viewportId]: {
            ...prev,
            camera,
          },
        },
      };
    });
  },

  setViewportControls: (viewportId, controls) => {
    if (!viewportId) return;
    set((state) => {
      const prev = state.runtimeByViewportId[viewportId] ?? EMPTY_RUNTIME;
      if (prev.controls === controls) return state;
      return {
        runtimeByViewportId: {
          ...state.runtimeByViewportId,
          [viewportId]: {
            ...prev,
            controls,
          },
        },
      };
    });
  },

  clearViewportRuntime: (viewportId) => {
    if (!viewportId) return;
    set((state) => {
      if (!Object.prototype.hasOwnProperty.call(state.runtimeByViewportId, viewportId)) return state;
      const next = { ...state.runtimeByViewportId };
      delete next[viewportId];
      return { runtimeByViewportId: next };
    });
  },
}));
