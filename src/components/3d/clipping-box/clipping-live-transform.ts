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
const lastUpdateLogAtByViewportId = new Map<string, number>();
const isDev = import.meta.env.DEV;

// @ts-ignore TS6133: keep dev diagnostic helper defined even when call sites are toggled off
function clipDiag(viewportId: string, event: string, payload?: Record<string, unknown>) {
  if (!isDev) return;
  const t = typeof performance !== 'undefined' ? performance.now() : Date.now();
  console.debug('[ClipDiag][Live]', { t, viewportId, event, ...(payload ?? {}) });
}

function cloneTransform(transform: LiveClippingTransform): LiveClippingTransform {
  return {
    position: [transform.position[0], transform.position[1], transform.position[2]],
    rotation: [transform.rotation[0], transform.rotation[1], transform.rotation[2]],
    size: [transform.size[0], transform.size[1], transform.size[2]],
  };
}

export function beginLiveClippingDrag(viewportId: string, initial: LiveClippingTransform) {
  if (!viewportId) return;
  // clipDiag(viewportId, 'begin', { initial });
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
  if (isDev) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const last = lastUpdateLogAtByViewportId.get(viewportId) ?? 0;
    // Throttle noisy per-pointer updates while preserving temporal visibility.
    if (now - last >= 120) {
      lastUpdateLogAtByViewportId.set(viewportId, now);
      // clipDiag(viewportId, 'update', {
      //   hasDragObject: !!current.dragObject,
      //   transform: current.transform,
      // });
    }
  }
}

export function endLiveClippingDrag(viewportId: string) {
  if (!viewportId) return;
  // clipDiag(viewportId, 'end');
  liveByViewportId.delete(viewportId);
  lastUpdateLogAtByViewportId.delete(viewportId);
}

export function setLiveClippingDragObject(viewportId: string, object: THREE.Object3D | null) {
  if (!viewportId) return;
  const current = liveByViewportId.get(viewportId);
  if (!current?.dragging) return;
  current.dragObject = object;
  // clipDiag(viewportId, 'setDragObject', { hasObject: !!object });
}

export function getLiveClippingTransform(viewportId: string): LiveClippingState | null {
  if (!viewportId) return null;
  return liveByViewportId.get(viewportId) ?? null;
}
