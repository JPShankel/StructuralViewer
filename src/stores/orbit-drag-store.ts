import { create } from 'zustand';

export interface OrbitDragState {
  orbitIsDragging: boolean;
  setOrbitIsDragging: (dragging: boolean) => void;
}

export const useOrbitDragStore = create<OrbitDragState>((set) => ({
  orbitIsDragging: false,
  setOrbitIsDragging: (dragging) => set({ orbitIsDragging: dragging }),
}));
