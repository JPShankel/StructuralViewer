import { createElement, Fragment, type ReactNode } from 'react';
import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';

export type PickTarget = {
  /** Stable application id from the ECS DB row key */
  applicationId: string;
  /** Unique key for the rendered mesh (e.g. `${applicationId}:${geometryIndex}`) */
  meshKey: string;
};

export type HoverSource = 'viewport' | 'sidebar';

export interface SelectionState {
  hovered: PickTarget | null;
  /** When hovered is set, indicates whether hover came from 3D viewport or layout/sidebar. */
  hoveredSource: HoverSource | null;
  selected: PickTarget | null;

  setHovered: (target: PickTarget | null, source?: HoverSource) => void;
  clearHoveredIfMatches: (meshKey: string) => void;

  setSelected: (target: PickTarget | null) => void;
  clearSelected: () => void;
}

export type SelectionStore = ReturnType<typeof createSelectionStore>;

export function createSelectionStore() {
  return createStore<SelectionState>((set, get) => ({
    hovered: null,
    hoveredSource: null,
    selected: null,

    setHovered: (target, source) =>
      set({
        hovered: target,
        hoveredSource: target == null ? null : source ?? 'viewport',
      }),
    clearHoveredIfMatches: (meshKey) => {
      const h = get().hovered;
      if (h?.meshKey === meshKey) set({ hovered: null, hoveredSource: null });
    },

    setSelected: (target) => set({ selected: target }),
    clearSelected: () => set({ selected: null }),
  }));
}

const selectionStore = createSelectionStore();

export function useSelectionStore<T>(selector: (state: SelectionState) => T): T {
  return useStore(selectionStore, selector);
}

export function useSelectionApi() {
  return selectionStore;
}

export interface SelectionProviderProps {
  children: ReactNode;
}

/** No-op wrapper for API compatibility; selection uses a singleton store. */
export function SelectionProvider({ children }: SelectionProviderProps) {
  return createElement(Fragment, null, children);
}