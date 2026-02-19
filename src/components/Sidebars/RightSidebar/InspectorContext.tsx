import React, { createContext, useContext, useMemo } from 'react';
import { useEcsStore } from '@/contexts/ECSContext';
import { rowToInspectorEntity, type InspectorEntity } from '@/utils/entity-adapter';

interface InspectorContextValue {
  getEntityByApplicationId: (applicationId: string) => InspectorEntity | null;
}

const InspectorContext = createContext<InspectorContextValue | null>(null);

export function InspectorProvider({ children }: { children: React.ReactNode }) {
  const entitiesByApplicationId = useEcsStore((s) => s.entitiesByApplicationId);

  const value = useMemo<InspectorContextValue>(() => ({
    getEntityByApplicationId: (applicationId: string) => {
      const row = entitiesByApplicationId[applicationId];
      if (!row) return null;
      return rowToInspectorEntity(row);
    },
  }), [entitiesByApplicationId]);

  return (
    <InspectorContext.Provider value={value}>
      {children}
    </InspectorContext.Provider>
  );
}

export function useInspectorContext(): InspectorContextValue {
  const ctx = useContext(InspectorContext);
  if (!ctx) throw new Error('useInspectorContext must be used within InspectorProvider');
  return ctx;
}
