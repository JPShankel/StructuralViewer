import { create } from 'zustand';

export type LayersTreeArrangement = 'by-level' | 'by-entity-type';

/** Per-viewport entity visibility: viewportId -> entity applicationId -> visible. */
export type EntityVisibilityByViewport = Record<string, Record<string, boolean>>;

export interface LayersVisibilityState {
  arrangement: LayersTreeArrangement;

  /** Per-viewport, per-entity visibility. Keys: viewport id, then ECS entity applicationId. */
  entityVisibilityByViewport: EntityVisibilityByViewport;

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

export const useLayersVisibilityStore = create<LayersVisibilityState>((set) => ({
  arrangement: 'by-level',
  entityVisibilityByViewport: {},
  expanded: {},

  setArrangement: (arrangement) => set({ arrangement }),

  syncEntities: (viewportId, applicationIds, defaultHiddenIds) =>
    set((s) => {
      const viewportMap = s.entityVisibilityByViewport[viewportId] ?? {};
      const next: Record<string, boolean> = {};
      const ids = new Set(applicationIds);

      for (const [id, v] of Object.entries(viewportMap)) {
        if (ids.has(id)) next[id] = v;
      }

      for (const id of applicationIds) {
        if (!(id in next)) next[id] = defaultHiddenIds?.has(id) ? false : true;
      }

      const prevMap = s.entityVisibilityByViewport[viewportId];
      const sameLen = Object.keys(next).length === (prevMap ? Object.keys(prevMap).length : 0);
      if (sameLen && prevMap) {
        let allSame = true;
        for (const id of applicationIds) {
          if (prevMap[id] !== next[id]) {
            allSame = false;
            break;
          }
        }
        if (allSame) return s;
      }

      return {
        ...s,
        entityVisibilityByViewport: {
          ...s.entityVisibilityByViewport,
          [viewportId]: next,
        },
      };
    }),

  setEntitiesVisible: (viewportId, applicationIds, visible) =>
    set((s) => {
      if (applicationIds.length === 0) return s;
      const viewportMap = s.entityVisibilityByViewport[viewportId] ?? {};
      const next = { ...viewportMap };
      for (const id of applicationIds) next[id] = visible;
      return {
        ...s,
        entityVisibilityByViewport: {
          ...s.entityVisibilityByViewport,
          [viewportId]: next,
        },
      };
    }),

  toggleEntityVisible: (viewportId, applicationId) =>
    set((s) => {
      const viewportMap = s.entityVisibilityByViewport[viewportId] ?? {};
      const prev = viewportMap[applicationId];
      const next = { ...viewportMap, [applicationId]: !(prev ?? true) };
      return {
        ...s,
        entityVisibilityByViewport: {
          ...s.entityVisibilityByViewport,
          [viewportId]: next,
        },
      };
    }),

  setViewportEntityVisibility: (viewportId, visibility) =>
    set((s) => ({
      entityVisibilityByViewport: {
        ...s.entityVisibilityByViewport,
        [viewportId]: { ...visibility },
      },
    })),

  setExpanded: (groupKey, expanded) => set((s) => ({ ...s, expanded: { ...s.expanded, [groupKey]: expanded } })),
  toggleExpanded: (groupKey) =>
    set((s) => ({ ...s, expanded: { ...s.expanded, [groupKey]: !(s.expanded[groupKey] ?? false) } })),

  showAll: (viewportId) =>
    set((s) => {
      const viewportMap = s.entityVisibilityByViewport[viewportId];
      if (!viewportMap) return s;
      const next: Record<string, boolean> = {};
      for (const id of Object.keys(viewportMap)) next[id] = true;
      return {
        ...s,
        entityVisibilityByViewport: {
          ...s.entityVisibilityByViewport,
          [viewportId]: next,
        },
      };
    }),

  clearViewportVisibility: (viewportId) =>
    set((s) => {
      if (!Object.prototype.hasOwnProperty.call(s.entityVisibilityByViewport, viewportId)) return s;
      const { [viewportId]: _removed, ...rest } = s.entityVisibilityByViewport;
      return { ...s, entityVisibilityByViewport: rest };
    }),
}));

