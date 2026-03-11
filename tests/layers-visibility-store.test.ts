import { beforeEach, describe, expect, it } from 'vitest';

import { useLayersVisibilityStore } from '../src/stores/layers-visibility-store';

const VIEWPORT = 'default';

describe('layers-visibility-store', () => {
  beforeEach(() => {
    useLayersVisibilityStore.setState(
      {
        arrangement: 'by-level',
        entityVisibilityByViewport: {},
        visibilityVersionByViewport: {},
        expanded: {},
        setArrangement: useLayersVisibilityStore.getState().setArrangement,
        syncEntities: useLayersVisibilityStore.getState().syncEntities,
        setEntitiesVisible: useLayersVisibilityStore.getState().setEntitiesVisible,
        toggleEntityVisible: useLayersVisibilityStore.getState().toggleEntityVisible,
        setViewportEntityVisibility: useLayersVisibilityStore.getState().setViewportEntityVisibility,
        setExpanded: useLayersVisibilityStore.getState().setExpanded,
        toggleExpanded: useLayersVisibilityStore.getState().toggleExpanded,
        showAll: useLayersVisibilityStore.getState().showAll,
        clearViewportVisibility: useLayersVisibilityStore.getState().clearViewportVisibility,
      },
      true
    );
  });

  it('syncEntities defaults new entities to visible and prunes removed ones', () => {
    const s = useLayersVisibilityStore.getState();
    s.syncEntities(VIEWPORT, ['a', 'b', 'c']);
    expect(useLayersVisibilityStore.getState().entityVisibilityByViewport[VIEWPORT]).toEqual({ a: true, b: true, c: true });

    s.setEntitiesVisible(VIEWPORT, ['b'], false);
    expect(useLayersVisibilityStore.getState().entityVisibilityByViewport[VIEWPORT].b).toBe(false);

    s.syncEntities(VIEWPORT, ['b', 'c', 'd']);
    expect(useLayersVisibilityStore.getState().entityVisibilityByViewport[VIEWPORT]).toEqual({ b: false, c: true, d: true });
  });

  it('toggleEntityVisible flips visibility (default true)', () => {
    useLayersVisibilityStore.getState().syncEntities(VIEWPORT, ['x']);
    expect(useLayersVisibilityStore.getState().entityVisibilityByViewport[VIEWPORT].x).toBe(true);

    useLayersVisibilityStore.getState().toggleEntityVisible(VIEWPORT, 'x');
    expect(useLayersVisibilityStore.getState().entityVisibilityByViewport[VIEWPORT].x).toBe(false);

    useLayersVisibilityStore.getState().toggleEntityVisible(VIEWPORT, 'x');
    expect(useLayersVisibilityStore.getState().entityVisibilityByViewport[VIEWPORT].x).toBe(true);
  });

  it('showAll sets all known entities to visible', () => {
    const s = useLayersVisibilityStore.getState();
    s.syncEntities(VIEWPORT, ['a', 'b']);
    s.setEntitiesVisible(VIEWPORT, ['a'], false);
    s.showAll(VIEWPORT);
    expect(useLayersVisibilityStore.getState().entityVisibilityByViewport[VIEWPORT]).toEqual({ a: true, b: true });
  });

  it('clearViewportVisibility removes viewport entry when tab is closed', () => {
    const s = useLayersVisibilityStore.getState();
    s.syncEntities('t1', ['a', 'b']);
    s.syncEntities('t2', ['a', 'b']);
    expect(Object.keys(useLayersVisibilityStore.getState().entityVisibilityByViewport)).toEqual(['t1', 't2']);

    s.clearViewportVisibility('t2');
    expect(Object.keys(useLayersVisibilityStore.getState().entityVisibilityByViewport)).toEqual(['t1']);

    s.clearViewportVisibility('t1');
    expect(useLayersVisibilityStore.getState().entityVisibilityByViewport).toEqual({});
  });
});


