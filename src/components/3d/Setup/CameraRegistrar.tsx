import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useViewportPanelContext } from '@/contexts/ViewportPanelContext';
import { useViewportCameraContext } from '@/contexts/ViewportCameraContext';
import { useViewportCameraRegistry } from '@/stores/viewport-camera-registry';
import { useActiveViewportStore } from '@/stores/active-viewport-store';
import type { CameraTransform } from '@/stores/views-store';

/** Frames to re-apply stored transform when tab becomes active. */
const RESTORE_FRAME_COUNT = 20;

/**
 * Registers this viewport tab's camera with the registry (for Views tab) and tracks/restores
 * camera via ViewportCameraContext. When this tab becomes active, restores camera from cache.
 * Only writes to cache when this tab is active so we don't overwrite with stale data.
 * Must be mounted inside Canvas and under ViewportPanelProvider and ViewportCameraProvider.
 */
export default function CameraRegistrar() {
  const viewportCtx = useViewportPanelContext();
  const cameraContext = useViewportCameraContext();
  const activePanelId = useActiveViewportStore((s) => s.activePanelId);
  const activeTabId = useActiveViewportStore((s) => s.activeTabId);
  const { camera } = useThree();
  const controls = useThree((s) => s.controls as unknown as { target: THREE.Vector3; update: () => void } | undefined);
  const register = useViewportCameraRegistry((s) => s.register);
  const unregister = useViewportCameraRegistry((s) => s.unregister);

  const restoreFramesLeftRef = useRef(0);
  const wasActiveRef = useRef(false);

  const isActive = Boolean(
    viewportCtx && activePanelId === viewportCtx.panelId && activeTabId === viewportCtx.tabId
  );

  if (viewportCtx && cameraContext && isActive && !wasActiveRef.current) {
    const stored = cameraContext.getStoredTransform(viewportCtx.panelId, viewportCtx.tabId);
    if (stored) {
      restoreFramesLeftRef.current = RESTORE_FRAME_COUNT;
    }
  }
  wasActiveRef.current = isActive;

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
        controls.update();
      },
    };

    register(panelId, tabId, api);

    return () => {
      const transform = api.getCameraTransform();
      cameraContext?.setStoredTransform(panelId, tabId, transform);
      unregister(panelId, tabId);
    };
  }, [viewportCtx, camera, controls, register, unregister, cameraContext]);

  useFrame(() => {
    if (!viewportCtx || !controls || !cameraContext) return;
    const { panelId, tabId } = viewportCtx;

    if (restoreFramesLeftRef.current > 0) {
      const stored = cameraContext.getStoredTransform(panelId, tabId);
      if (stored) {
        camera.position.set(stored.position[0], stored.position[1], stored.position[2]);
        controls.target.set(stored.target[0], stored.target[1], stored.target[2]);
        controls.update();
      }
      restoreFramesLeftRef.current -= 1;
    } else if (isActive) {
      cameraContext.setStoredTransform(panelId, tabId, {
        position: [camera.position.x, camera.position.y, camera.position.z],
        target: [controls.target.x, controls.target.y, controls.target.z],
      });
    }
  });

  return null;
}
