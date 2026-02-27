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
 * activeViewportTabId is synced from the workspace so the Layers tab
 * updates the visible viewport (e.g. 't1') instead of a fixed 'default'.
 */
export interface ViewOptionsState {
  optionsByViewportId: Record<string, ViewportGeometryOptions>;
  /** Id of the viewport tab that currently has focus (e.g. 't1'). Set by PanelWorkspace. */
  activeViewportTabId: string | null;

  setPhysicalForViewport: (viewportId: string, enabled: boolean) => void;
  setAnalyticalForViewport: (viewportId: string, enabled: boolean) => void;
  setActiveViewportTabId: (tabId: string | null) => void;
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
      activeViewportTabId: null,
      setPhysicalForViewport: (viewportId, enabled) =>
        updateViewport(viewportId, { physical: enabled }),
      setAnalyticalForViewport: (viewportId, enabled) =>
        updateViewport(viewportId, { analytical: enabled }),
      setActiveViewportTabId: (tabId) =>
        set(() => ({ activeViewportTabId: tabId })),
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


