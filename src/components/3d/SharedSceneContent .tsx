import * as THREE from 'three';

import { EcsMeshEngine } from './EcsDataToThreeMeshPipeline/EcsMeshEngine';
import Setup from './Setup/Setup';

/**
 * SharedSceneContent 
 * Shared scene content that should be identical across all views.
 * (Per-view camera/controls live in the ViewportView.)
 */
export function SharedSceneContent ({ viewportId }: { viewportId: string }) {
  // Coordinate system convention:
  // - Z-up (not Three.js default)
  // - Left-handed world space (implemented via data conversion when ingesting ECS geometry)
  THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

  return (
    <>
      <Setup />
      <EcsMeshEngine viewportId={viewportId} />

      <mesh position={[0, 0, 50]} name="test-cube">
        <boxGeometry args={[20, 20, 20]} />
        <meshBasicMaterial color="red" />
      </mesh>
    </>
  );
}

