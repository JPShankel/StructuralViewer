import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createEcsStore } from '../src/stores/ecs-store';

// Mock the sqlite layer so this test is stable in Node (no sql.js wasm / Vite asset URL issues).
vi.mock('../src/core/loaders/ecs-db', () => {
  const defaultModel = (projectId: string) => ({
    id: 'default',
    projectId,
    name: 'Default',
    type: 'Structural',
    description: null,
    entityStoreId: null,
    createdAt: '2026-02-04T00:00:00Z',
    updatedAt: '2026-02-04T00:00:00Z',
    isDeleted: false,
  });
  return {
    openSqliteDbFromUrl: vi.fn(async (_dbUrl: string) => {
      return { close: vi.fn() };
    }),
    queryProjects: vi.fn(() => {
      return [
        {
          id: 'p1',
          name: 'Project 1',
          description: null,
          settingsJson: '{}',
          thumbnailUrl: null,
          projectDetailsJson: null,
          hazardDataJson: null,
          createdAt: '2026-02-04T00:00:00Z',
          updatedAt: '2026-02-04T00:00:00Z',
          isDeleted: false,
        },
      ];
    }),
    queryModelsByProjectId: vi.fn((_db: any, projectId: string) => {
      return [defaultModel(projectId)];
    }),
    queryEntitiesByProjectId: vi.fn((_db: any, projectId: string) => {
      if (projectId !== 'p1') return [];
      return [
        {
          id: 'hash-1',
          applicationId: 'a1',
          projectId: 'p1',
          modelId: 'default',
          type: 'Beam',
          jsonData: '{"id":"hash-1"}',
          createdAt: '2026-02-04T00:00:00Z',
          isActive: true,
        },
        {
          id: 'hash-2',
          applicationId: 'a2',
          projectId: 'p1',
          modelId: 'default',
          type: 'Column',
          jsonData: '{"id":"hash-2"}',
          createdAt: '2026-02-04T00:00:00Z',
          isActive: true,
        },
        {
          id: 'hash-3',
          applicationId: 'a3',
          projectId: 'p1',
          modelId: 'default',
          type: 'Beam',
          jsonData: '{"id":"hash-3"}',
          createdAt: '2026-02-04T00:00:00Z',
          isActive: true,
        },
      ];
    }),
  };
});

