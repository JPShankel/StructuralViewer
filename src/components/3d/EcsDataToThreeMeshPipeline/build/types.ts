import type { BufferGeometry, MeshLambertMaterial } from 'three';

import type { Bucket } from '../utils/types';

export type Disposables = {
  geometries: BufferGeometry[];
  materials: MeshLambertMaterial[];
};

export type BuildResult = {
  buckets: Bucket[];
  disposables: Disposables;
};

export type BuildCacheEntry = BuildResult & {
  key: string;
  refCount: number;
};
