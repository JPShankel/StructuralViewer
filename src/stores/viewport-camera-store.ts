import * as THREE from 'three';

const cameras = new Map<string, THREE.PerspectiveCamera>();

function createDefaultCamera(): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1000);
  // Z-up world. Note: our world is left-handed; positive Y points "back" relative to Hedral DB.
  camera.up.set(0, 0, 1);
  camera.position.set(3, -4, 2.5);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  return camera;
}

/**
 * Returns a stable camera instance for a given viewport id.
 * The camera persists as long as the tab exists (call deleteViewportCamera on close).
 */
export function getViewportCamera(viewportId: string): THREE.PerspectiveCamera {
  const existing = cameras.get(viewportId);
  if (existing) return existing;

  const created = createDefaultCamera();
  cameras.set(viewportId, created);
  return created;
}

export function deleteViewportCamera(viewportId: string) {
  cameras.delete(viewportId);
}


