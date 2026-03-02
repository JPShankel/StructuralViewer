import { describe, expect, it } from 'vitest';

import { createSelectionStore } from '../src/stores/selection-store';

describe('selection-store', () => {
  it('tracks hovered and clears it only when the meshKey matches', () => {
    const store = createSelectionStore();

    expect(store.getState().hovered).toBeNull();

    store.getState().setHovered({ applicationId: 'a1', meshKey: 'a1:0' });
    expect(store.getState().hovered).toEqual({ applicationId: 'a1', meshKey: 'a1:0' });

    // Non-matching key should not clear
    store.getState().clearHoveredIfMatches('a1:999');
    expect(store.getState().hovered).toEqual({ applicationId: 'a1', meshKey: 'a1:0' });

    // Matching key clears
    store.getState().clearHoveredIfMatches('a1:0');
    expect(store.getState().hovered).toBeNull();
  });

  it('tracks hoveredSource (viewport by default, sidebar when passed)', () => {
    const store = createSelectionStore();

    expect(store.getState().hoveredSource).toBeNull();

    store.getState().setHovered({ applicationId: 'a1', meshKey: 'a1:0' });
    expect(store.getState().hoveredSource).toBe('viewport');

    store.getState().setHovered({ applicationId: 'a2', meshKey: 'a2:0' }, 'sidebar');
    expect(store.getState().hoveredSource).toBe('sidebar');

    store.getState().setHovered(null);
    expect(store.getState().hoveredSource).toBeNull();
  });

  it('tracks selected and clears it', () => {
    const store = createSelectionStore();

    expect(store.getState().selected).toBeNull();

    store.getState().setSelected({ applicationId: 'a2', meshKey: 'a2:3' });
    expect(store.getState().selected).toEqual({ applicationId: 'a2', meshKey: 'a2:3' });

    store.getState().clearSelected();
    expect(store.getState().selected).toBeNull();
  });
});


