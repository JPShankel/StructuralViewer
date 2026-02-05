import { createStore } from 'zustand/vanilla';

export type PickTarget = {
  /** Stable application id from the ECS DB row key */
  applicationId: string;
  /** Unique key for the rendered mesh (e.g. `${applicationId}:${geometryIndex}`) */
  meshKey: string;
};

export interface SelectionState {
  hovered: PickTarget | null;
  selected: PickTarget | null;

  setHovered: (target: PickTarget | null) => void;
  clearHoveredIfMatches: (meshKey: string) => void;

  setSelected: (target: PickTarget | null) => void;
  clearSelected: () => void;
}

export type SelectionStore = ReturnType<typeof createSelectionStore>;

export function createSelectionStore() {
  return createStore<SelectionState>((set, get) => ({
    hovered: null,
    selected: null,

    setHovered: (target) => set({ hovered: target }),
    clearHoveredIfMatches: (meshKey) => {
      const h = get().hovered;
      if (h?.meshKey === meshKey) set({ hovered: null });
    },

    setSelected: (target) => set({ selected: target }),
    clearSelected: () => set({ selected: null }),
  }));
}