describe('ECS ingestion (store hydration)', () => {
  beforeEach(async () => {
    // Clear call history between tests, but also re-apply our baseline implementations.
    // (Per-test mockImplementation overrides should not leak into subsequent tests.)
    vi.clearAllMocks();

    const { openSqliteDbFromUrl, queryProjects, queryModelsByProjectId, queryEntitiesByProjectId } =
      await import('../src/core/loaders/ecs-db');

    (openSqliteDbFromUrl as any).mockImplementation(async (_dbUrl: string) => {
      return { close: vi.fn() };
    });

    (queryProjects as any).mockImplementation(() => {
      return [
        {
          id: 'p1',
          name: 'Project 1',
          description: null,
          settingsJson: '{}',
          thumbnailUrl: null,
          projectDetailsJson: null,
          hazardDataJson: null,
          createdAt: '2026-02-04T00:00:00Z',
          updatedAt: '2026-02-04T00:00:00Z',
          isDeleted: false,
        },
      ];
    });

    (queryModelsByProjectId as any).mockImplementation((_db: any, projectId: string) => {
      return [
        {
          id: 'default',
          projectId,
          name: 'Default',
          type: 'Structural',
          description: null,
          entityStoreId: null,
          createdAt: '2026-02-04T00:00:00Z',
          updatedAt: '2026-02-04T00:00:00Z',
          isDeleted: false,
        },
      ];
    });

    (queryEntitiesByProjectId as any).mockImplementation((_db: any, projectId: string) => {
      if (projectId !== 'p1') return [];
      return [
        {
          id: 'hash-1',
          applicationId: 'a1',
          projectId: 'p1',
          modelId: 'default',
          type: 'Beam',
          jsonData: '{"id":"hash-1"}',
          createdAt: '2026-02-04T00:00:00Z',
          isActive: true,
        },
        {
          id: 'hash-2',
          applicationId: 'a2',
          projectId: 'p1',
          modelId: 'default',
          type: 'Column',
          jsonData: '{"id":"hash-2"}',
          createdAt: '2026-02-04T00:00:00Z',
          isActive: true,
        },
        {
          id: 'hash-3',
          applicationId: 'a3',
          projectId: 'p1',
          modelId: 'default',
          type: 'Beam',
          jsonData: '{"id":"hash-3"}',
          createdAt: '2026-02-04T00:00:00Z',
          isActive: true,
        },
      ];
    });
  });

  it('ignores stale hydrate results when multiple calls complete out-of-order', async () => {
    const { openSqliteDbFromUrl, queryProjects, queryEntitiesByProjectId } = await import(
      '../src/core/loaders/ecs-db'
    );

    function deferred<T>() {
      let resolve!: (v: T) => void;
      let reject!: (e: unknown) => void;
      const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
      });
      return { promise, resolve, reject };
    }

    const d1 = deferred<any>();
    const d2 = deferred<any>();

    const db1 = { close: vi.fn() };
    const db2 = { close: vi.fn() };

    (openSqliteDbFromUrl as any)
      .mockImplementationOnce(async () => d1.promise)
      .mockImplementationOnce(async () => d2.promise);

    (queryProjects as any).mockImplementation(() => [
      {
        id: 'p1',
        name: 'Project 1',
        description: null,
        settingsJson: '{}',
        thumbnailUrl: null,
        projectDetailsJson: null,
        hazardDataJson: null,
        createdAt: '2026-02-04T00:00:00Z',
        updatedAt: '2026-02-04T00:00:00Z',
        isDeleted: false,
      },
      {
        id: 'p2',
        name: 'Project 2',
        description: null,
        settingsJson: '{}',
        thumbnailUrl: null,
        projectDetailsJson: null,
        hazardDataJson: null,
        createdAt: '2026-02-04T00:00:00Z',
        updatedAt: '2026-02-04T00:00:00Z',
        isDeleted: false,
      },
    ]);

    (queryEntitiesByProjectId as any).mockImplementation((_db: any, projectId: string) => {
      if (projectId === 'p1') {
        return [
          {
            id: 'hash-old',
            applicationId: 'old',
            projectId: 'p1',
            modelId: 'default',
            type: 'Beam',
            jsonData: '{"id":"hash-old"}',
            createdAt: '2026-02-04T00:00:00Z',
            isActive: true,
          },
        ];
      }
      if (projectId === 'p2') {
        return [
          {
            id: 'hash-new',
            applicationId: 'new',
            projectId: 'p2',
            modelId: 'default',
            type: 'Column',
            jsonData: '{"id":"hash-new"}',
            createdAt: '2026-02-04T00:00:00Z',
            isActive: true,
          },
        ];
      }
      return [];
    });

    const store = createEcsStore();

    const pOld = store.getState().hydrateFromAssetDb({ dbUrl: 'mock://old.db', activeProjectId: 'p1' });
    const pNew = store.getState().hydrateFromAssetDb({ dbUrl: 'mock://new.db', activeProjectId: 'p2' });

    // Resolve "new" first (out-of-order), so it wins.
    d2.resolve(db2);
    await pNew;

    expect(store.getState().status).toBe('ready');
    expect(store.getState().dbUrl).toBe('mock://new.db');
    expect(store.getState().activeProjectId).toBe('p2');
    expect(Object.keys(store.getState().entitiesByApplicationId)).toEqual(['new']);
    expect(store.getState().entityCountsByType).toEqual({ Column: 1 });

    // Now resolve the older request; it should be ignored and must not overwrite state.
    d1.resolve(db1);
    await pOld;

    const s = store.getState();
    expect(s.dbUrl).toBe('mock://new.db');
    expect(s.activeProjectId).toBe('p2');
    expect(Object.keys(s.entitiesByApplicationId)).toEqual(['new']);

    expect(db1.close).toHaveBeenCalledTimes(1);
    expect(db2.close).toHaveBeenCalledTimes(1);
  });

  it('hydrates projects + active project entities into entitiesByApplicationId and counts by type', async () => {
    const store = createEcsStore();

    await store.getState().hydrateFromAssetDb({ dbUrl: 'mock://hedral-data.db' });

    const s = store.getState();
    expect(s.status).toBe('ready');
    expect(s.error).toBe(null);
    expect(s.projects).toHaveLength(1);
    expect(s.activeProjectId).toBe('p1');

    expect(Object.keys(s.entitiesByApplicationId).sort()).toEqual(['a1', 'a2', 'a3']);
    expect(s.entitiesByApplicationId.a1.type).toBe('Beam');
    expect(s.entitiesByApplicationId.a2.type).toBe('Column');

    expect(s.entityCountsByType).toEqual({ Beam: 2, Column: 1 });
  });

  it('supports overriding activeProjectId', async () => {
    const store = createEcsStore();

    await store.getState().hydrateFromAssetDb({ dbUrl: 'mock://hedral-data.db', activeProjectId: 'p2' });

    const s = store.getState();
    expect(s.status).toBe('ready');
    expect(s.activeProjectId).toBe('p2');
    expect(Object.keys(s.entitiesByApplicationId)).toHaveLength(0);
    expect(s.entityCountsByType).toEqual({});
  });

  it('sets status=error when db open fails', async () => {
    const { openSqliteDbFromUrl } = await import('../src/core/loaders/ecs-db');
    (openSqliteDbFromUrl as any).mockImplementationOnce(async () => {
      throw new Error('boom');
    });

    const store = createEcsStore();
    await store.getState().hydrateFromAssetDb({ dbUrl: 'mock://hedral-data.db' });

    const s = store.getState();
    expect(s.status).toBe('error');
    expect(s.error).toBe('boom');
  });
});


