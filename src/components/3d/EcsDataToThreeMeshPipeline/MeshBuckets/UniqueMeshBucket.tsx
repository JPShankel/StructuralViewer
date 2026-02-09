import { useEffect, useMemo } from 'react';
import { DoubleSide, MeshLambertMaterial, type BufferGeometry } from 'three';

import type { Bucket, Pick, PickTarget } from './types';

export function UniqueMeshBucket({
  bucket,
  entityVisibility,
  onPick,
  onHover,
  onUnhover,
  onHoverPick,
}: {
  bucket: Bucket;
  entityVisibility: Record<string, boolean>;
  onPick: (pick: Pick) => void;
  onHover: (target: PickTarget) => void;
  onUnhover: (meshKey: string) => void;
  onHoverPick: (pick: Pick | null) => void;
}) {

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
            material={bucket.material}
            matrix={matrix}
            matrixAutoUpdate={false}
            frustumCulled={false}
            name={`mesh:${bucket.bucketKey}:${i}`}
            userData={{ hedral: target }}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHover(target);
              const obj: any = e.object;
              if (obj?.geometry) {
                obj.updateWorldMatrix?.(true, false);
                onHoverPick({
                  geometry: obj.geometry as BufferGeometry,
                  matrixWorld: obj.matrixWorld.clone(),
                  target,
                });
              }
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              onUnhover(target.meshKey);
              onHoverPick(null);
            }}
            onPointerDown={(e) => {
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

