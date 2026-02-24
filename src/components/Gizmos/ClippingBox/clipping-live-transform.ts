import * as THREE from 'three';

export type LiveClippingTransform = {
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number, number];
};

type LiveClippingState = {
  dragging: boolean;
  transform: LiveClippingTransform | null;
  dragObject: THREE.Object3D | null;
};

const liveByViewportId = new Map<string, LiveClippingState>();

function cloneTransform(transform: LiveClippingTransform): LiveClippingTransform {
  return {
    position: [transform.position[0], transform.position[1], transform.position[2]],
    rotation: [transform.rotation[0], transform.rotation[1], transform.rotation[2]],
    size: [transform.size[0], transform.size[1], transform.size[2]],
  };
}

export function beginLiveClippingDrag(viewportId: string, initial: LiveClippingTransform) {
  if (!viewportId) return;
  liveByViewportId.set(viewportId, {
    dragging: true,
    transform: cloneTransform(initial),
    dragObject: null,
  });
}

export function updateLiveClippingTransform(viewportId: string, next: LiveClippingTransform) {
  if (!viewportId) return;
  const current = liveByViewportId.get(viewportId);
  if (!current?.dragging) return;
  current.transform = cloneTransform(next);
}

export function endLiveClippingDrag(viewportId: string) {
  if (!viewportId) return;
  liveByViewportId.delete(viewportId);
}

export function setLiveClippingDragObject(viewportId: string, object: THREE.Object3D | null) {
  if (!viewportId) return;
  const current = liveByViewportId.get(viewportId);
  if (!current?.dragging) return;
  current.dragObject = object;
}

export function getLiveClippingTransform(viewportId: string): LiveClippingState | null {
  if (!viewportId) return null;
  return liveByViewportId.get(viewportId) ?? null;
}
