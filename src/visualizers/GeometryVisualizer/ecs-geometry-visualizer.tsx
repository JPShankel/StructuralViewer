import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

import { useEcsStore } from '@/contexts/ECSContext';
import { useViewOptionsStore } from '@/stores/view-options-store';
import type {
  EcsDisplayGeometryItemDb,
  EcsDisplayValueComponentDataDb,
  EcsSerializedComponent,
  EcsSerializedEntityJson,
} from '@/types/ecs';
import { buildBufferGeometryFromInlineMeshDb } from '@/runtime/three/ecs/display-value-geometry';

type VisualizedMesh = {
  key: string;
  geometry: THREE.BufferGeometry;
  color: string;
  opacity: number;
};

const PHYSICAL_TAG = 'Hedral.EntityCore.Engine.Core.PhysicalTag';

function safeParseEntityJson(raw: string): EcsSerializedEntityJson | null {
  try {
    return JSON.parse(raw) as EcsSerializedEntityJson;
  } catch {
    return null;
  }
}

function findUniqueComponent<TData = unknown>(
  parsed: EcsSerializedEntityJson,
  typeSuffix: string
): EcsSerializedComponent<string, TData> | null {
  const uc = parsed.uc;
  if (!Array.isArray(uc)) return null;
  for (const w of uc) {
    const t = (w as any)?._t;
    if (typeof t === 'string' && (t === typeSuffix || t.endsWith(typeSuffix) || t.includes(typeSuffix))) {
      return w as any;
    }
  }
  return null;
}

function isPhysicalEntity(parsed: EcsSerializedEntityJson): boolean {
  return Array.isArray(parsed.tags) && parsed.tags.includes(PHYSICAL_TAG);
}

function isAnalyticalEntity(parsed: EcsSerializedEntityJson): boolean {
  // No analytical entities in current DB, but support forward-compat:
  // - any Analytical* component/tag
  const hay = JSON.stringify(parsed.uc ?? []);
  if (hay.includes('Analytical')) return true;
  return (parsed.tags ?? []).some((t) => typeof t === 'string' && t.includes('Analytical'));
}

function extractDisplayValue(parsed: EcsSerializedEntityJson): EcsDisplayValueComponentDataDb | null {
  const w = findUniqueComponent<EcsDisplayValueComponentDataDb>(parsed, 'DisplayValueComponent');
  return w?.d ?? null;
}

function normalizeGeometryItem(item: EcsDisplayGeometryItemDb): {
  meshVertices?: number[];
  meshFaces?: number[];
  color: string;
  opacity: number;
} | null {
  if (!item) return null;
  const mesh = (item as any).mesh;
  const vertices = mesh?.vertices;
  const faces = mesh?.faces;
  if (!Array.isArray(vertices) || !Array.isArray(faces)) return null;
  return {
    meshVertices: vertices,
    meshFaces: faces,
    color: (item as any).color ?? '#9fb7ff',
    opacity: typeof (item as any).opacity === 'number' ? (item as any).opacity : 1,
  };
}

function makeMaterial(color: string, opacity: number) {
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    transparent: opacity < 1,
    opacity: Math.max(0, Math.min(1, opacity)),
    roughness: 0.6,
    metalness: 0.0,
  });
  return mat;
}

/**
 * R3F visualizer: renders DisplayValueComponent inline meshes from ECS entities.
 * Controlled by ViewOptions: physical/analytical.
 */
export function EcsGeometryVisualizer() {
  const status = useEcsStore((s) => s.status);
  const entitiesByApplicationId = useEcsStore((s) => s.entitiesByApplicationId);
  const physicalEnabled = useViewOptionsStore((s) => s.physical);
  const analyticalEnabled = useViewOptionsStore((s) => s.analytical);

  const meshes: VisualizedMesh[] = useMemo(() => {
    if (status !== 'ready') return [];
    if (!physicalEnabled && !analyticalEnabled) return [];

    const out: VisualizedMesh[] = [];

    for (const [appId, row] of Object.entries(entitiesByApplicationId)) {
      const parsed = safeParseEntityJson(row.jsonData);
      if (!parsed) continue;

      const isPhys = isPhysicalEntity(parsed);
      const isAnal = isAnalyticalEntity(parsed);
      if ((isPhys && !physicalEnabled) || (isAnal && !analyticalEnabled)) {
        // If entity is categorized but disabled, skip.
        continue;
      }
      // If uncategorized, treat as physical when physical enabled (matches “default physical view”)
      if (!isPhys && !isAnal && !physicalEnabled) continue;

      const dv = extractDisplayValue(parsed);
      if (!dv?.geometry || !Array.isArray(dv.geometry) || dv.geometry.length === 0) continue;

      for (let i = 0; i < dv.geometry.length; i++) {
        const g = normalizeGeometryItem(dv.geometry[i]);
        if (!g?.meshVertices || !g.meshFaces) continue;

        const geom = buildBufferGeometryFromInlineMeshDb({
          vertices: g.meshVertices,
          faces: g.meshFaces,
        });

        out.push({
          key: `${appId}:${i}`,
          geometry: geom,
          color: g.color,
          opacity: g.opacity,
        });
      }
    }

    return out;
  }, [analyticalEnabled, entitiesByApplicationId, physicalEnabled, status]);

  // Dispose geometries on change/unmount to avoid GPU memory leaks.
  useEffect(() => {
    return () => {
      for (const m of meshes) {
        m.geometry.dispose();
      }
    };
  }, [meshes]);

  if (meshes.length === 0) return null;

  return (
    <group name="ecs-geometry-visualizer">
      {meshes.map((m) => (
        <mesh key={m.key} geometry={m.geometry} material={makeMaterial(m.color, m.opacity)} castShadow receiveShadow />
      ))}
    </group>
  );
}


