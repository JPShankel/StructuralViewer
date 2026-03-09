import * as THREE from 'three';

import type { ClippingBoxMode } from '@/stores/clipping-box-store';

export type ClippingBoxTransform = {
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number, number];
};

/**
 * Build 6 world-space clipping planes from a clipping box transform.
 */
export function makeClippingPlanesFromBox(
  box: ClippingBoxTransform,
  mode: ClippingBoxMode
): { planes: THREE.Plane[]; clipIntersection: boolean } {
  const [sx, sy, sz] = box.size;
  const hx = Math.max(0.0005, sx * 0.5);
  const hy = Math.max(0.0005, sy * 0.5);
  const hz = Math.max(0.0005, sz * 0.5);

  const position = new THREE.Vector3(box.position[0], box.position[1], box.position[2]);
  const euler = new THREE.Euler(box.rotation[0], box.rotation[1], box.rotation[2], 'XYZ');
  const quat = new THREE.Quaternion().setFromEuler(euler);
  const mat = new THREE.Matrix4().compose(position, quat, new THREE.Vector3(1, 1, 1));

  const inside = mode === 'inside';

  const planes: THREE.Plane[] = [
    new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(inside ? -1 : 1, 0, 0), new THREE.Vector3(+hx, 0, 0)),
    new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(inside ? 1 : -1, 0, 0), new THREE.Vector3(-hx, 0, 0)),
    new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, inside ? -1 : 1, 0), new THREE.Vector3(0, +hy, 0)),
    new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, inside ? 1 : -1, 0), new THREE.Vector3(0, -hy, 0)),
    new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, inside ? -1 : 1), new THREE.Vector3(0, 0, +hz)),
    new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, inside ? 1 : -1), new THREE.Vector3(0, 0, -hz)),
  ];

  for (const plane of planes) plane.applyMatrix4(mat);

  return { planes, clipIntersection: !inside };
}
