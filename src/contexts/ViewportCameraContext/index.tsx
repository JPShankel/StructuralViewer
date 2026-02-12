import React, { createContext, useContext, useRef, type ReactNode } from 'react';
import type { PanelId, TabId } from '@/components/PanelSystem/workspace-types';
import type { CameraTransform } from '@/stores/views-store';

function viewportKey(panelId: PanelId, tabId: TabId): string {
  return `${panelId}:${tabId}`;
}

export interface ViewportCameraContextValue {
  getStoredTransform: (panelId: PanelId, tabId: TabId) => CameraTransform | undefined;
  setStoredTransform: (panelId: PanelId, tabId: TabId, t: CameraTransform) => void;
}

const ViewportCameraContext = createContext<ViewportCameraContextValue | null>(null);

export interface ViewportCameraProviderProps {
  children: ReactNode;
}

/**
 * Provides a per-viewport-tab camera transform store so that when a tab's canvas
 * is re-created on select, the camera can be restored from the last known state.
 * Storage is keyed by (panelId, tabId). Does not trigger re-renders when updated.
 */
export function ViewportCameraProvider({ children }: ViewportCameraProviderProps) {
  const storeRef = useRef<Map<string, CameraTransform>>(new Map());

  const value = React.useMemo<ViewportCameraContextValue>(
    () => ({
      getStoredTransform: (panelId, tabId) => storeRef.current.get(viewportKey(panelId, tabId)),
      setStoredTransform: (panelId, tabId, t) => {
        storeRef.current.set(viewportKey(panelId, tabId), t);
      },
    }),
    []
  );

  return (
    <ViewportCameraContext.Provider value={value}>
      {children}
    </ViewportCameraContext.Provider>
  );
}

export function useViewportCameraContext(): ViewportCameraContextValue | null {
  return useContext(ViewportCameraContext);
}
