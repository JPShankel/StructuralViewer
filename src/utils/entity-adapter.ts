/**
 * Adapter from HedralDbEntityRow (jsonData string) to inspector entity shape.
 * Exposes componentNames and getComponent so Viewer 1 inspector component renderers work unchanged.
 * Supports both Viewer 1 format (Components object) and ECS serialized format (uc array + cs map).
 */

import type { HedralDbEntityRow } from '@/types/db';
import type { EcsSerializedComponent } from '@/types/ecs';

export interface InspectorEntity {
  readonly id: string;
  readonly applicationId: string;
  readonly componentNames: string[];
  getComponent<T = unknown>(componentName: string): T | undefined;
  readonly jsonData: string;
}

type ParsedPayload = Record<string, unknown>;

function getSerializedType(c: EcsSerializedComponent | ParsedPayload): string | undefined {
  const t =
    (c as EcsSerializedComponent)._t ??
    (c as Record<string, unknown>)._T ??
    (c as Record<string, unknown>).t ??
    (c as Record<string, unknown>).T;
  return typeof t === 'string' ? t : undefined;
}

function getSerializedData(c: EcsSerializedComponent | ParsedPayload): unknown {
  const d = (c as EcsSerializedComponent).d ?? (c as Record<string, unknown>).D;
  return d;
}

function typeMatches(type: string, componentName: string): boolean {
  if (type === componentName) return true;
  if (type.endsWith('.' + componentName)) return true;
  return false;
}

/**
 * Parse entity JSON into a uniform shape: component type name -> data object.
 * Supports:
 * - Viewer 1: parsed.Components / parsed.components (Record<string, unknown>)
 * - ECS serialized: parsed.uc (array of { _t, d }) and parsed.cs (Record<string, EcsSerializedComponent[]>)
 */
function parseComponents(jsonData: string): { componentNames: string[]; getData: (name: string) => unknown } {
  try {
    const parsed = JSON.parse(jsonData) as Record<string, unknown>;

    // Viewer 1 format: flat Components object
    const legacyComponents = parsed?.Components ?? parsed?.components;
    if (typeof legacyComponents === 'object' && legacyComponents !== null) {
      const components = legacyComponents as Record<string, unknown>;
      const names = Object.keys(components);
      return {
        componentNames: names,
        getData: (name: string) => components[name],
      };
    }

    // ECS serialized format: uc (unique components) + cs (component sets)
    const uc = (parsed?.uc ?? parsed?.Uc) as (EcsSerializedComponent | ParsedPayload)[] | undefined;
    const cs = (parsed?.cs ?? parsed?.Cs) as Record<string, (EcsSerializedComponent | ParsedPayload)[]> | undefined;

    const nameSet = new Set<string>();

    if (Array.isArray(uc)) {
      for (const c of uc) {
        const t = getSerializedType(c);
        if (t) nameSet.add(t);
      }
    }
    if (typeof cs === 'object' && cs !== null) {
      for (const key of Object.keys(cs)) nameSet.add(key);
    }

    const componentNames = Array.from(nameSet);

    const getData = (componentName: string): unknown => {
      if (Array.isArray(uc)) {
        for (const c of uc) {
          const t = getSerializedType(c);
          if (t && typeMatches(t, componentName)) return getSerializedData(c);
        }
      }
      if (typeof cs === 'object' && cs !== null) {
        const set = cs[componentName];
        if (Array.isArray(set) && set.length > 0) {
          const indexed: Record<string, unknown> = {};
          set.forEach((c, i) => {
            indexed[String(i)] = getSerializedData(c);
          });
          return indexed;
        }
        for (const key of Object.keys(cs)) {
          if (typeMatches(key, componentName)) {
            const set = cs[key];
            if (Array.isArray(set) && set.length > 0) {
              const indexed: Record<string, unknown> = {};
              set.forEach((c, i) => {
                indexed[String(i)] = getSerializedData(c);
              });
              return indexed;
            }
          }
        }
      }
      return undefined;
    };

    return { componentNames, getData };
  } catch {
    return {
      componentNames: [],
      getData: () => undefined,
    };
  }
}

/**
 * Build an InspectorEntity from a DB row so the inspector panel can use the same
 * component renderers (componentNames, getComponent) as Viewer 1.
 */
export function rowToInspectorEntity(row: HedralDbEntityRow): InspectorEntity {
  const { componentNames, getData } = parseComponents(row.jsonData);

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
      return getData(componentName) as T | undefined;
    },
    get jsonData() {
      return row.jsonData;
    },
  };
}
