import React, { createContext, useContext } from 'react';
import type { PanelId, TabId } from '@/components/PanelSystem/workspace-types';

export interface ViewportPanelContextValue {
  panelId: PanelId;
  tabId: TabId;
}

const ViewportPanelContext = createContext<ViewportPanelContextValue | null>(null);

export interface ViewportPanelProviderProps {
  panelId: PanelId;
  tabId: TabId;
  children: React.ReactNode;
}

export function ViewportPanelProvider({ panelId, tabId, children }: ViewportPanelProviderProps) {
  const value = React.useMemo(() => ({ panelId, tabId }), [panelId, tabId]);
  return (
    <ViewportPanelContext.Provider value={value}>
      {children}
    </ViewportPanelContext.Provider>
  );
}

export function useViewportPanelId(): PanelId | null {
  const ctx = useContext(ViewportPanelContext);
  return ctx?.panelId ?? null;
}

export function useViewportPanelContext(): ViewportPanelContextValue | null {
  return useContext(ViewportPanelContext);
}
