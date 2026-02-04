import { describe, expect, it } from 'vitest';

import { buildBufferGeometryFromInlineMeshDb, decodeLegacyFacesToIndices } from '../src/runtime/three/ecs/display-value-geometry';
import { INCHES_TO_METERS } from '../src/runtime/three/ecs/coordinates';

describe('display-value geometry (inline mesh)', () => {
  it('decodes legacy triangle faces and preserves winding after handedness flip', () => {
    // Legacy encoding: [n, i0, i1, i2, n, ...]
    const faces = [3, 0, 1, 2];
    const indices = decodeLegacyFacesToIndices(faces);
    expect(Array.from(indices)).toEqual([0, 2, 1]);
  });

  it('builds a BufferGeometry with converted positions, indices, normals, and bounds', () => {
    // Single right-triangle in the XY plane (Z-up), in inches.
    const mesh = {
      vertices: [0, 0, 0, 10, 0, 0, 0, 10, 0],
      faces: [3, 0, 1, 2],
    };

    const geom = buildBufferGeometryFromInlineMeshDb(mesh);

    const pos = geom.getAttribute('position');
    expect(pos).toBeTruthy();
    expect(pos.itemSize).toBe(3);
    expect(pos.count).toBe(3);

    const p = Array.from(pos.array as ArrayLike<number>);
    expect(p).toHaveLength(9);
    // (x,y,z) inches -> (x, -y, z) meters
    expect(p[0]).toBeCloseTo(0);
    expect(p[1]).toBeCloseTo(0);
    expect(p[2]).toBeCloseTo(0);
    expect(p[3]).toBeCloseTo(10 * INCHES_TO_METERS);
    expect(p[4]).toBeCloseTo(0);
    expect(p[5]).toBeCloseTo(0);
    expect(p[6]).toBeCloseTo(0);
    expect(p[7]).toBeCloseTo(-10 * INCHES_TO_METERS);
    expect(p[8]).toBeCloseTo(0);

    const idx = geom.getIndex();
    expect(idx).toBeTruthy();
    expect(Array.from((idx!.array as ArrayLike<number>) as any)).toEqual([0, 2, 1]);

    const normal = geom.getAttribute('normal');
    expect(normal).toBeTruthy();
    expect(normal.itemSize).toBe(3);
    expect(normal.count).toBe(3);

    expect(geom.boundingBox).toBeTruthy();
    expect(geom.boundingSphere).toBeTruthy();
    // Sanity check bounds exist and are finite.
    expect(Number.isFinite(geom.boundingBox!.min.x)).toBe(true);
    expect(Number.isFinite(geom.boundingSphere!.radius)).toBe(true);
  });
});


