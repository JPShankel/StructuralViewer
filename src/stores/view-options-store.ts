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
  return createStore<ViewOptionsState>()((set) => {
    const updateViewport = (
      viewportId: string,
      patch: Partial<ViewportGeometryOptions>
    ) =>
      set((s) => {
        const prev = s.optionsByViewportId[viewportId] ?? DEFAULT_VIEWPORT_OPTIONS;
        const next: ViewportGeometryOptions = { ...prev, ...patch };
        if (next.physical === prev.physical && next.analytical === prev.analytical) {
          return s;
        }
        return {
          optionsByViewportId: {
            ...s.optionsByViewportId,
            [viewportId]: next,
          },
        };
      });

    return {
      optionsByViewportId: {},
      setPhysicalForViewport: (viewportId, enabled) =>
        updateViewport(viewportId, { physical: enabled }),
      setAnalyticalForViewport: (viewportId, enabled) =>
        updateViewport(viewportId, { analytical: enabled }),
      clearViewportOptions: (viewportId) =>
        set((s) => {
          if (!Object.prototype.hasOwnProperty.call(s.optionsByViewportId, viewportId)) {
            return s;
          }
          const { [viewportId]: _removed, ...rest } = s.optionsByViewportId;
          return { optionsByViewportId: rest };
        }),
    };
  });
}


