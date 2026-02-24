import { useCallback } from 'react';
import { View } from '@react-three/drei';
import type { Group } from 'three';

import { ClippingBoxGizmo, ClippingController } from '@/components/Gizmos/ClippingBox';
import { EcsMeshEngine } from '@/components/3d/EcsDataToThreeMeshPipeline/EcsMeshEngine';
import { useClippingBoxStore } from '@/stores/clipping-box-store';
import Setup from './Setup/Setup';

export default function ViewportScene({ viewportId }: { viewportId: string }) {
  const setModelRoot = useClippingBoxStore((s) => s.setModelRoot);
  const handleModelRootRef = useCallback(
    (group: Group | null) => {
      setModelRoot(viewportId, group);
    },
    [setModelRoot, viewportId]
  );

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
      <Setup viewportId={viewportId} />
      <group name="ecs-model-clipper">
        <group ref={handleModelRootRef}>
          <EcsMeshEngine viewportId={viewportId} />
        </group>
      </group>
      <ClippingBoxGizmo viewportId={viewportId} />
      <ClippingController viewportId={viewportId} />
    </View>
  );
}
