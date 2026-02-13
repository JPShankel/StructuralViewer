/**
 * Derive view list from ECS entity map.
 * View entities have ViewOptionsComponent (name, optionsJson, lastModified) in their jsonData.
 */

import type { HedralDbEntityRow } from '@/types/db';

export interface ViewRow {
  id: string;
  name: string;
  optionsJson: string;
  lastModified?: string;
}

function parseViewOptionsFromJsonData(jsonData: string): { name: string; optionsJson: string; lastModified?: string } | null {
  try {
    const parsed = JSON.parse(jsonData) as Record<string, unknown>;
    const components = (parsed.Components ?? parsed.components) as Record<string, { name?: string; optionsJson?: string; lastModified?: string }> | undefined;
    if (!components) return null;
    const viewOpts = components.ViewOptionsComponent ?? components.viewOptionsComponent;
    if (!viewOpts || typeof viewOpts.name !== 'string' || typeof viewOpts.optionsJson !== 'string') return null;
    return {
      name: viewOpts.name,
      optionsJson: viewOpts.optionsJson,
      lastModified: typeof viewOpts.lastModified === 'string' ? viewOpts.lastModified : undefined,
    };
  } catch {
    return null;
  }
}

export function getViewsFromEntities(entitiesByApplicationId: Record<string, HedralDbEntityRow>): ViewRow[] {
  const views: ViewRow[] = [];
  for (const [applicationId, row] of Object.entries(entitiesByApplicationId)) {
    const opts = parseViewOptionsFromJsonData(row.jsonData);
    if (!opts) continue;
    views.push({
      id: applicationId,
      name: opts.name,
      optionsJson: opts.optionsJson,
      lastModified: opts.lastModified,
    });
  }
  return views;
}
