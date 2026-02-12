import { useLayoutEffect, useMemo, useRef } from 'react';
import { type BufferGeometry, InstancedMesh, Matrix4 } from 'three';

import type { Bucket, Pick, PickTarget } from '../utils/types';

export function InstancedMeshBucket({
  bucket,
  entityVisibility,
  onPick,
  onHover,
  onClearHover,
  onHoverPick,
}: {
  bucket: Bucket;
  entityVisibility: Record<string, boolean>;
  onPick: (pick: Pick) => void;
  onHover: (target: PickTarget) => void;
  onClearHover: () => void;
  onHoverPick: (pick: Pick | null) => void;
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
        e.stopPropagation();
        const mesh = ref.current;
        const instanceId = (e as any)?.instanceId;
        if (!mesh || typeof instanceId !== 'number') return;
        const target = bucket.targets[instanceId];
        if (!target) return;
        onHover(target);

        mesh.getMatrixAt(instanceId, tmpInstanceMatrix);
        tmpWorldMatrix.multiplyMatrices(mesh.matrixWorld, tmpInstanceMatrix);
        onHoverPick({
          geometry: mesh.geometry as BufferGeometry,
          matrixWorld: tmpWorldMatrix.clone(),
          target,
        });
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onClearHover();
        onHoverPick(null);
      }}
      onPointerDown={(e) => {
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

