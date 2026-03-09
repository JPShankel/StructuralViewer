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

// Ephemeral per-viewport drag state used for live clipping preview.
// Persisted transform remains in the clipping store/command history.
const liveByViewportId = new Map<string, LiveClippingState>();

function cloneTransform(t: LiveClippingTransform): LiveClippingTransform {
  return {
    position: [t.position[0], t.position[1], t.position[2]],
    rotation: [t.rotation[0], t.rotation[1], t.rotation[2]],
    size: [t.size[0], t.size[1], t.size[2]],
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
  // Reading world transform from the dragged object avoids store sync lag while dragging.
  current.dragObject = object;
}

export function getLiveClippingTransform(viewportId: string): LiveClippingState | null {
  if (!viewportId) return null;
  return liveByViewportId.get(viewportId) ?? null;
}
