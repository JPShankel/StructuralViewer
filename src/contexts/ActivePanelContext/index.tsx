import React, { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { PanelId, TabId } from '@/components/PanelSystem/workspace-types';
import { useActiveViewportStore } from '@/stores/active-viewport-store';

export interface ActivePanelContextValue {
  activePanelId: PanelId | null;
  activeTabId: TabId | null;
  setActivePanelId: (id: PanelId | null) => void;
  setActiveTabId: (id: TabId | null) => void;
}

const ActivePanelContext = createContext<ActivePanelContextValue | null>(null);

export interface ActivePanelProviderProps {
  children: ReactNode;
}

export function ActivePanelProvider({ children }: ActivePanelProviderProps) {
  const [activePanelId, setActivePanelIdState] = useState<PanelId | null>(null);
  const [activeTabId, setActiveTabIdState] = useState<TabId | null>(null);
  const setActivePanelId = useCallback((id: PanelId | null) => {
    setActivePanelIdState(id);
    useActiveViewportStore.getState().setActivePanelId(id);
  }, []);
  const setActiveTabId = useCallback((id: TabId | null) => {
    setActiveTabIdState(id);
    useActiveViewportStore.getState().setActiveTabId(id);
  }, []);

  const value: ActivePanelContextValue = React.useMemo(
    () => ({ activePanelId, activeTabId, setActivePanelId, setActiveTabId }),
    [activePanelId, activeTabId, setActivePanelId, setActiveTabId]
  );

  return (
    <ActivePanelContext.Provider value={value}>
      {children}
    </ActivePanelContext.Provider>
  );
}

export function useActivePanel(): ActivePanelContextValue {
  const ctx = useContext(ActivePanelContext);
  if (!ctx) {
    throw new Error('useActivePanel must be used within an ActivePanelProvider');
  }
  return ctx;
}

export function useActivePanelOptional(): ActivePanelContextValue | null {
  return useContext(ActivePanelContext);
}
