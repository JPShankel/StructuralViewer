import { createStore } from 'zustand/vanilla';

import type { HedralDbEntityRow, HedralDbProjectRow } from '@/types/db';
import { openSqliteDbFromBytes, openSqliteDbFromUrl, queryEntitiesByProjectId, queryProjects } from '@/core/loaders/ecs-db';

export type EcsHydrationStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface EcsState {
  status: EcsHydrationStatus;
  error: string | null;

  dbUrl: string | null;
  dbBytes: Uint8Array | null;
  projects: HedralDbProjectRow[];
  activeProjectId: string | null;

  /** Entities keyed by stable applicationId */
  entitiesByApplicationId: Record<string, HedralDbEntityRow>;

  /** Convenience counts to avoid scanning large arrays in UI */
  entityCountsByType: Record<string, number>;

  hydrateFromAssetDb: (opts?: { dbUrl?: string; activeProjectId?: string | null }) => Promise<void>;
  hydrateFromFile: (file: File) => Promise<void>;
  hydrateFromBytes: (
    bytes: Uint8Array,
    opts?: { dbLabel?: string; activeProjectId?: string | null }
  ) => Promise<void>;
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

function pickActiveProjectId(
  projects: HedralDbProjectRow[],
  preferredId: string | null | undefined,
  allowMissing = false
) {
  if (preferredId != null) {
    if (allowMissing || projects.some((p) => p.id === preferredId)) {
      return preferredId;
    }
  }
  return projects[0]?.id ?? null;
}

interface DbDerivedState {
  projects: HedralDbProjectRow[];
  activeProjectId: string | null;
  entitiesByApplicationId: Record<string, HedralDbEntityRow>;
  entityCountsByType: Record<string, number>;
}

function getDbState(
  db: ReturnType<typeof openSqliteDbFromUrl> extends Promise<infer T> ? T : never,
  preferredProjectId: string | null | undefined,
  allowMissing = false
): DbDerivedState {
  const projects = queryProjects(db).filter((p) => !p.isDeleted);
  const activeProjectId = pickActiveProjectId(projects, preferredProjectId, allowMissing);

  let entities: HedralDbEntityRow[] = [];
  if (activeProjectId) {
    entities = queryEntitiesByProjectId(db, activeProjectId);
  }

  const entitiesByApplicationId: Record<string, HedralDbEntityRow> = {};
  for (const e of entities) {
    entitiesByApplicationId[e.applicationId] = e;
  }

  return {
    projects,
    activeProjectId,
    entitiesByApplicationId,
    entityCountsByType: countByType(entities),
  };
}

export function createEcsStore() {
  // Guards against async race conditions when hydration is triggered multiple times rapidly.
  // Only the latest hydration attempt is allowed to commit results to state.
  let hydrateGeneration = 0;

  return createStore<EcsState>((set, get) => ({
    status: 'idle',
    error: null,

    dbUrl: null,
    dbBytes: null,
    projects: [],
    activeProjectId: null,

    entitiesByApplicationId: {},
    entityCountsByType: {},

    hydrateFromAssetDb: async (opts) => {
      const generation = ++hydrateGeneration;
      const isStale = () => generation !== hydrateGeneration;

      const dbUrl = opts?.dbUrl ?? getDefaultAssetDbUrl();

      set({ status: 'loading', error: null, dbUrl, dbBytes: null });
      try {
        const db = await openSqliteDbFromUrl(dbUrl);
        try {
          // A newer hydration started while we were awaiting; ignore this result.
          if (isStale()) return;

          const prefersOverride = Object.prototype.hasOwnProperty.call(opts ?? {}, 'activeProjectId');
          const preferredProjectId = prefersOverride ? opts?.activeProjectId : get().activeProjectId;
          const derivedState = getDbState(db, preferredProjectId, prefersOverride);

          if (isStale()) return;

          set({
            status: 'ready',
            error: null,
            ...derivedState,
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

    hydrateFromFile: async (file) => {
      const generation = ++hydrateGeneration;
      const isStale = () => generation !== hydrateGeneration;

      // Set loading state BEFORE reading the file to prevent double-submissions
      // and provide immediate feedback to the user
      set({
        status: 'loading',
        error: null,
        dbUrl: file.name,
        dbBytes: null,
        projects: [],
        activeProjectId: null,
        entitiesByApplicationId: {},
        entityCountsByType: {},
      });

      try {
        // Read file buffer inside try/catch to handle read errors
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (isStale()) return;

        // Store the bytes for later use (e.g., project switching)
        set({ dbBytes: bytes });
        const db = await openSqliteDbFromBytes(bytes);
        try {
          if (isStale()) return;

          const derivedState = getDbState(db, null);

          if (isStale()) return;

          set({
            status: 'ready',
            error: null,
            ...derivedState,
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

    hydrateFromBytes: async (bytes, opts) => {
      const generation = ++hydrateGeneration;
      const isStale = () => generation !== hydrateGeneration;

      set({
        status: 'loading',
        error: null,
        dbUrl: opts?.dbLabel ?? 'in-memory.db',
        dbBytes: null,
        projects: [],
        activeProjectId: null,
        entitiesByApplicationId: {},
        entityCountsByType: {},
      });

      try {
        if (isStale()) return;
        set({ dbBytes: bytes });

        const db = await openSqliteDbFromBytes(bytes);
        try {
          if (isStale()) return;

          const derivedState = getDbState(db, opts?.activeProjectId ?? null, true);

          if (isStale()) return;

          set({
            status: 'ready',
            error: null,
            ...derivedState,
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
      const dbBytes = get().dbBytes;

      if (dbBytes) {
        const generation = ++hydrateGeneration;
        const isStale = () => generation !== hydrateGeneration;

        set({ status: 'loading', error: null, dbUrl, dbBytes });
        try {
          const db = await openSqliteDbFromBytes(dbBytes);
          try {
            if (isStale()) return;

            const derivedState = getDbState(db, projectId, true);

            if (isStale()) return;

            set({
              status: 'ready',
              error: null,
              ...derivedState,
            });
          } finally {
            db.close();
          }
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          if (isStale()) return;
          set({ status: 'error', error: msg });
        }
        return;
      }

      await get().hydrateFromAssetDb({ dbUrl, activeProjectId: projectId });
    },
  }));
}


