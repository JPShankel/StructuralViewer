import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useViewportPanelId } from '@/contexts/ViewportPanelContext';
import { useViewportCameraRegistry } from '@/stores/viewport-camera-registry';
import type { CameraTransform } from '@/stores/views-store';

/**
 * Registers this viewport's camera get/set with the viewport camera registry
 * so that the Views tab can capture and apply camera transforms by panel id.
 * Must be mounted inside Canvas and under ViewportPanelProvider.
 */
export default function CameraRegistrar() {
  const panelId = useViewportPanelId();
  const { camera } = useThree();
  const controls = useThree((s) => s.controls as { target: THREE.Vector3 } | undefined);
  const register = useViewportCameraRegistry((s) => s.register);
  const unregister = useViewportCameraRegistry((s) => s.unregister);

  useEffect(() => {
    if (!panelId || !controls) return;

    const api = {
      getCameraTransform: (): CameraTransform => ({
        position: [camera.position.x, camera.position.y, camera.position.z],
        target: [controls.target.x, controls.target.y, controls.target.z],
      }),
      setCameraTransform: (t: CameraTransform) => {
        camera.position.set(t.position[0], t.position[1], t.position[2]);
        controls.target.set(t.target[0], t.target[1], t.target[2]);
      },
    };

    register(panelId, api);
    return () => unregister(panelId);
  }, [panelId, camera, controls, register, unregister]);

  return null;
}
