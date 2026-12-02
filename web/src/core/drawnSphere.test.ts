import { describe, expect, it } from 'vitest';
import * as THREE from 'three';

import { facetRadiusRatio, SPHERE_SEGMENTS } from './drawnSphere.ts';

describe('the drawn ground', () => {
  it('is the sphere at a vertex and sags between, no more than a chord does', () => {
    expect(facetRadiusRatio(0, 0)).toBeCloseTo(1, 12);
    expect(facetRadiusRatio(45, 90)).toBeCloseTo(1, 12);
    const sag = Math.cos(Math.PI / SPHERE_SEGMENTS);
    for (const [lat, lon] of [
      [-43.15, -11.36],
      [10, 20],
      [-80, 200],
      [2.8125, 2.8125],
    ] as const) {
      const r = facetRadiusRatio(lat, lon);
      expect(r).toBeLessThan(1);
      expect(r).toBeGreaterThan(sag * sag);
    }
  });

  it('agrees with three.js’s own sphere, by a ray cast at it', () => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, SPHERE_SEGMENTS, SPHERE_SEGMENTS / 2));
    mesh.updateMatrixWorld();
    const raycaster = new THREE.Raycaster();
    for (const [lat, lon] of [
      [-43.15, -11.36],
      [10, 20],
      [-80, 200],
      [33, 301.7],
      [60, -170],
    ] as const) {
      const la = (lat * Math.PI) / 180;
      const lo = (lon * Math.PI) / 180;
      // The body's frame: prime meridian along -x, 90° east along +z, the pole along +y.
      const d = new THREE.Vector3(-Math.cos(lo) * Math.cos(la), Math.sin(la), Math.sin(lo) * Math.cos(la));
      raycaster.set(d.clone().multiplyScalar(2), d.clone().negate());
      const hit = raycaster.intersectObject(mesh)[0]!;
      expect(facetRadiusRatio(lat, lon), `${lat}, ${lon}`).toBeCloseTo(2 - hit.distance, 6);
    }
  });
});
