import { Outlines } from '@react-three/drei';
import * as THREE from 'three';

import type { HoverSource } from '@/stores/selection-store';
import type { Pick } from '../utils/types';
import { getHighlightMaterialParams } from './getHighlightMaterial';

export function HoveredMeshOverlay({
  pick,
  hoveredMeshKey,
  hoveredSource,
}: {
  pick: Pick;
  hoveredMeshKey: string | null;
  hoveredSource: HoverSource | null;
}) {
  const { displayColor, emissive, emissiveIntensity, outlineColor } = getHighlightMaterialParams({
    meshKey: pick.target.meshKey,
    hoveredMeshKey,
    hoveredSource,
  });

  return (
    <mesh geometry={pick.geometry} matrix={pick.matrixWorld} matrixAutoUpdate={false} name="hovered-mesh-overlay">
      <meshStandardMaterial
        color={new THREE.Color(displayColor)}
        transparent={true}
        opacity={0.4}
        roughness={0.6}
        metalness={0.0}
        emissive={new THREE.Color(emissive)}
        emissiveIntensity={emissiveIntensity}
      />
      <Outlines thickness={1.5} color={outlineColor} />
    </mesh>
  );
}

