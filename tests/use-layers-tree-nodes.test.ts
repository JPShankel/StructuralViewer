import { describe, expect, it } from 'vitest';
import { renderHook, act } from '@testing-library/react';

import { useLayersTreeNodes } from '../src/components/Sidebars/LeftSidebar/use-layers-tree-nodes';
import type { LayersIndex } from '../src/components/Sidebars/LeftSidebar/layers-index';
import { ORPHANED_MODEL_KEY } from '../src/components/Sidebars/LeftSidebar/layers-tab.util';

const defaultEntity = {
  applicationId: 'e1',
  typeId: 'Beam',
  name: 'Beam 1',
  levelIds: [] as string[],
  isPhysical: true,
  isAnalytical: false,
};

function makeIndex(overrides: Partial<LayersIndex> = {}): LayersIndex {
  return {
    levels: [],
    typeIds: ['Beam'],
    entities: [{ ...defaultEntity }],
    entitiesByApplicationId: {
      e1: { ...defaultEntity },
    },
    byLevel: {},
    byType: { Beam: ['e1'] },
    byLevelType: {},
    ...overrides,
  };
}

const defaultViewOptions = { physical: true, analytical: false };

describe('useLayersTreeNodes', () => {
  it('returns flatScrollNodes, modelOpen, and setModelOpenById', () => {
    const models = [{ id: 'm1', name: 'Model 1' }];
    const indexByModel: Record<string, LayersIndex> = {
      m1: makeIndex(),
    };
    const { result } = renderHook(() =>
      useLayersTreeNodes({
        models,
        indexByModel,
        arrangement: 'by-entity-type',
        expanded: {},
        hasOrphaned: false,
        viewOptions: defaultViewOptions,
      })
    );

    expect(result.current.flatScrollNodes).toBeDefined();
    expect(Array.isArray(result.current.flatScrollNodes)).toBe(true);
    expect(result.current.modelOpen).toBeDefined();
    expect(typeof result.current.setModelOpenById).toBe('function');
  });

  it('includes model-header, view-options, arrangement-selector, type or entity rows, model-actions', () => {
    const models = [{ id: 'm1', name: 'Model 1' }];
    const indexByModel: Record<string, LayersIndex> = {
      m1: makeIndex(),
    };
    const { result } = renderHook(() =>
      useLayersTreeNodes({
        models,
        indexByModel,
        arrangement: 'by-entity-type',
        expanded: {},
        hasOrphaned: false,
        viewOptions: defaultViewOptions,
      })
    );

    const types = result.current.flatScrollNodes.map((n) => n.type);
    expect(types).toContain('model-header');
    expect(types).toContain('view-options');
    expect(types).toContain('arrangement-selector');
    expect(types).toContain('model-actions');
    const hasContent =
      types.includes('type-group') || types.includes('entity-row');
    expect(hasContent).toBe(true);
  });

  it('syncs modelOpen with models (new models default open)', () => {
    const models = [{ id: 'm1', name: 'Model 1' }];
    const indexByModel: Record<string, LayersIndex> = {
      m1: makeIndex(),
    };
    const { result } = renderHook(() =>
      useLayersTreeNodes({
        models,
        indexByModel,
        arrangement: 'by-entity-type',
        expanded: {},
        hasOrphaned: false,
        viewOptions: defaultViewOptions,
      })
    );

    expect(result.current.modelOpen.m1).toBe(true);
  });

  it('setModelOpenById updates model open state', () => {
    const models = [{ id: 'm1', name: 'Model 1' }];
    const indexByModel: Record<string, LayersIndex> = {
      m1: makeIndex(),
    };
    const { result } = renderHook(() =>
      useLayersTreeNodes({
        models,
        indexByModel,
        arrangement: 'by-entity-type',
        expanded: {},
        hasOrphaned: false,
        viewOptions: defaultViewOptions,
      })
    );

    act(() => {
      result.current.setModelOpenById('m1', false);
    });

    expect(result.current.modelOpen.m1).toBe(false);
    expect(result.current.flatScrollNodes[0].type).toBe('model-header');
    expect((result.current.flatScrollNodes[0] as { open: boolean }).open).toBe(
      false
    );
  });

  it('returns empty flatScrollNodes when indexByModel is null', () => {
    const models = [{ id: 'm1', name: 'Model 1' }];
    const { result } = renderHook(() =>
      useLayersTreeNodes({
        models,
        indexByModel: null,
        arrangement: 'by-entity-type',
        expanded: {},
        hasOrphaned: false,
        viewOptions: defaultViewOptions,
      })
    );

    expect(result.current.flatScrollNodes).toEqual([]);
  });

  it('adds orphan section when hasOrphaned is true and index has orphaned key', () => {
    const models = [{ id: 'm1', name: 'Model 1' }];
    const     indexByModel: Record<string, LayersIndex> = {
      m1: makeIndex(),
      [ORPHANED_MODEL_KEY]: makeIndex({
        entities: [
          {
            applicationId: 'orphan1',
            typeId: 'Beam',
            name: 'Orphan',
            levelIds: [],
            isPhysical: true,
            isAnalytical: false,
          },
        ],
        entitiesByApplicationId: {
          orphan1: {
            applicationId: 'orphan1',
            typeId: 'Beam',
            name: 'Orphan',
            levelIds: [],
            isPhysical: true,
            isAnalytical: false,
          },
        },
        byType: { Beam: ['orphan1'] },
      }),
    };
    const { result } = renderHook(() =>
      useLayersTreeNodes({
        models,
        indexByModel,
        arrangement: 'by-entity-type',
        expanded: {},
        hasOrphaned: true,
        viewOptions: defaultViewOptions,
      })
    );

    const keys = result.current.flatScrollNodes.map((n) => n.key);
    const orphanHeader = result.current.flatScrollNodes.find(
      (n) => n.type === 'orphan-header'
    );
    expect(orphanHeader).toBeDefined();
    expect(result.current.modelOpen[ORPHANED_MODEL_KEY]).toBe(true);
  });
});
