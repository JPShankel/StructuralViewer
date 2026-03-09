import { create } from 'zustand';

export type LayersTreeArrangement = 'by-level' | 'by-entity-type';

/** Per-viewport entity visibility: viewportId -> entity applicationId -> visible. */
export type EntityVisibilityByViewport = Record<string, Record<string, boolean>>;

export interface LayersVisibilityState {
  arrangement: LayersTreeArrangement;

  /** Per-viewport, per-entity visibility. Keys: viewport id, then ECS entity applicationId. Map is mutated in place; subscribe to visibilityVersionByViewport to react to changes. */
  entityVisibilityByViewport: EntityVisibilityByViewport;

  /** Incremented whenever entityVisibilityByViewport for that viewport changes. Subscribe to this to re-render without depending on the map reference. */
  visibilityVersionByViewport: Record<string, number>;

  /** Expand/collapse state for group nodes (levels/types) */
  expanded: Record<string, boolean>;

  setArrangement: (arrangement: LayersTreeArrangement) => void;

  /** Ensure entities exist in the visibility map for the given viewport. New entities default to visible unless in defaultHiddenIds. Prunes removed entities for that viewport. */
  syncEntities: (viewportId: string, applicationIds: string[], defaultHiddenIds?: Set<string>) => void;

  setEntitiesVisible: (viewportId: string, applicationIds: string[], visible: boolean) => void;
  toggleEntityVisible: (viewportId: string, applicationId: string) => void;

  /** Replace the full entity visibility map for a viewport (e.g. when applying a saved view). */
  setViewportEntityVisibility: (viewportId: string, visibility: Record<string, boolean>) => void;

  setExpanded: (groupKey: string, expanded: boolean) => void;
  toggleExpanded: (groupKey: string) => void;

  /** Set all entities in the given viewport to visible. */
  showAll: (viewportId: string) => void;

  /** Remove viewport entry when a viewport tab is closed. */
  clearViewportVisibility: (viewportId: string) => void;
}

function bumpVisibilityVersion(
  s: LayersVisibilityState,
  viewportId: string
): Partial<LayersVisibilityState> {
  return {
    visibilityVersionByViewport: {
      ...s.visibilityVersionByViewport,
      [viewportId]: (s.visibilityVersionByViewport[viewportId] ?? 0) + 1,
    },
  };
}

export const useLayersVisibilityStore = create<LayersVisibilityState>((set) => ({
  arrangement: 'by-level',
  entityVisibilityByViewport: {},
  visibilityVersionByViewport: {},
  expanded: {},

  setArrangement: (arrangement) => set({ arrangement }),

  syncEntities: (viewportId, applicationIds, defaultHiddenIds) =>
    set((s) => {
      const ids = new Set(applicationIds);
      let map = s.entityVisibilityByViewport[viewportId];

      if (!map) {
        map = {};
        for (const id of applicationIds) {
          map[id] = defaultHiddenIds?.has(id) ? false : true;
        }
        return {
          ...s,
          entityVisibilityByViewport: {
            ...s.entityVisibilityByViewport,
            [viewportId]: map,
          },
          ...bumpVisibilityVersion(s, viewportId),
        };
      }

      let changed = false;
      for (const id of Object.keys(map)) {
        if (!ids.has(id)) {
          delete map[id];
          changed = true;
        }
      }
      for (const id of applicationIds) {
        if (!(id in map)) {
          map[id] = defaultHiddenIds?.has(id) ? false : true;
          changed = true;
        }
      }
      if (!changed) return s;
      return { ...s, ...bumpVisibilityVersion(s, viewportId) };
    }),

  setEntitiesVisible: (viewportId, applicationIds, visible) =>
    set((s) => {
      if (applicationIds.length === 0) return s;
      const map = s.entityVisibilityByViewport[viewportId];

      if (!map) {
        const next: Record<string, boolean> = {};
        for (const id of applicationIds) next[id] = visible;
        return {
          ...s,
          entityVisibilityByViewport: {
            ...s.entityVisibilityByViewport,
            [viewportId]: next,
          },
          ...bumpVisibilityVersion(s, viewportId),
        };
      }

      for (const id of applicationIds) map[id] = visible;
      return { ...s, ...bumpVisibilityVersion(s, viewportId) };
    }),

  toggleEntityVisible: (viewportId, applicationId) =>
    set((s) => {
      const map = s.entityVisibilityByViewport[viewportId];

      if (!map) {
        const next = { [applicationId]: true };
        return {
          ...s,
          entityVisibilityByViewport: {
            ...s.entityVisibilityByViewport,
            [viewportId]: next,
          },
          ...bumpVisibilityVersion(s, viewportId),
        };
      }

      const prev = map[applicationId];
      map[applicationId] = !(prev ?? true);
      return { ...s, ...bumpVisibilityVersion(s, viewportId) };
    }),

  setViewportEntityVisibility: (viewportId, visibility) =>
    set((s) => ({
      ...s,
      entityVisibilityByViewport: {
        ...s.entityVisibilityByViewport,
        [viewportId]: { ...visibility },
      },
      ...bumpVisibilityVersion(s, viewportId),
    })),

  setExpanded: (groupKey, expanded) => set((s) => ({ ...s, expanded: { ...s.expanded, [groupKey]: expanded } })),
  toggleExpanded: (groupKey) =>
    set((s) => ({ ...s, expanded: { ...s.expanded, [groupKey]: !(s.expanded[groupKey] ?? false) } })),

  showAll: (viewportId) =>
    set((s) => {
      const viewportMap = s.entityVisibilityByViewport[viewportId];
      if (!viewportMap) return s;
      for (const id of Object.keys(viewportMap)) viewportMap[id] = true;
      return { ...s, ...bumpVisibilityVersion(s, viewportId) };
    }),

  clearViewportVisibility: (viewportId) =>
    set((s) => {
      if (!Object.prototype.hasOwnProperty.call(s.entityVisibilityByViewport, viewportId)) return s;
      const { [viewportId]: _removed, ...rest } = s.entityVisibilityByViewport;
      const { [viewportId]: _vRemoved, ...versionRest } = s.visibilityVersionByViewport;
      return {
        ...s,
        entityVisibilityByViewport: rest,
        visibilityVersionByViewport: versionRest,
      };
    }),
}));

