import * as THREE from 'three';
import { EcsMeshEngine } from './EcsDataToThreeMeshPipeline/EcsMeshEngine'

import Setup from './Setup/Setup';

export default function Scene() {
  // Coordinate system convention:
  // - Z-up (not Three.js default)
  // - Left-handed world space (implemented via data conversion when ingesting ECS geometry)
  THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

  return (
    <>
      <Setup />

      <EcsMeshEngine />
    </>
  );
}
