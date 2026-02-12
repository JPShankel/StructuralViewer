import { Outlines } from '@react-three/drei';
import * as THREE from 'three';

import type { Pick } from '../utils/types';
import { getHighlightMaterialParams } from './getHighlightMaterial';

export function SelectedMeshOverlay({
  pick,
  selectedMeshKey,
}: {
  pick: Pick;
  selectedMeshKey: string | null;
}) {
  const { displayColor, emissive, emissiveIntensity } = getHighlightMaterialParams({
    meshKey: pick.target.meshKey,
    selectedMeshKey,
  });

  return (
    <mesh geometry={pick.geometry} matrix={pick.matrixWorld} matrixAutoUpdate={false} name="selected-mesh-overlay">
      <meshStandardMaterial
        color={new THREE.Color(displayColor)}
        transparent={true}
        opacity={0.4}
        roughness={0.6}
        metalness={0.0}
        emissive={new THREE.Color(emissive)}
        emissiveIntensity={emissiveIntensity}
      />
      <Outlines thickness={2} color="white" />
    </mesh>
  );
}

