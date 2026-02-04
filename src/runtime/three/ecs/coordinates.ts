import * as THREE from 'three';

export const INCHES_TO_METERS = 0.0254;

/**
 * Hedral DB geometry is currently stored in "Hedral coordinates" in inches:
 * - X: right
 * - Y: forward
 * - Z: up
 *
 * Convert to Hedral Viewer world space (meters, Z-up, left-handed):
 * - worldX = hedralX
 * - worldY = -hedralY  (flip Y to switch handedness while preserving Z-up)
 * - worldZ = hedralZ
 */
export function hedralInchesToThreeMeters(xIn: number, yIn: number, zIn: number): THREE.Vector3 {
  return new THREE.Vector3(xIn * INCHES_TO_METERS, -yIn * INCHES_TO_METERS, zIn * INCHES_TO_METERS);
}

export function convertVertexArrayHedralInchesToThreeMeters(vertices: number[]): Float32Array {
  const out = new Float32Array(vertices.length);
  for (let i = 0; i + 2 < vertices.length; i += 3) {
    const x = vertices[i];
    const y = vertices[i + 1];
    const z = vertices[i + 2];
    // map (x,y,z) inches -> (x,-y,z) meters
    out[i] = x * INCHES_TO_METERS;
    out[i + 1] = -y * INCHES_TO_METERS;
    out[i + 2] = z * INCHES_TO_METERS;
  }
  return out;
}


