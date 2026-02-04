import { createStore } from 'zustand/vanilla';

import type { HedralDbEntityRow, HedralDbProjectRow } from '@/types/db';
import { openSqliteDbFromUrl, queryEntitiesByProjectId, queryProjects } from '@/core/loaders/ecs-db';

export type EcsHydrationStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface EcsState {
  status: EcsHydrationStatus;
  error: string | null;

  dbUrl: string | null;
  projects: HedralDbProjectRow[];
  activeProjectId: string | null;

  /** Entities keyed by stable applicationId */
  entitiesByApplicationId: Record<string, HedralDbEntityRow>;

  /** Convenience counts to avoid scanning large arrays in UI */
  entityCountsByType: Record<string, number>;

  hydrateFromAssetDb: (opts?: { dbUrl?: string; activeProjectId?: string | null }) => Promise<void>;
  hydrateProject: (projectId: string) => Promise<void>;
}

export type EcsStore = ReturnType<typeof createEcsStore>;

export function getDefaultAssetDbUrl() {
  // This file lives in `src/stores/*`; the DB is in `src/assets/*`.
  return new URL('../assets/hedral-data.db', import.meta.url).toString();
}

function countByType(entities: HedralDbEntityRow[]) {
  const out: Record<string, number> = {};
  for (const e of entities) {
    const t = e.type ?? 'Unknown';
    out[t] = (out[t] ?? 0) + 1;
  }
  return out;
}

export function createEcsStore() {
  // Guards against async race conditions when hydration is triggered multiple times rapidly.
  // Only the latest hydration attempt is allowed to commit results to state.
  let hydrateGeneration = 0;

  return createStore<EcsState>((set, get) => ({
    status: 'idle',
    error: null,

    dbUrl: null,
    projects: [],
    activeProjectId: null,

    entitiesByApplicationId: {},
    entityCountsByType: {},

    hydrateFromAssetDb: async (opts) => {
      const generation = ++hydrateGeneration;
      const isStale = () => generation !== hydrateGeneration;

      const dbUrl = opts?.dbUrl ?? getDefaultAssetDbUrl();

      set({ status: 'loading', error: null, dbUrl });
      try {
        const db = await openSqliteDbFromUrl(dbUrl);
        try {
          // A newer hydration started while we were awaiting; ignore this result.
          if (isStale()) return;

          const projects = queryProjects(db).filter((p) => !p.isDeleted);
          const activeProjectId =
            opts?.activeProjectId ?? get().activeProjectId ?? projects[0]?.id ?? null;

          let entities: HedralDbEntityRow[] = [];
          if (activeProjectId) {
            entities = queryEntitiesByProjectId(db, activeProjectId);
          }

          const entitiesByApplicationId: Record<string, HedralDbEntityRow> = {};
          for (const e of entities) {
            entitiesByApplicationId[e.applicationId] = e;
          }

          if (isStale()) return;

          set({
            status: 'ready',
            error: null,
            projects,
            activeProjectId,
            entitiesByApplicationId,
            entityCountsByType: countByType(entities),
          });
        } finally {
          db.close();
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (isStale()) return;
        set({ status: 'error', error: msg });
      }
    },

    hydrateProject: async (projectId) => {
      const dbUrl = get().dbUrl ?? getDefaultAssetDbUrl();
      await get().hydrateFromAssetDb({ dbUrl, activeProjectId: projectId });
    },
  }));
}


