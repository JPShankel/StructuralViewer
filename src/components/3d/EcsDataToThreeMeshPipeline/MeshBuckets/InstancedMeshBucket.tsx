import { useLayoutEffect, useMemo, useRef } from 'react';
import { type BufferGeometry, InstancedMesh, Matrix4 } from 'three';

import type { Bucket, Pick, PickTarget } from '../utils/types';

export function InstancedMeshBucket({
  bucket,
  disablePicking,
  entityVisibility,
  interactionsEnabled,
  onPick,
  onHover,
  onClearHover,
}: {
  bucket: Bucket;
  disablePicking: boolean;
  entityVisibility: Record<string, boolean>;
  interactionsEnabled: boolean;
  onPick: (pick: Pick) => void;
  onHover: (target: PickTarget) => void;
  onClearHover: () => void;
}) {
  const ref = useRef<InstancedMesh | null>(null);
  const tmpInstanceMatrix = useMemo(() => new Matrix4(), []);
  const tmpWorldMatrix = useMemo(() => new Matrix4(), []);
  const hiddenMatrix = useMemo(() => new Matrix4().makeScale(0, 0, 0), []);

  // Keep constructor args stable; changing args causes R3F to recreate the underlying Three object.
  const args = useMemo(
    () => [bucket.geometry, bucket.material, bucket.baseMatrices.length] as const,
    [bucket.geometry, bucket.material, bucket.baseMatrices.length],
  );

  // Populate instance matrices on bucket build OR visibility changes.
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const count = bucket.baseMatrices.length;
    for (let i = 0; i < count; i++) {
      const target = bucket.targets[i];
      const visible = target ? (entityVisibility[target.applicationId] ?? true) : true;
      mesh.setMatrixAt(i, visible ? bucket.baseMatrices[i] : hiddenMatrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [bucket, entityVisibility, hiddenMatrix]);

  return (
    <instancedMesh
      // eslint-disable-next-line react/no-unknown-property
      ref={ref}
      args={args}
      frustumCulled={false}
      name={`instanced:${bucket.bucketKey}`}
      onPointerMove={(e) => {
<<<<<<< HEAD
        // Clipping gizmo interactions intentionally suppress scene mesh interactivity.
        if (disablePicking) return;
=======
        if (!interactionsEnabled) return;
>>>>>>> origin/main
        e.stopPropagation();
        const mesh = ref.current;
        const instanceId = (e as any)?.instanceId;
        if (!mesh || typeof instanceId !== 'number') return;
        const target = bucket.targets[instanceId];
        if (!target) return;
        onHover(target);
      }}
      onPointerOut={(e) => {
<<<<<<< HEAD
        if (disablePicking) return;
=======
        if (!interactionsEnabled) return;
>>>>>>> origin/main
        e.stopPropagation();
        onClearHover();
      }}
      onPointerDown={(e) => {
<<<<<<< HEAD
        // Ignore mesh picking while gizmo is enabled to avoid pointer competition.
        if (disablePicking) return;
=======
        if (!interactionsEnabled) return;
>>>>>>> origin/main
        e.stopPropagation();
        const mesh = ref.current;
        const instanceId = (e as any)?.instanceId;
        if (!mesh || typeof instanceId !== 'number') return;
        const target = bucket.targets[instanceId];
        if (!target) return;
        mesh.getMatrixAt(instanceId, tmpInstanceMatrix);
        tmpWorldMatrix.multiplyMatrices(mesh.matrixWorld, tmpInstanceMatrix);
        onPick({
          geometry: mesh.geometry as BufferGeometry,
          matrixWorld: tmpWorldMatrix.clone(),
          target,
        });
      }}
    />
  );
}

