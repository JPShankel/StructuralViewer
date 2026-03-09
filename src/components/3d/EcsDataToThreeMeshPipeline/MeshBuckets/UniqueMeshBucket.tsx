import { useMemo } from 'react';
import { DoubleSide, MeshLambertMaterial, type BufferGeometry } from 'three';

import { useLayersVisibilityStore } from '@/stores/layers-visibility-store';

import type { Bucket, Pick, PickTarget } from '../utils/types';

export function UniqueMeshBucket({
  bucket,
  viewportId,
  visibilityVersion,
  interactionsEnabled,
  onPick,
  onHover,
  onUnhover,
  materialMode,
}: {
  bucket: Bucket;
  viewportId: string;
  visibilityVersion: number;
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

  const entityVisibility =
    useLayersVisibilityStore.getState().entityVisibilityByViewport[viewportId] ?? {};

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
              if (!interactionsEnabled) return;
              e.stopPropagation();
              onHover(target);
            }}
            onPointerOut={(e) => {
              if (!interactionsEnabled) return;
              e.stopPropagation();
              onUnhover(target.meshKey);
            }}
            onPointerDown={(e) => {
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

