import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createEcsStore } from '../src/stores/ecs-store';

// Mock the sqlite layer so this test is stable in Node (no sql.js wasm / Vite asset URL issues).
vi.mock('../src/core/loaders/ecs-db', () => {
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
    queryEntitiesByProjectId: vi.fn((_db: any, projectId: string) => {
      if (projectId !== 'p1') return [];
      return [
        {
          id: 'hash-1',
          applicationId: 'a1',
          projectId: 'p1',
          type: 'Beam',
          jsonData: '{"id":"hash-1"}',
          createdAt: '2026-02-04T00:00:00Z',
          isActive: true,
        },
        {
          id: 'hash-2',
          applicationId: 'a2',
          projectId: 'p1',
          type: 'Column',
          jsonData: '{"id":"hash-2"}',
          createdAt: '2026-02-04T00:00:00Z',
          isActive: true,
        },
        {
          id: 'hash-3',
          applicationId: 'a3',
          projectId: 'p1',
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
  beforeEach(() => {
    vi.clearAllMocks();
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


