import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { useCameraSnapshotStore } from '@/stores/camera-snapshot-store';

/**
 * Runs inside each viewport View.
 * - Registers a camera snapshot reader so views can capture camera state on save.
 * - Applies pending snapshots when a saved view is selected.
 */
export function CameraSnapshotSync({ viewportId }: { viewportId: string }) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const registerCameraSnapshotCapture = useCameraSnapshotStore((s) => s.registerCameraSnapshotCapture);
  const setPendingCameraApply = useCameraSnapshotStore((s) => s.setPendingCameraApply);
  const pending = useCameraSnapshotStore((s) => s.getPendingCameraApply(viewportId));
  const invalidateRequestToken = useCameraSnapshotStore((s) => s.invalidateRequestToken);

  // Saved view apply can happen without pointer/camera interaction; in demand mode
  // this explicit invalidate ensures the viewport renders immediately.
  useEffect(() => {
    invalidate();
  }, [invalidateRequestToken, invalidate]);

  useEffect(() => {
    registerCameraSnapshotCapture(viewportId, () => ({
      position: [camera.position.x, camera.position.y, camera.position.z],
      quaternion: [camera.quaternion.x, camera.quaternion.y, camera.quaternion.z, camera.quaternion.w],
    }));
    return () => {
      registerCameraSnapshotCapture(viewportId, null);
    };
  }, [camera, registerCameraSnapshotCapture, viewportId]);

  useEffect(() => {
    if (!pending) return;

    camera.position.set(pending.position[0], pending.position[1], pending.position[2]);
    camera.quaternion.set(pending.quaternion[0], pending.quaternion[1], pending.quaternion[2], pending.quaternion[3]);
    setPendingCameraApply(viewportId, null);
    invalidate();
  }, [camera, invalidate, pending, setPendingCameraApply, viewportId]);

  return null;
}
