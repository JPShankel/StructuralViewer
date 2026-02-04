import { create } from 'zustand';

export interface ViewOptionsState {
  physical: boolean;
  analytical: boolean;

  setPhysical: (enabled: boolean) => void;
  setAnalytical: (enabled: boolean) => void;
  togglePhysical: () => void;
  toggleAnalytical: () => void;
}

/**
 * View options for geometry visualization.
 * Defaults mirror the prior Viewer behavior: physical on, analytical off.
 */
export const useViewOptionsStore = create<ViewOptionsState>((set) => ({
  physical: true,
  analytical: false,

  setPhysical: (enabled) => set({ physical: enabled }),
  setAnalytical: (enabled) => set({ analytical: enabled }),
  togglePhysical: () => set((s) => ({ physical: !s.physical })),
  toggleAnalytical: () => set((s) => ({ analytical: !s.analytical })),
}));


