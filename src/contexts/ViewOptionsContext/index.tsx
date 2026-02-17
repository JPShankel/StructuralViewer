import React, { createContext, useContext, useRef } from 'react';
import { useStore } from 'zustand';
import type { StoreApi } from 'zustand/vanilla';

import { createViewOptionsStore, type ViewOptionsState } from '@/stores/view-options-store';

export type ViewOptionsStoreApi = StoreApi<ViewOptionsState>;

const ViewOptionsStoreContext = createContext<ViewOptionsStoreApi | null>(null);

export interface ViewOptionsProviderProps {
  children: React.ReactNode;
}

export function ViewOptionsProvider({ children }: ViewOptionsProviderProps) {
  const storeRef = useRef<ViewOptionsStoreApi | null>(null);
  if (!storeRef.current) {
    storeRef.current = createViewOptionsStore();
  }

  return (
    <ViewOptionsStoreContext.Provider value={storeRef.current}>
      {children}
    </ViewOptionsStoreContext.Provider>
  );
}

export function useViewOptionsStore<T>(selector: (state: ViewOptionsState) => T): T {
  const store = useContext(ViewOptionsStoreContext);
  if (!store) {
    throw new Error('useViewOptionsStore must be used within a ViewOptionsProvider');
  }
  return useStore(store, selector);
}

export function useViewOptionsApi() {
  const store = useContext(ViewOptionsStoreContext);
  if (!store) {
    throw new Error('useViewOptionsApi must be used within a ViewOptionsProvider');
  }
  return store;
}

