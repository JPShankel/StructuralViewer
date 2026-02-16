import { createStore } from 'zustand/vanilla';

export type ViewportGeometryOptions = {
  physical: boolean;
  analytical: boolean;
};

const DEFAULT_VIEWPORT_OPTIONS: ViewportGeometryOptions = {
  physical: true,
  analytical: false,
};

/**
 * View options for geometry visualization.
 * Stored per viewport so each viewport instance can show different
 * physical/analytical geometry combinations.
 */
export interface ViewOptionsState {
  optionsByViewportId: Record<string, ViewportGeometryOptions>;

  setPhysicalForViewport: (viewportId: string, enabled: boolean) => void;
  setAnalyticalForViewport: (viewportId: string, enabled: boolean) => void;
  clearViewportOptions: (viewportId: string) => void;
}

export type ViewOptionsStore = ReturnType<typeof createViewOptionsStore>;

export function createViewOptionsStore() {
  return createStore<ViewOptionsState>((set) => ({
    optionsByViewportId: {},
    setPhysicalForViewport: (viewportId, enabled) =>
      set((s) => ({
        optionsByViewportId: {
          ...s.optionsByViewportId,
          [viewportId]: {
            ...(s.optionsByViewportId[viewportId] ?? DEFAULT_VIEWPORT_OPTIONS),
            physical: enabled,
          },
        },
      })),
    setAnalyticalForViewport: (viewportId, enabled) =>
      set((s) => ({
        optionsByViewportId: {
          ...s.optionsByViewportId,
          [viewportId]: {
            ...(s.optionsByViewportId[viewportId] ?? DEFAULT_VIEWPORT_OPTIONS),
            analytical: enabled,
          },
        },
      })),
    clearViewportOptions: (viewportId) =>
      set((s) => {
        if (!(viewportId in s.optionsByViewportId)) return s;
        const next = { ...s.optionsByViewportId };
        delete next[viewportId];
        return { optionsByViewportId: next };
      }),
  }));
}


