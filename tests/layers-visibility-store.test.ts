import { beforeEach, describe, expect, it } from 'vitest';

import { useLayersVisibilityStore } from '../src/stores/layers-visibility-store';

describe('layers-visibility-store', () => {
  beforeEach(() => {
    useLayersVisibilityStore.setState(
      {
        arrangement: 'by-level',
        entityVisibility: {},
        expanded: {},
        setArrangement: useLayersVisibilityStore.getState().setArrangement,
        syncEntities: useLayersVisibilityStore.getState().syncEntities,
        setEntitiesVisible: useLayersVisibilityStore.getState().setEntitiesVisible,
        toggleEntityVisible: useLayersVisibilityStore.getState().toggleEntityVisible,
        setExpanded: useLayersVisibilityStore.getState().setExpanded,
        toggleExpanded: useLayersVisibilityStore.getState().toggleExpanded,
        showAll: useLayersVisibilityStore.getState().showAll,
      },
      true
    );
  });

  it('syncEntities defaults new entities to visible and prunes removed ones', () => {
    const s = useLayersVisibilityStore.getState();
    s.syncEntities(['a', 'b', 'c']);
    expect(useLayersVisibilityStore.getState().entityVisibility).toEqual({ a: true, b: true, c: true });

    s.setEntitiesVisible(['b'], false);
    expect(useLayersVisibilityStore.getState().entityVisibility.b).toBe(false);

    s.syncEntities(['b', 'c', 'd']);
    expect(useLayersVisibilityStore.getState().entityVisibility).toEqual({ b: false, c: true, d: true });
  });

  it('toggleEntityVisible flips visibility (default true)', () => {
    useLayersVisibilityStore.getState().syncEntities(['x']);
    expect(useLayersVisibilityStore.getState().entityVisibility.x).toBe(true);

    useLayersVisibilityStore.getState().toggleEntityVisible('x');
    expect(useLayersVisibilityStore.getState().entityVisibility.x).toBe(false);

    useLayersVisibilityStore.getState().toggleEntityVisible('x');
    expect(useLayersVisibilityStore.getState().entityVisibility.x).toBe(true);
  });

  it('showAll sets all known entities to visible', () => {
    const s = useLayersVisibilityStore.getState();
    s.syncEntities(['a', 'b']);
    s.setEntitiesVisible(['a'], false);
    s.showAll();
    expect(useLayersVisibilityStore.getState().entityVisibility).toEqual({ a: true, b: true });
  });
});


