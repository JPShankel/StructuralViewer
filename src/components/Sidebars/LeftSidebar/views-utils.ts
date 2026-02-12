/**
 * Derive view list from entity map. Persistence format will be defined later.
 */

import type { HedralDbEntityRow } from '@/types/db';

export interface ViewRow {
  id: string;
  name: string;
  optionsJson: string;
  lastModified?: string;
}

export function getViewsFromEntities(_entitiesByApplicationId: Record<string, HedralDbEntityRow>): ViewRow[] {
  return [];
}
