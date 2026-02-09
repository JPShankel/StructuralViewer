import type { BufferGeometry, Matrix4, MeshLambertMaterial } from 'three';

export type PickTarget = {
  applicationId: string;
  meshKey: string;
};

export type Pick = {
  geometry: BufferGeometry;
  matrixWorld: Matrix4;
  target: PickTarget;
};

export type Bucket = {
  bucketKey: string;
  geometryKey: string;
  materialKey: string;
  geometry: BufferGeometry;
  material: MeshLambertMaterial;
  baseMatrices: Matrix4[];
  targets: PickTarget[];
};

export type UniqueMeshBucketMaterialMode = 'original' | 'red';

