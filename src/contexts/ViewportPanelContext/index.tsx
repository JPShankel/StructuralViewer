import React, { createContext, useContext } from 'react';
import type { PanelId } from '@/components/PanelSystem/workspace-types';

const ViewportPanelContext = createContext<PanelId | null>(null);

export interface ViewportPanelProviderProps {
  panelId: PanelId;
  children: React.ReactNode;
}

export function ViewportPanelProvider({ panelId, children }: ViewportPanelProviderProps) {
  return (
    <ViewportPanelContext.Provider value={panelId}>
      {children}
    </ViewportPanelContext.Provider>
  );
}

export function useViewportPanelId(): PanelId | null {
  return useContext(ViewportPanelContext);
}
