import { create } from 'zustand';
import type { CameraTransform } from './views-store';
import type { PanelId, TabId } from '@/components/PanelSystem/workspace-types';

function viewportKey(panelId: PanelId, tabId: TabId): string {
  return `${panelId}:${tabId}`;
}

export interface ViewportCameraApi {
  getCameraTransform: () => CameraTransform;
  setCameraTransform: (t: CameraTransform) => void;
}

interface ViewportCameraRegistryState {
  /** (panelId:tabId) -> camera get/set API; one entry per viewport tab */
  registry: Record<string, ViewportCameraApi>;
  register: (panelId: PanelId, tabId: TabId, api: ViewportCameraApi) => void;
  unregister: (panelId: PanelId, tabId: TabId) => void;
  get: (panelId: PanelId, tabId: TabId) => ViewportCameraApi | undefined;
}

export const useViewportCameraRegistry = create<ViewportCameraRegistryState>((set, get) => ({
  registry: {},

  register: (panelId, tabId, api) => {
    const key = viewportKey(panelId, tabId);
    set({ registry: { ...get().registry, [key]: api } });
  },

  unregister: (panelId, tabId) => {
    const key = viewportKey(panelId, tabId);
    const { [key]: _, ...rest } = get().registry;
    set({ registry: rest });
  },

  get: (panelId, tabId) => get().registry[viewportKey(panelId, tabId)],
}));
