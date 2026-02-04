import React, { createContext, useContext, useEffect, useRef } from 'react';
import { useStore } from 'zustand';
import type { StoreApi } from 'zustand/vanilla';

import { createEcsStore, type EcsState } from '@/stores/ecs-store';

export type EcsStoreApi = StoreApi<EcsState>;

const EcsStoreContext = createContext<EcsStoreApi | null>(null);

export interface EcsProviderProps {
  children: React.ReactNode;
  /** Override the sqlite DB URL. Defaults to the bundled `src/assets/hedral-data.db`. */
  dbUrl?: string;
  /** If true, loads projects/entities on mount. */
  autoHydrate?: boolean;
}

export function EcsProvider({ children, dbUrl, autoHydrate = true }: EcsProviderProps) {
  const storeRef = useRef<EcsStoreApi | null>(null);
  if (!storeRef.current) {
    storeRef.current = createEcsStore();
  }

  useEffect(() => {
    if (!autoHydrate) return;
    const store = storeRef.current!;
    // Fire-and-forget; state reflects loading/error.
    void store.getState().hydrateFromAssetDb({ dbUrl });
  }, [autoHydrate, dbUrl]);

  return <EcsStoreContext.Provider value={storeRef.current}>{children}</EcsStoreContext.Provider>;
}

export function useEcsStore<T>(selector: (state: EcsState) => T): T {
  const store = useContext(EcsStoreContext);
  if (!store) {
    throw new Error('useEcsStore must be used within an EcsProvider');
  }
  return useStore(store, selector);
}

export function useEcsApi() {
  const store = useContext(EcsStoreContext);
  if (!store) {
    throw new Error('useEcsApi must be used within an EcsProvider');
  }
  return store;
}


