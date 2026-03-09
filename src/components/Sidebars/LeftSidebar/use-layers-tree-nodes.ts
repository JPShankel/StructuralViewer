import { useCallback, useEffect, useMemo, useState } from 'react';
import type { LayersIndex } from './layers-index';
import { buildLayerNodes, ORPHANED_MODEL_KEY } from './layers-tab.util';
import type { ScrollNode } from './layers-tab.types';

export interface UseLayersTreeNodesParams {
  models: { id: string; name: string }[];
  indexByModel: Record<string, LayersIndex> | null;
  arrangement: string;
  expanded: Record<string, boolean>;
  hasOrphaned: boolean;
}

function getUnassignedForIndex(idx: LayersIndex) {
  if (idx.levels.length === 0) {
    return { unassignedIds: [] as string[], unassignedByType: new Map<string, string[]>() };
  }
  const levelIdSet = new Set(idx.levels.map((l) => l.applicationId));
  const unassignedIds = idx.entities
    .filter((e) => !e.levelIds.some((id) => levelIdSet.has(id)))
    .map((e) => e.applicationId);
  const unassignedByType = new Map<string, string[]>();
  for (const id of unassignedIds) {
    const e = idx.entitiesByApplicationId[id];
    if (!e) continue;
    const arr = unassignedByType.get(e.typeId) ?? [];
    arr.push(id);
    unassignedByType.set(e.typeId, arr);
  }
  for (const [, arr] of unassignedByType) {
    arr.sort((a, b) =>
      (idx.entitiesByApplicationId[a]?.name ?? '').localeCompare(
        idx.entitiesByApplicationId[b]?.name ?? ''
      )
    );
  }
  return { unassignedIds, unassignedByType };
}

export function useLayersTreeNodes({
  models,
  indexByModel,
  arrangement,
  expanded,
  hasOrphaned,
}: UseLayersTreeNodesParams): {
  flatScrollNodes: ScrollNode[];
  modelOpen: Record<string, boolean>;
  setModelOpenById: (modelId: string, open: boolean) => void;
  setSectionOpenById: (sectionKey: string, open: boolean) => void;
} {
  const [modelOpen, setModelOpen] = useState<Record<string, boolean>>(() => ({}));
  const [sectionOpen, setSectionOpen] = useState<Record<string, boolean>>(() => ({}));

  const setModelOpenById = useCallback((modelId: string, open: boolean) => {
    setModelOpen((prev) => ({ ...prev, [modelId]: open }));
  }, []);

  const setSectionOpenById = useCallback((sectionKey: string, open: boolean) => {
    setSectionOpen((prev) => ({ ...prev, [sectionKey]: open }));
  }, []);

  useEffect(() => {
    if (models.length === 0) return;
    setModelOpen((prev) => {
      const next = { ...prev };
      for (const m of models) {
        if (!(m.id in next)) next[m.id] = true;
      }
      return next;
    });
    setSectionOpen((prev) => {
      const next = { ...prev };
      for (const m of models) {
        const key = `${m.id}:analytical`;
        if (!(key in next)) next[key] = false;
      }
      return next;
    });
  }, [models]);

  useEffect(() => {
    if (!hasOrphaned) return;
    setModelOpen((prev) => {
      if (ORPHANED_MODEL_KEY in prev) return prev;
      return { ...prev, [ORPHANED_MODEL_KEY]: true };
    });
    setSectionOpen((prev) => {
      const key = `${ORPHANED_MODEL_KEY}:analytical`;
      if (key in prev) return prev;
      return { ...prev, [key]: false };
    });
  }, [hasOrphaned]);

  const flatScrollNodes = useMemo(
    () =>
      buildLayerNodes({
        models,
        indexByModel,
        modelOpen,
        sectionOpen,
        arrangement,
        expanded,
        getUnassignedForIndex,
        hasOrphaned,
      }),
    [models, indexByModel, modelOpen, sectionOpen, arrangement, expanded, hasOrphaned]
  );

  return { flatScrollNodes, modelOpen, setModelOpenById, setSectionOpenById };
}
