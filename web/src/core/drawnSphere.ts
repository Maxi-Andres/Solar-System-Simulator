/**
 * The sphere a body is drawn as (scene/SolarSystem.tsx), and where its drawn ground is.
 *
 * A body is a THREE.SphereGeometry of SPHERE_SEGMENTS around and half as many pole to pole: flat
 * triangles, chords that sag inside the true surface -- by R(1 - cos(π/64)) at most, 2.1 km on the
 * Moon. Nothing on the true surface notices from orbit; a 3 m slab standing on it does, floating
 * up to 2 km over the ground as drawn. facetRadiusRatio says how far out the drawn ground is along
 * a direction, so a thing on the ground (core/fictionPlacement.ts) stands on what is seen.
 *
 * The geometry's vertices, in the body's own frame (SolarSystem.tsx): its pole along +y, its
 * prime meridian along -x and 90° east along +z -- so a vertex's azimuth φ is its east longitude,
 * whichever of 0° or 180° its map starts at (both fall on the grid), and its polar angle θ is the
 * colatitude.
 */

/** Sphere tessellation of a body drawn whole: segments around; pole to pole, half as many. */
export const SPHERE_SEGMENTS = 64;

type Vec = readonly [number, number, number];

function vertex(iy: number, ix: number, width: number, height: number): Vec {
  const phi = (ix / width) * 2 * Math.PI;
  const theta = (iy / height) * Math.PI;
  return [-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta)];
}

function sub(a: Vec, b: Vec): Vec {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross(a: Vec, b: Vec): Vec {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot(a: Vec, b: Vec): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** Where a ray from the centre along `d` meets the plane through a, b, c: its distance, or Infinity. */
function planeHit(d: Vec, a: Vec, b: Vec, c: Vec): number {
  const n = cross(sub(b, a), sub(c, a));
  const along = dot(n, d);
  if (Math.abs(along) < 1e-15) return Number.POSITIVE_INFINITY;
  const t = dot(n, a) / along;
  return t > 0 ? t : Number.POSITIVE_INFINITY;
}

/**
 * How far out the drawn ground is at a planetocentric latitude and east longitude, as a share of
 * the sphere's radius: 1 at a vertex, down to cos(π/segments) or so mid-facet. The facets make a
 * convex solid about the centre, so the ground along a ray is the nearest of the planes it meets;
 * the two triangles of the grid cell it falls in are enough, as the one it meets is among them.
 */
export function facetRadiusRatio(latitudeDeg: number, longitudeDeg: number, segments: number = SPHERE_SEGMENTS): number {
  const width = segments;
  const height = segments / 2;
  const lat = (latitudeDeg * Math.PI) / 180;
  const lon = (longitudeDeg * Math.PI) / 180;
  const d: Vec = [-Math.cos(lon) * Math.cos(lat), Math.sin(lat), Math.sin(lon) * Math.cos(lat)];
  const phi = ((((longitudeDeg % 360) + 360) % 360) / 360) * width;
  const theta = ((90 - latitudeDeg) / 180) * height;
  const ix = Math.min(Math.floor(phi), width - 1);
  const iy = Math.min(Math.max(Math.floor(theta), 0), height - 1);
  // THREE.SphereGeometry's cell: a = (iy, ix+1), b = (iy, ix), c = (iy+1, ix), d = (iy+1, ix+1);
  // triangles a-b-d (none in the top row) and b-c-d (none in the bottom).
  const a = vertex(iy, ix + 1, width, height);
  const b = vertex(iy, ix, width, height);
  const c = vertex(iy + 1, ix, width, height);
  const e = vertex(iy + 1, ix + 1, width, height);
  let t = Number.POSITIVE_INFINITY;
  if (iy !== 0) t = Math.min(t, planeHit(d, a, b, e));
  if (iy !== height - 1) t = Math.min(t, planeHit(d, b, c, e));
  return Number.isFinite(t) ? Math.min(t, 1) : 1;
}
