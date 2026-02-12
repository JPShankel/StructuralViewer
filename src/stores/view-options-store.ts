import { create } from 'zustand';

export interface ViewOptionsState {
  physical: boolean;
  analytical: boolean;
  /** Active saved view id (for Views tab highlight and apply). */
  activeViewId: string | null;

  setPhysical: (enabled: boolean) => void;
  setAnalytical: (enabled: boolean) => void;
  togglePhysical: () => void;
  toggleAnalytical: () => void;
  setActiveViewId: (id: string | null) => void;
}

/**
 * View options for geometry visualization.
 * Defaults mirror the prior Viewer behavior: physical on, analytical off.
 */
export const useViewOptionsStore = create<ViewOptionsState>((set) => ({
  physical: true,
  analytical: false,
  activeViewId: null,

  setPhysical: (enabled) => set({ physical: enabled }),
  setAnalytical: (enabled) => set({ analytical: enabled }),
  togglePhysical: () => set((s) => ({ physical: !s.physical })),
  toggleAnalytical: () => set((s) => ({ analytical: !s.analytical })),
  setActiveViewId: (id) => set({ activeViewId: id }),
}));


