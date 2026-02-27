import * as THREE from 'three';

import type { EcsInlineMeshDb } from '@/types/ecs';
import { convertVertexArrayHedralInchesToThreeMeters } from '@/utils/coordinate-utils';

/**
 * DB `mesh.faces` is a legacy triangle list encoding:
 * - Each face starts with a vertex count (typically 3), followed by that many vertex indices.
 * Example: [3, 16, 17, 18, 3, 3, 14, 15, 3, ...]
 */
export function decodeLegacyFacesToIndices(faces: number[]): Uint32Array {
  const indices: number[] = [];
  for (let i = 0; i < faces.length; ) {
    const n = faces[i++];
    if (!Number.isFinite(n) || n <= 0) break;
    if (n === 3) {
      const a = faces[i++];
      const b = faces[i++];
      const c = faces[i++];
      if ([a, b, c].every((v) => Number.isFinite(v) && v >= 0)) {
        // Our coordinate conversion mirrors geometry (RH -> LH), which flips winding.
        // Swap indices to preserve front-face winding and normals.
        indices.push(a, c, b);
      }
    } else {
      // Skip non-tri faces (not expected in current DB)
      i += n;
    }
  }
  return new Uint32Array(indices);
}

export function buildBufferGeometryFromInlineMeshDb(mesh: EcsInlineMeshDb): THREE.BufferGeometry {
  const vertexCount = mesh.vertices.length / 3;
  const indices = decodeLegacyFacesToIndices(mesh.faces);
  const triangleCount = indices.length / 3;
  console.log('[Viewer2 display-value-geometry] buildBufferGeometryFromInlineMeshDb', {
    vertexCount,
    rawFacesLength: mesh.faces.length,
    indexCount: indices.length,
    triangleCount,
  });

  const geom = new THREE.BufferGeometry();

  const positions = convertVertexArrayHedralInchesToThreeMeters(mesh.vertices);
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  if (indices.length > 0) {
    geom.setIndex(new THREE.BufferAttribute(indices, 1));
  }

  geom.computeVertexNormals();
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}
