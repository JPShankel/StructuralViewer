import { create } from 'zustand';
import type { CameraTransform } from './views-store';
import type { PanelId, TabId } from '@/components/PanelSystem/workspace-types';

function viewportKey(panelId: PanelId, tabId: TabId): string {
  return `${panelId}:${tabId}`;
}

/**
 * Persists the last camera transform per viewport tab so it can be restored
 * when the tab is reactivated (tab content is remounted).
 */
interface ViewportCameraCacheState {
  cache: Record<string, CameraTransform>;
  set: (panelId: PanelId, tabId: TabId, t: CameraTransform) => void;
  get: (panelId: PanelId, tabId: TabId) => CameraTransform | undefined;
}

export const useViewportCameraCache = create<ViewportCameraCacheState>((set, get) => ({
  cache: {},
  set: (panelId, tabId, t) => {
    const key = viewportKey(panelId, tabId);
    set({ cache: { ...get().cache, [key]: t } });
  },
  get: (panelId, tabId) => get().cache[viewportKey(panelId, tabId)],
}));
