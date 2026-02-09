import * as THREE from 'three';
import { InstancedRecreatedElementsRenderer } from './EcsGeometryPipeline/InstancedRecreatedElementsRenderer'
// import { EcsGeometryVisualizer } from '@/components/3d/EcsGeometryPipeline/ecs-geometry-visualizer';

import Setup from './Setup/Setup';

export default function Scene() {
  // Coordinate system convention:
  // - Z-up (not Three.js default)
  // - Left-handed world space (implemented via data conversion when ingesting ECS geometry)
  THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

  return (
    <>
      <Setup />

      {/* <EcsGeometryVisualizer /> */}

      <InstancedRecreatedElementsRenderer />
    </>
  );
}
