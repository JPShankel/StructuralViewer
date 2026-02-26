import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { useCameraSnapshotStore } from '@/stores/camera-snapshot-store';

/**
 * Runs inside each viewport View. Syncs the full camera transform (position + quaternion)
 * to the store for "create view", and applies pending snapshots when a view is selected.
 */
export function CameraSnapshotSync({ viewportId }: { viewportId: string }) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const setCameraSnapshot = useCameraSnapshotStore((s) => s.setCameraSnapshot);
  const getPendingCameraApply = useCameraSnapshotStore((s) => s.getPendingCameraApply);
  const setPendingCameraApply = useCameraSnapshotStore((s) => s.setPendingCameraApply);
  const invalidateRequestToken = useCameraSnapshotStore((s) => s.invalidateRequestToken);
  const lastSnapshotRef = useRef<string>('');

  // Saved view apply can happen without pointer/camera interaction; in demand mode
  // this explicit invalidate ensures the viewport renders immediately.
  useEffect(() => {
    invalidate();
  }, [invalidateRequestToken, invalidate]);

  useFrame(() => {
    const pending = getPendingCameraApply(viewportId);
    if (pending) {
      camera.position.set(pending.position[0], pending.position[1], pending.position[2]);
      camera.quaternion.set(pending.quaternion[0], pending.quaternion[1], pending.quaternion[2], pending.quaternion[3]);
      camera.updateProjectionMatrix();
      setPendingCameraApply(viewportId, null);
      setCameraSnapshot(viewportId, pending);
      invalidate();
      return;
    }

    const pos = camera.position;
    const quat = camera.quaternion;
    const key = `${pos.x},${pos.y},${pos.z},${quat.x},${quat.y},${quat.z},${quat.w}`;
    if (key === lastSnapshotRef.current) return;
    lastSnapshotRef.current = key;
    setCameraSnapshot(viewportId, {
      position: [pos.x, pos.y, pos.z],
      quaternion: [quat.x, quat.y, quat.z, quat.w],
    });
  });

  return null;
}
