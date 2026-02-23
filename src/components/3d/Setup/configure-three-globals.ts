import * as THREE from 'three';

let threeGlobalsConfigured = false;

/**
 * Configure global Three.js defaults exactly once.
 */
export function configureThreeGlobals() {
  if (threeGlobalsConfigured) return;

  // Hedral uses Z-up across all scenes.
  THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

  threeGlobalsConfigured = true;
}
