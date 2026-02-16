import React from 'react';
import * as THREE from 'three';
import { View } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';

import Controls from './Setup/Controls/Controls';
import ViewportCamera from './Setup/Cameras/ViewportCamera';


import { EcsMeshEngine } from './EcsDataToThreeMeshPipeline/EcsMeshEngine';
import Setup from './Setup/Setup';

// function RenderStatsLogger({ viewportId }: { viewportId: string }) {
//   const gl = useThree((s) => s.gl);
//   const frameCountRef = React.useRef(0);

//   useFrame(() => {
//     frameCountRef.current += 1;
//     if (frameCountRef.current % 30 !== 0) return;

//     const { calls, triangles } = gl.info.render;
//     const { geometries, textures } = gl.info.memory;
//     // eslint-disable-next-line no-console
//     console.log('[ViewportScene render stats]', {
//       viewportId,
//       calls,
//       triangles,
//       geometries,
//       textures,
//     });
//   });

//   return null;
// }

export default function ViewportScene({ viewportId }: { viewportId: string }) {
  // Coordinate system convention:
  // - Z-up (not Three.js default)
  // - Left-handed world space (implemented via data conversion when ingesting ECS geometry)
  THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

  return (
    <View
      // Important: this is an HTML tracking element that defines the scissor rect.
      // It must take up the full viewport panel area.
      style={{ width: '100%', height: '100%', background: 'transparent' }}
      // Keep a stable id for debugging / querying.
      id={`viewport-view-${viewportId}`}
      // Used to distinguish real viewport views from other elements (e.g. #viewport-container).
      data-viewport-view="true"
    >
      {/* <RenderStatsLogger viewportId={viewportId} /> */}

      {/* Per-viewport camera + controls (each <View> has its own scene subtree). */}
      <Controls />
      <ViewportCamera />

      {/* Scene objects rendered in this viewport (replicated per <View> by design). */}
      <Setup />
      <EcsMeshEngine viewportId={viewportId} />

      <mesh position={[0, 0, 50]} name="test-cube">
        <boxGeometry args={[20, 20, 20]} />
        <meshBasicMaterial color="red" />
      </mesh>
    </View>
  );
}

