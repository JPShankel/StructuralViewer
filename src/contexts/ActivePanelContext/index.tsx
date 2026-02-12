import React, { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { PanelId } from '@/components/PanelSystem/workspace-types';

export interface ActivePanelContextValue {
  activePanelId: PanelId | null;
  setActivePanelId: (id: PanelId | null) => void;
}

const ActivePanelContext = createContext<ActivePanelContextValue | null>(null);

export interface ActivePanelProviderProps {
  children: ReactNode;
}

export function ActivePanelProvider({ children }: ActivePanelProviderProps) {
  const [activePanelId, setActivePanelIdState] = useState<PanelId | null>(null);
  const setActivePanelId = useCallback((id: PanelId | null) => {
    setActivePanelIdState(id);
  }, []);

  const value: ActivePanelContextValue = React.useMemo(
    () => ({ activePanelId, setActivePanelId }),
    [activePanelId, setActivePanelId]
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
