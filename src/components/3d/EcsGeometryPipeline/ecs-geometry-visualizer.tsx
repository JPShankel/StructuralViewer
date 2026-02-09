import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

import { useEcsStore } from '@/contexts/ECSContext';
import { useSelectionStore } from '@/contexts/SelectionContext';
import { useLayersVisibilityStore } from '@/stores/layers-visibility-store';
import { useViewOptionsStore } from '@/stores/view-options-store';
import { collectEcsDisplayValueMeshesThree } from './utils/ecsDisplayValueMeshes';

type VisualizedMesh = {
  meshKey: string;
  applicationId: string;
  geometry: THREE.BufferGeometry;
  color: string;
  opacity: number;
};

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

function EcsVisualizedMesh({ m }: { m: VisualizedMesh }) {
  const setHovered = useSelectionStore((s) => s.setHovered);
  const clearHoveredIfMatches = useSelectionStore((s) => s.clearHoveredIfMatches);
  const setSelected = useSelectionStore((s) => s.setSelected);
  const entityVisibility = useLayersVisibilityStore((s) => s.entityVisibility);

  const isHovered = useSelectionStore((s) => s.hovered?.meshKey === m.meshKey);
  const isSelected = useSelectionStore((s) => s.selected?.meshKey === m.meshKey);

  const displayColor = isSelected ? '#ffd166' : isHovered ? '#7bdff2' : m.color;
  const emissive = isSelected ? '#ff9f1c' : isHovered ? '#2ec4b6' : '#000000';
  const emissiveIntensity = isSelected ? 0.35 : isHovered ? 0.25 : 0;
  const visible = entityVisibility[m.applicationId] ?? true;

  return (
    <mesh
      key={m.meshKey}
      name={`ecs:${m.meshKey}`}
      geometry={m.geometry}
      castShadow
      receiveShadow
      visible={visible}
      userData={{ hedral: { applicationId: m.applicationId, meshKey: m.meshKey } }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered({ applicationId: m.applicationId, meshKey: m.meshKey });
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        clearHoveredIfMatches(m.meshKey);
      }}
      onClick={(e) => {
        e.stopPropagation();
        setSelected({ applicationId: m.applicationId, meshKey: m.meshKey });
      }}
    >
      <meshStandardMaterial
        color={new THREE.Color(displayColor)}
        transparent={m.opacity < 1}
        opacity={clamp01(m.opacity)}
        roughness={0.6}
        metalness={0.0}
        emissive={new THREE.Color(emissive)}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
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

    const parts = collectEcsDisplayValueMeshesThree(entitiesByApplicationId, { physicalEnabled, analyticalEnabled });

    return parts.map((p) => {
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(p.positions, 3));
      if (p.indices && p.indices.length > 0) {
        geom.setIndex(new THREE.BufferAttribute(p.indices, 1));
      }
      geom.computeVertexNormals();
      geom.computeBoundingBox();
      geom.computeBoundingSphere();

      return {
        meshKey: p.meshKey,
        applicationId: p.applicationId,
        geometry: geom,
        color: p.color,
        opacity: p.opacity,
      };
    });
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
        <EcsVisualizedMesh key={m.meshKey} m={m} />
      ))}
    </group>
  );
}


