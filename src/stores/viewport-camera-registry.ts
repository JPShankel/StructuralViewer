import { create } from 'zustand';
import type { CameraTransform } from './views-store';
import type { PanelId } from '@/components/PanelSystem/workspace-types';

export interface ViewportCameraApi {
  getCameraTransform: () => CameraTransform;
  setCameraTransform: (t: CameraTransform) => void;
}

interface ViewportCameraRegistryState {
  /** panelId -> camera get/set API */
  registry: Record<PanelId, ViewportCameraApi>;
  register: (panelId: PanelId, api: ViewportCameraApi) => void;
  unregister: (panelId: PanelId) => void;
  get: (panelId: PanelId) => ViewportCameraApi | undefined;
}

export const useViewportCameraRegistry = create<ViewportCameraRegistryState>((set, get) => ({
  registry: {},

  register: (panelId, api) => {
    set({ registry: { ...get().registry, [panelId]: api } });
  },

  unregister: (panelId) => {
    const { [panelId]: _, ...rest } = get().registry;
    set({ registry: rest });
  },

  get: (panelId) => get().registry[panelId],
}));
