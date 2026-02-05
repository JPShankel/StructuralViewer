import React, { createContext, useContext, useRef } from 'react';
import { useStore } from 'zustand';
import type { StoreApi } from 'zustand/vanilla';

import { createSelectionStore, type SelectionState } from '@/stores/selection-store';

export type SelectionStoreApi = StoreApi<SelectionState>;

const SelectionStoreContext = createContext<SelectionStoreApi | null>(null);

export interface SelectionProviderProps {
  children: React.ReactNode;
}

export function SelectionProvider({ children }: SelectionProviderProps) {
  const storeRef = useRef<SelectionStoreApi | null>(null);
  if (!storeRef.current) {
    storeRef.current = createSelectionStore();
  }

  return (
    <SelectionStoreContext.Provider value={storeRef.current}>
      {children}
    </SelectionStoreContext.Provider>
  );
}

export function useSelectionStore<T>(selector: (state: SelectionState) => T): T {
  const store = useContext(SelectionStoreContext);
  if (!store) {
    throw new Error('useSelectionStore must be used within a SelectionProvider');
  }
  return useStore(store, selector);
}

export function useSelectionApi() {
  const store = useContext(SelectionStoreContext);
  if (!store) {
    throw new Error('useSelectionApi must be used within a SelectionProvider');
  }
  return store;
}


