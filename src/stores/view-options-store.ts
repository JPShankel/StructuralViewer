import { createStore } from 'zustand/vanilla';

/**
 * Minimal store for viewport UI state.
 * activeViewportTabId is synced from the workspace so the Layers tab
 * and snapshot flows use the correct viewport (e.g. 't1').
 * Physical/analytical are no longer app-level options; they are handled
 * by the view options tree (Physical/Analytical sections and entity visibility).
 */
export interface ViewOptionsState {
  /** Id of the viewport tab that currently has focus (e.g. 't1'). Set by PanelWorkspace. */
  activeViewportTabId: string | null;

  setActiveViewportTabId: (tabId: string | null) => void;
}

export type ViewOptionsStore = ReturnType<typeof createViewOptionsStore>;

export function createViewOptionsStore() {
  return createStore<ViewOptionsState>()((set) => ({
    activeViewportTabId: null,
    setActiveViewportTabId: (tabId) =>
      set(() => ({ activeViewportTabId: tabId })),
  }));
}
