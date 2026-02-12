import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useViewportPanelContext } from '@/contexts/ViewportPanelContext';
import { useViewportCameraRegistry } from '@/stores/viewport-camera-registry';
import type { CameraTransform } from '@/stores/views-store';

/**
 * Registers this viewport tab's camera get/set with the viewport camera registry
 * so that the Views tab can capture and apply camera transforms to the active tab only.
 * Must be mounted inside Canvas and under ViewportPanelProvider.
 */
export default function CameraRegistrar() {
  const viewportCtx = useViewportPanelContext();
  const { camera } = useThree();
  const controls = useThree((s) => s.controls as { target: THREE.Vector3 } | undefined);
  const register = useViewportCameraRegistry((s) => s.register);
  const unregister = useViewportCameraRegistry((s) => s.unregister);

  useEffect(() => {
    if (!viewportCtx || !controls) return;
    const { panelId, tabId } = viewportCtx;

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

    register(panelId, tabId, api);
    return () => unregister(panelId, tabId);
  }, [viewportCtx, camera, controls, register, unregister]);

  return null;
}
