import { describe, expect, it } from 'vitest';

import { buildLayersIndex } from '../src/components/Sidebars/LeftSidebar/layers-index';
import type { HedralDbEntityRow } from '../src/types/db';

function row(overrides: Partial<HedralDbEntityRow>): HedralDbEntityRow {
  return {
    id: overrides.id ?? 'hash',
    applicationId: overrides.applicationId ?? 'app',
    projectId: overrides.projectId ?? 'p1',
    modelId: overrides.modelId ?? 'default',
    type: overrides.type ?? null,
    jsonData: overrides.jsonData ?? '{"id":"hash","appId":"app","projId":"p1","uc":[],"cs":{},"tags":[]}',
    createdAt: overrides.createdAt ?? '2026-02-04T00:00:00Z',
    isActive: overrides.isActive ?? true,
  };
}

describe('buildLayersIndex', () => {
  it('extracts levels via LevelDefinitionComponent and associates entities via *LevelDependency components', () => {
    const levelAppId = 'level-1';

    const entitiesByApplicationId: Record<string, HedralDbEntityRow> = {
      [levelAppId]: row({
        id: 'lvlhash',
        applicationId: levelAppId,
        type: 'Level',
        jsonData: JSON.stringify({
          id: 'lvlhash',
          appId: levelAppId,
          projId: 'p1',
          uc: [
            {
              _t: 'Hedral.EntityCore.Components.Setout.LevelDefinitionComponent',
              d: { entityTypeName: 'Level', levelId: 'L1', levelName: 'Level 1', levelSortIndex: 1, elevation: 0 },
            },
          ],
          cs: {},
          tags: [],
        }),
      }),

      e1: row({
        id: 'e1hash',
        applicationId: 'e1',
        type: 'Beam',
        jsonData: JSON.stringify({
          id: 'e1hash',
          appId: 'e1',
          projId: 'p1',
          uc: [
            { _t: 'Hedral.EntityCore.Components.Setout.StartLevelDependency', d: { startLevelEntityId: levelAppId } },
            { _t: 'Hedral.EntityCore.Components.Visualization.DisplayValueComponent', d: { geometry: [{ type: 1, color: '#fff', opacity: 1, materialType: 0, mesh: { vertices: [], faces: [] } }] } },
            { _t: 'Any.NameComponent', d: { name: 'Beam A' } },
          ],
          cs: {},
          tags: [],
        }),
      }),
    };

    const idx = buildLayersIndex(entitiesByApplicationId);
    expect(idx.levels).toHaveLength(1);
    expect(idx.levels[0].applicationId).toBe(levelAppId);
    expect(idx.levels[0].name).toBe('Level 1');

    // Level rows are not returned as entities to render
    expect(idx.entities.map((e) => e.applicationId)).toEqual(['e1']);
    expect(idx.entitiesByApplicationId.e1.name).toBe('Beam A');
    expect(idx.entitiesByApplicationId.e1.levelIds).toEqual([levelAppId]);

    expect(idx.byLevel[levelAppId]).toEqual(['e1']);
    expect(idx.byType.Beam).toEqual(['e1']);
    expect(idx.byLevelType[`${levelAppId}::Beam`]).toEqual(['e1']);
  });

  it('excludes ProjectSettings, Report, Site, and GridLine from the visibility tree', () => {
    const entitiesByApplicationId: Record<string, HedralDbEntityRow> = {
      ps1: row({ applicationId: 'ps1', type: 'ProjectSettings' }),
      r1: row({ applicationId: 'r1', type: 'Report' }),
      s1: row({ applicationId: 's1', type: 'Site' }),
      g1: row({ applicationId: 'g1', type: 'GridLine' }),
      beam1: row({
        applicationId: 'beam1',
        type: 'Beam',
        jsonData: JSON.stringify({
          id: 'h',
          appId: 'beam1',
          projId: 'p1',
          uc: [
            { _t: 'Hedral.EntityCore.Components.Visualization.DisplayValueComponent', d: { geometry: [{ type: 1, color: '#fff', opacity: 1, materialType: 0, mesh: { vertices: [], faces: [] } }] } },
            { _t: 'Any', d: { name: 'Beam 1' } },
          ],
          cs: {},
          tags: [],
        }),
      }),
    };

    const idx = buildLayersIndex(entitiesByApplicationId);
    expect(idx.entities.map((e) => e.applicationId)).toEqual(['beam1']);
    expect(idx.typeIds).toEqual(['Beam']);
  });

  it('only includes entities with a DisplayValueComponent (and non-empty geometry)', () => {
    const entitiesByApplicationId: Record<string, HedralDbEntityRow> = {
      noDv: row({
        applicationId: 'noDv',
        type: 'Beam',
        jsonData: JSON.stringify({ id: 'h1', appId: 'noDv', projId: 'p1', uc: [{ _t: 'Any', d: { name: 'No DV' } }], cs: {}, tags: [] }),
      }),
      dvEmpty: row({
        applicationId: 'dvEmpty',
        type: 'Beam',
        jsonData: JSON.stringify({
          id: 'h2',
          appId: 'dvEmpty',
          projId: 'p1',
          uc: [{ _t: 'Hedral.EntityCore.Components.Visualization.DisplayValueComponent', d: { geometry: [] } }],
          cs: {},
          tags: [],
        }),
      }),
      dvOk: row({
        applicationId: 'dvOk',
        type: 'Beam',
        jsonData: JSON.stringify({
          id: 'h3',
          appId: 'dvOk',
          projId: 'p1',
          uc: [{ _t: 'Hedral.EntityCore.Components.Visualization.DisplayValueComponent', d: { geometry: [{ type: 1, color: '#fff', opacity: 1, materialType: 0 }] } }],
          cs: {},
          tags: [],
        }),
      }),
    };

    const idx = buildLayersIndex(entitiesByApplicationId);
    expect(idx.entities.map((e) => e.applicationId)).toEqual(['dvOk']);
  });
});


