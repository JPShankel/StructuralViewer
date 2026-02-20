import * as THREE from 'three';

import type { ClippingBoxMode } from '@/stores/clipping-box-store';

export type ClippingBoxTransform = {
  position: [number, number, number];
  rotation: [number, number, number]; // Euler XYZ radians
  size: [number, number, number]; // full extents
};

/**
 * Builds 6 world-space clipping planes from a box transform.
 *
 * Math model:
 * - Plane equation is n·x + c = 0.
 * - Signed distance is d = n·x + c.
 * - Three.js clips fragments when d < 0.
 *
 * Construction:
 * 1) Create 6 local axis-aligned planes at +/- half-extents.
 * 2) Flip plane normals based on mode so interior maps to the intended sign.
 * 3) Transform planes into world space using the box transform matrix.
 */
export function makeClippingPlanesFromBox(
  box: ClippingBoxTransform,
  mode: ClippingBoxMode
): { planes: THREE.Plane[]; clipIntersection: boolean } {
  const [sx, sy, sz] = box.size;
  // Half-extents define local face positions.
  // Epsilon avoids degenerate planes for near-zero sizes.
  const hx = Math.max(0.0005, sx * 0.5);
  const hy = Math.max(0.0005, sy * 0.5);
  const hz = Math.max(0.0005, sz * 0.5);

  const position = new THREE.Vector3(box.position[0], box.position[1], box.position[2]);
  const euler = new THREE.Euler(box.rotation[0], box.rotation[1], box.rotation[2], 'XYZ');
  const quat = new THREE.Quaternion().setFromEuler(euler);
  const mat = new THREE.Matrix4().compose(position, quat, new THREE.Vector3(1, 1, 1));

  // Three.js clipping planes discard fragments on the negative side (distanceToPoint < 0).
  // To "clip inside" (keep interior of the box), we want the interior to be on the positive
  // side of every plane -> inward normals, union mode.
  //
  // To "clip outside" (keep exterior, remove interior), we want the interior to be negative
  // for every plane -> outward normals, intersection mode.
  const inside = mode === 'inside';

  const planes: THREE.Plane[] = [
    // X faces
    new THREE.Plane().setFromNormalAndCoplanarPoint(
      new THREE.Vector3(inside ? -1 : 1, 0, 0),
      new THREE.Vector3(+hx, 0, 0)
    ),
    new THREE.Plane().setFromNormalAndCoplanarPoint(
      new THREE.Vector3(inside ? 1 : -1, 0, 0),
      new THREE.Vector3(-hx, 0, 0)
    ),
    // Y faces
    new THREE.Plane().setFromNormalAndCoplanarPoint(
      new THREE.Vector3(0, inside ? -1 : 1, 0),
      new THREE.Vector3(0, +hy, 0)
    ),
    new THREE.Plane().setFromNormalAndCoplanarPoint(
      new THREE.Vector3(0, inside ? 1 : -1, 0),
      new THREE.Vector3(0, -hy, 0)
    ),
    // Z faces
    new THREE.Plane().setFromNormalAndCoplanarPoint(
      new THREE.Vector3(0, 0, inside ? -1 : 1),
      new THREE.Vector3(0, 0, +hz)
    ),
    new THREE.Plane().setFromNormalAndCoplanarPoint(
      new THREE.Vector3(0, 0, inside ? 1 : -1),
      new THREE.Vector3(0, 0, -hz)
    ),
  ];

  // Move local planes to world space with the same rigid transform as the clipping gizmo.
  for (const p of planes) p.applyMatrix4(mat);

  // inside -> union behavior, outside -> intersection behavior.
  return { planes, clipIntersection: !inside };
}


