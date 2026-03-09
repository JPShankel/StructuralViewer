import { useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';
import { useCameraSnapshotStore } from '@/stores/camera-snapshot-store';

const DEFAULT_LOOK_DISTANCE = 100;

/**
 * Runs inside each viewport View.
 * - Registers a camera snapshot reader so views can capture camera state on save (position + orbital target).
 * - Applies pending snapshots when a saved view is selected.
 */
export function CameraSnapshotSync({ viewportId }: { viewportId: string }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls);
  const invalidate = useThree((s) => s.invalidate);
  const registerCameraSnapshotCapture = useCameraSnapshotStore((s) => s.registerCameraSnapshotCapture);
  const setPendingCameraApply = useCameraSnapshotStore((s) => s.setPendingCameraApply);
  const pending = useCameraSnapshotStore((s) => s.getPendingCameraApply(viewportId));
  const invalidateRequestToken = useCameraSnapshotStore((s) => s.invalidateRequestToken);
  const controlsRef = useRef(controls);

  controlsRef.current = controls;

  // Saved view apply can happen without pointer/camera interaction; in demand mode
  // this explicit invalidate ensures the viewport renders immediately.
  useEffect(() => {
    invalidate();
  }, [invalidateRequestToken, invalidate]);

  useEffect(() => {
    registerCameraSnapshotCapture(viewportId, () => {
      const position: [number, number, number] = [camera.position.x, camera.position.y, camera.position.z];
      const ctrl = controlsRef.current as { target?: Vector3 } | null;
      let target: [number, number, number];
      if (ctrl?.target) {
        target = [ctrl.target.x, ctrl.target.y, ctrl.target.z];
      } else {
        const dir = new Vector3();
        camera.getWorldDirection(dir);
        dir.multiplyScalar(DEFAULT_LOOK_DISTANCE);
        target = [
          camera.position.x + dir.x,
          camera.position.y + dir.y,
          camera.position.z + dir.z,
        ];
      }
      return { position, target };
    });
    return () => {
      registerCameraSnapshotCapture(viewportId, null);
    };
  }, [camera, registerCameraSnapshotCapture, viewportId]);

  useEffect(() => {
    if (!pending) return;

    camera.position.set(pending.position[0], pending.position[1], pending.position[2]);
    camera.lookAt(pending.target[0], pending.target[1], pending.target[2]);
    const ctrl = controlsRef.current as { target?: Vector3 } | null;
    if (ctrl?.target) {
      ctrl.target.set(pending.target[0], pending.target[1], pending.target[2]);
    }
    setPendingCameraApply(viewportId, null);
    invalidate();
  }, [camera, invalidate, pending, setPendingCameraApply, viewportId]);

  return null;
}
