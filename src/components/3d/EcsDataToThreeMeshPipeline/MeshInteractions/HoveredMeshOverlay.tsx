import { Outlines } from '@react-three/drei';
import * as THREE from 'three';

import type { Pick } from '../utils/types';
import { getHighlightMaterialParams } from './getHighlightMaterial';

export function HoveredMeshOverlay({
  pick,
  hoveredMeshKey,
}: {
  pick: Pick;
  hoveredMeshKey: string | null;
}) {
  const { displayColor, emissive, emissiveIntensity } = getHighlightMaterialParams({
    meshKey: pick.target.meshKey,
    hoveredMeshKey,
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
      <Outlines thickness={1.5} color="#7bdff2" />
    </mesh>
  );
}

