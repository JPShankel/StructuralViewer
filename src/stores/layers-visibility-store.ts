import { create } from 'zustand';

export type LayersTreeArrangement = 'by-level' | 'by-entity-type';

export interface LayersVisibilityState {
  arrangement: LayersTreeArrangement;

  /** Per-entity visibility keyed by ECS entity `applicationId` */
  entityVisibility: Record<string, boolean>;

  /** Expand/collapse state for group nodes (levels/types) */
  expanded: Record<string, boolean>;

  setArrangement: (arrangement: LayersTreeArrangement) => void;

  /** Ensure entities exist in the visibility map (defaults to visible). Also prunes removed entities. */
  syncEntities: (applicationIds: string[]) => void;

  setEntitiesVisible: (applicationIds: string[], visible: boolean) => void;
  toggleEntityVisible: (applicationId: string) => void;

  setExpanded: (groupKey: string, expanded: boolean) => void;
  toggleExpanded: (groupKey: string) => void;

  showAll: () => void;
}

export const useLayersVisibilityStore = create<LayersVisibilityState>((set, get) => ({
  arrangement: 'by-level',
  entityVisibility: {},
  expanded: {},

  setArrangement: (arrangement) => set({ arrangement }),

  syncEntities: (applicationIds) =>
    set((s) => {
      const next: Record<string, boolean> = {};
      const ids = new Set(applicationIds);

      // Keep existing values for entities that still exist
      for (const [id, v] of Object.entries(s.entityVisibility)) {
        if (ids.has(id)) next[id] = v;
      }

      // Add missing entities as visible by default
      for (const id of applicationIds) {
        if (!(id in next)) next[id] = true;
      }

      // Avoid useless state updates
      const sameLen = Object.keys(next).length === Object.keys(s.entityVisibility).length;
      if (sameLen) {
        let allSame = true;
        for (const id of applicationIds) {
          if (s.entityVisibility[id] !== next[id]) {
            allSame = false;
            break;
          }
        }
        if (allSame) return s;
      }

      return { ...s, entityVisibility: next };
    }),

  setEntitiesVisible: (applicationIds, visible) =>
    set((s) => {
      if (applicationIds.length === 0) return s;
      const next = { ...s.entityVisibility };
      for (const id of applicationIds) next[id] = visible;
      return { ...s, entityVisibility: next };
    }),

  toggleEntityVisible: (applicationId) =>
    set((s) => {
      const prev = s.entityVisibility[applicationId];
      const next = { ...s.entityVisibility, [applicationId]: !(prev ?? true) };
      return { ...s, entityVisibility: next };
    }),

  setExpanded: (groupKey, expanded) => set((s) => ({ ...s, expanded: { ...s.expanded, [groupKey]: expanded } })),
  toggleExpanded: (groupKey) =>
    set((s) => ({ ...s, expanded: { ...s.expanded, [groupKey]: !(s.expanded[groupKey] ?? true) } })),

  showAll: () =>
    set((s) => {
      const next: Record<string, boolean> = {};
      for (const id of Object.keys(s.entityVisibility)) next[id] = true;
      return { ...s, entityVisibility: next };
    }),
}));


