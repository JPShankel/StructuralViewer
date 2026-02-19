/**
 * Adapter from HedralDbEntityRow (jsonData string) to inspector entity shape.
 * Exposes componentNames and getComponent so Viewer 1 inspector component renderers work unchanged.
 */

import type { HedralDbEntityRow } from '@/types/db';

export interface InspectorEntity {
  readonly id: string;
  readonly applicationId: string;
  readonly componentNames: string[];
  getComponent<T = unknown>(componentName: string): T | undefined;
  readonly jsonData: string;
}

function parseComponents(jsonData: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(jsonData) as Record<string, unknown>;
    const components = parsed?.Components ?? parsed?.components;
    if (typeof components !== 'object' || components === null) return {};
    return components as Record<string, unknown>;
  } catch {
    return {};
  }
}

/**
 * Build an InspectorEntity from a DB row so the inspector panel can use the same
 * component renderers (componentNames, getComponent) as Viewer 1.
 */
export function rowToInspectorEntity(row: HedralDbEntityRow): InspectorEntity {
  const components = parseComponents(row.jsonData);
  const componentNames = Object.keys(components);

  return {
    get id() {
      return row.id;
    },
    get applicationId() {
      return row.applicationId;
    },
    get componentNames() {
      return componentNames;
    },
    getComponent<T = unknown>(componentName: string): T | undefined {
      const c = components[componentName];
      return c as T | undefined;
    },
    get jsonData() {
      return row.jsonData;
    },
  };
}
