import { useFrame, useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { useCameraSnapshotStore } from '@/stores/camera-snapshot-store';

/**
 * Runs inside each viewport View. Syncs the full camera transform (position + quaternion)
 * to the store for "create view", and applies pending snapshots when a view is selected.
 */
export function CameraSnapshotSync({ viewportId }: { viewportId: string }) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const setCameraSnapshotReader = useCameraSnapshotStore((s) => s.setCameraSnapshotReader);
  const getPendingCameraApply = useCameraSnapshotStore((s) => s.getPendingCameraApply);
  const setPendingCameraApply = useCameraSnapshotStore((s) => s.setPendingCameraApply);
  const invalidateRequestToken = useCameraSnapshotStore((s) => s.invalidateRequestToken);

  // Saved view apply can happen without pointer/camera interaction; in demand mode
  // this explicit invalidate ensures the viewport renders immediately.
  useEffect(() => {
    invalidate();
    console.log('invalidateRequestToken', invalidateRequestToken);
  }, [invalidateRequestToken, invalidate]);

  useEffect(() => {
    setCameraSnapshotReader(viewportId, () => ({
      position: [camera.position.x, camera.position.y, camera.position.z],
      quaternion: [camera.quaternion.x, camera.quaternion.y, camera.quaternion.z, camera.quaternion.w],
    }));
    return () => {
      setCameraSnapshotReader(viewportId, null);
    };
  }, [camera, setCameraSnapshotReader, viewportId]);

  useFrame(() => {
    const pending = getPendingCameraApply(viewportId);
    if (pending) {
      camera.position.set(pending.position[0], pending.position[1], pending.position[2]);
      camera.quaternion.set(pending.quaternion[0], pending.quaternion[1], pending.quaternion[2], pending.quaternion[3]);
      camera.updateProjectionMatrix();
      setPendingCameraApply(viewportId, null);
      invalidate();
      return;
    }
  });

  return null;
}
