import { DoubleSide, MeshLambertMaterial, type BufferGeometry } from 'three';
import { useMemo } from 'react';

import type { Bucket, Pick, PickTarget } from './types';

export function UniqueMeshBucket({
  bucket,
  entityVisibility,
  onPick,
  onHover,
  onUnhover,
  onHoverPick,
  materialMode,
}: {
  bucket: Bucket;
  entityVisibility: Record<string, boolean>;
  onPick: (pick: Pick) => void;
  onHover: (target: PickTarget) => void;
  onUnhover: (meshKey: string) => void;
  onHoverPick: (pick: Pick | null) => void;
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

