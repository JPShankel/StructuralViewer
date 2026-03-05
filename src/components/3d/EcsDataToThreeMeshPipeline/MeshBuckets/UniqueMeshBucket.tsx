import { DoubleSide, MeshLambertMaterial, type BufferGeometry } from 'three';
import { useMemo } from 'react';

import type { Bucket, Pick, PickTarget } from '../utils/types';

export function UniqueMeshBucket({
  bucket,
  disablePicking,
  entityVisibility,
  interactionsEnabled,
  onPick,
  onHover,
  onUnhover,
  materialMode,
}: {
  bucket: Bucket;
  disablePicking: boolean;
  entityVisibility: Record<string, boolean>;
  interactionsEnabled: boolean;
  onPick: (pick: Pick) => void;
  onHover: (target: PickTarget) => void;
  onUnhover: (meshKey: string) => void;
  materialMode: 'original' | 'red';
}) {

  const redMaterial = useMemo(() => {
    return new MeshLambertMaterial({
      color: 0xff0000,
      side: DoubleSide,
    });
  }, []);

  return (
    <>
      {bucket.baseMatrices.map((matrix, i) => {
        const target = bucket.targets[i];
        if (!target) return null;
        const visible = entityVisibility[target.applicationId] ?? true;
        if (!visible) return null;

        return (
          <mesh
            key={`${bucket.bucketKey}:${i}`}
            geometry={bucket.geometry}
            material={materialMode === 'red' ? redMaterial : bucket.material}
            matrix={matrix}
            matrixAutoUpdate={false}
            frustumCulled={false}
            name={`mesh:${bucket.bucketKey}:${i}`}
            onPointerOver={(e) => {
              // Clipping gizmo interactions intentionally suppress scene mesh interactivity.
              if (disablePicking) return;
              if (!interactionsEnabled) return;
              e.stopPropagation();
              onHover(target);
            }}
            onPointerOut={(e) => {
              if (disablePicking) return;
              if (!interactionsEnabled) return;
              e.stopPropagation();
              onUnhover(target.meshKey);
            }}
            onPointerDown={(e) => {
              // Ignore mesh picking while gizmo is enabled to avoid pointer competition.
              if (disablePicking) return;
              if (!interactionsEnabled) return;
              e.stopPropagation();
              const obj: any = e.object;
              if (!obj?.geometry) return;
              obj.updateWorldMatrix?.(true, false);
              onPick({
                geometry: obj.geometry as BufferGeometry,
                matrixWorld: obj.matrixWorld.clone(),
                target,
              });
            }}
          />
        );
      })}
    </>
  );
}

