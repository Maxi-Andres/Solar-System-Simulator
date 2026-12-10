import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { LIGHTING } from '../../shading.ts';
import type { FictionObject } from '../fictionLooks.ts';
import type { Planetshine } from './shipMaterial.ts';
import { lightMaterials, stationMaterial } from './texturedShip.ts';

/**
 * Mobile Suit Gundam's two asteroid fortresses, Solomon and A Baoa Qu, shapes of our own as the
 * series shows them -- no studio's model, and none free to use was found. (Its colonies are Hagia's
 * model: texturedShip.ts.)
 *
 * **Axes.** Each a unit long along +z, the scene's bow -- at a Lagrange point, toward the Moon.
 */

/** A seeded run of numbers in [0, 1): the same shape every time. */
function seeded(seed: number): () => number {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

/** A smooth value noise in 3D, seeded, about -1 to 1. */
function noise3(seed: number): (x: number, y: number, z: number) => number {
  const random = seeded(seed);
  const table = Array.from({ length: 512 }, () => random() * 2 - 1);
  const at = (i: number, j: number, k: number): number => table[(((i * 73856093) ^ (j * 19349663) ^ (k * 83492791)) >>> 0) % 512]!;
  const smooth = (t: number): number => t * t * (3 - 2 * t);
  return (x, y, z) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const k = Math.floor(z);
    const u = smooth(x - i);
    const v = smooth(y - j);
    const w = smooth(z - k);
    const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
    return lerp(
      lerp(lerp(at(i, j, k), at(i + 1, j, k), u), lerp(at(i, j + 1, k), at(i + 1, j + 1, k), u), v),
      lerp(lerp(at(i, j, k + 1), at(i + 1, j, k + 1), u), lerp(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), u), v),
      w,
    );
  };
}

/** Several octaves of it: broad lumps. */
function fractal(seed: number): (x: number, y: number, z: number) => number {
  const octaves = [noise3(seed), noise3(seed + 1), noise3(seed + 2), noise3(seed + 3)];
  return (x, y, z) => octaves.reduce((sum, n, o) => sum + n(x * 2 ** o, y * 2 ** o, z * 2 ** o) / 2 ** o, 0);
}

/** Ridged noise, 0 to 1: sharp crests where the noise crosses zero, so crags and gullies, not lumps. */
function ridged(seed: number): (x: number, y: number, z: number) => number {
  const octaves = [0, 1, 2, 3, 4].map((o) => noise3(seed + 10 + o));
  const total = octaves.reduce((sum, _, o) => sum + 0.55 ** o, 0);
  return (x, y, z) =>
    octaves.reduce((sum, n, o) => {
      const crest = 1 - Math.abs(n(x * 2 ** o, y * 2 ** o, z * 2 ** o));
      return sum + crest * crest * 0.55 ** o;
    }, 0) / total;
}

/** A rock's relief at a point of it, about -1 to 1: crags over broad lumps, the same size all over it. */
function relief(seed: number, scale: number): (p: THREE.Vector3) => number {
  const lumps = fractal(seed);
  const crags = ridged(seed);
  const s = scale * 1.6;
  return (p) => 0.55 * lumps(p.x * scale, p.y * scale, p.z * scale) + 1.4 * (crags(p.x * s, p.y * s, p.z * s) - 0.45);
}

type Tones = readonly [readonly [number, number, number], readonly [number, number, number]];

/** The point of an ellipsoid along `d`: `across` its radius in x and y, `along` in z. */
function ellipsoid(d: THREE.Vector3, across: number, along: number): THREE.Vector3 {
  const r = 1 / Math.sqrt((d.x * d.x + d.y * d.y) / (across * across) + (d.z * d.z) / (along * along));
  return d.clone().multiplyScalar(r);
}

/** How a rock is made: its shape along each direction from its centre, and its relief, cut `depth` deep (in its units). */
interface RockForm {
  readonly shape: (d: THREE.Vector3) => THREE.Vector3;
  readonly relief: (p: THREE.Vector3) => number;
  readonly depth: number;
  /**
   * How the sphere is squeezed before its directions are taken, about the shape's own proportions:
   * a flat rock's corners otherwise crowd its faces' middles and leave its edges and points coarse.
   */
  readonly squeeze: THREE.Vector3;
}

/**
 * A rock from a sphere: each point moved out to its shape, then cut in or out along the shape's own
 * normal by the relief there -- so a flat rock's crags rise from its faces and its points alike, not
 * slide along them. The relief is read at the shaped point, not on the sphere, so its crags are the
 * same size all over. Its ground is in each vertex's colour, from the same relief -- crests lighter,
 * gullies dark, mottled -- since a texture wrapped round so flat a shape would stretch.
 */
function rock(form: RockForm, tones: Tones, seed: number): THREE.BufferGeometry {
  const geometry = new THREE.IcosahedronGeometry(1, 80);
  geometry.deleteAttribute('uv');
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  const d = new THREE.Vector3();
  // The sphere repeats each corner in every triangle that meets there: each worked out once.
  const shaped = new Map<string, THREE.Vector3>();
  const keyOf = (v: THREE.Vector3): string => `${v.x.toFixed(6)},${v.y.toFixed(6)},${v.z.toFixed(6)}`;
  const keys: string[] = [];
  for (let i = 0; i < position.count; i += 1) {
    d.fromBufferAttribute(position, i).normalize();
    const key = keyOf(d);
    keys.push(key);
    let p = shaped.get(key);
    if (p === undefined) {
      p = form.shape(d.clone().multiply(form.squeeze).normalize());
      shaped.set(key, p);
    }
    position.setXYZ(i, p.x, p.y, p.z);
  }
  // The smooth shape's normals, then the relief cut along them.
  smoothNormals(geometry);
  const normal = geometry.getAttribute('normal') as THREE.BufferAttribute;
  const colours = new Float32Array(position.count * 3);
  const mottle = fractal(seed + 50);
  const grain = noise3(seed + 60);
  const [low, high] = tones;
  const cut = new Map<string, readonly [THREE.Vector3, number, number, number]>();
  const n = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    let done = cut.get(keys[i]!);
    if (done === undefined) {
      const base = shaped.get(keys[i]!)!;
      n.fromBufferAttribute(normal, i);
      const r = form.relief(base);
      const p = base.clone().addScaledVector(n, form.depth * r);
      const m = mottle(base.x * 14, base.y * 14, base.z * 14);
      const t = Math.min(1, Math.max(0, 0.5 + 0.4 * r + 0.25 * m + 0.1 * grain(base.x * 90, base.y * 90, base.z * 90)));
      // The deepest gullies near black, shadowed by their own walls.
      const shade = r < -0.3 ? Math.max(0.3, 1 + (r + 0.3) * 1.8) : 1;
      // Linear, as a vertex colour is read.
      const c = (k: number): number => ((low[k]! + (high[k]! - low[k]!) * t) / 255) ** 2.2 * shade;
      done = [p, c(0), c(1), c(2)];
      cut.set(keys[i]!, done);
    }
    position.setXYZ(i, done[0].x, done[0].y, done[0].z);
    colours.set([done[1], done[2], done[3]], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  smoothNormals(geometry);
  return geometry;
}

/** Normals averaged over every triangle that meets at a point: a rock, not facets. */
function smoothNormals(geometry: THREE.BufferGeometry): void {
  geometry.computeVertexNormals();
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  const normal = geometry.getAttribute('normal') as THREE.BufferAttribute;
  const key = (i: number): string => `${position.getX(i).toFixed(6)},${position.getY(i).toFixed(6)},${position.getZ(i).toFixed(6)}`;
  const sums = new Map<string, THREE.Vector3>();
  for (let i = 0; i < position.count; i += 1) {
    const k = key(i);
    const sum = sums.get(k) ?? new THREE.Vector3();
    sum.x += normal.getX(i);
    sum.y += normal.getY(i);
    sum.z += normal.getZ(i);
    sums.set(k, sum);
  }
  for (let i = 0; i < position.count; i += 1) {
    const n = sums.get(key(i))!.clone().normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
}

/** Where to put a fortress's works: a point of its surface, with its outward normal. */
interface Site {
  readonly at: THREE.Vector3;
  readonly normal: THREE.Vector3;
}

/**
 * Points on a rock spread evenly by its area -- a triangle picked as often as it is large, then a
 * point inside it -- since its corners crowd where a flat shape is drawn in from the sphere.
 */
function surface(on: THREE.BufferGeometry, seed: number): () => Site {
  const random = seeded(seed);
  const position = on.getAttribute('position') as THREE.BufferAttribute;
  const normal = on.getAttribute('normal') as THREE.BufferAttribute;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const total: number[] = [];
  let sum = 0;
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1).sub(a);
    c.fromBufferAttribute(position, i + 2).sub(a);
    sum += b.cross(c).length() / 2;
    total.push(sum);
  }
  return () => {
    const want = random() * sum;
    let lo = 0;
    let hi = total.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (total[mid]! < want) lo = mid + 1;
      else hi = mid;
    }
    let u = random();
    let v = random();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const i = lo * 3;
    const at = new THREE.Vector3();
    const n = new THREE.Vector3();
    for (const [k, w] of [
      [0, 1 - u - v],
      [1, u],
      [2, v],
    ] as const) {
      at.addScaledVector(a.fromBufferAttribute(position, i + k), w);
      n.addScaledVector(b.fromBufferAttribute(normal, i + k), w);
    }
    return { at, normal: n.normalize() };
  };
}

/** Sites strewn over a rock, each on its own: the lights of a whole fortress, as MS IGLOO shows A Baoa Qu's. */
function strewn(on: THREE.BufferGeometry, count: number, seed: number, facing: (n: THREE.Vector3) => boolean = () => true): Site[] {
  const next = surface(on, seed);
  const out: Site[] = [];
  for (let tries = 0; out.length < count && tries < count * 20; tries += 1) {
    const site = next();
    if (facing(site.normal)) out.push(site);
  }
  return out;
}

/** Clusters of sites on a rock, each round a centre: a base's buildings and its ports about them. */
function clusters(on: THREE.BufferGeometry, count: number, perCluster: number, radius: number, seed: number, facing: (n: THREE.Vector3) => boolean = () => true): Site[][] {
  const next = surface(on, seed);
  const out: Site[][] = [];
  for (let tries = 0; out.length < count && tries < count * 40; tries += 1) {
    const centre = next();
    if (!facing(centre.normal)) continue;
    const sites: Site[] = [];
    // Points of the whole rock, kept where they fall near the centre.
    for (let k = 0; k < perCluster * 4000 && sites.length < perCluster; k += 1) {
      const site = next();
      if (site.at.distanceToSquared(centre.at) < radius * radius) sites.push(site);
    }
    out.push(sites);
  }
  return out;
}

const Z_AXIS = new THREE.Vector3(0, 0, 1);

/** Boxes, each placed by its matrix, as one geometry: the station material draws no instances. */
function boxes(matrices: readonly THREE.Matrix4[]): THREE.BufferGeometry {
  if (matrices.length === 0) return new THREE.BufferGeometry();
  const parts = matrices.map((m) => new THREE.BoxGeometry(1, 1, 1).applyMatrix4(m));
  const merged = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  for (const part of parts) part.dispose();
  return merged;
}

/** Lit ports: small glowing blocks at the sites, set a little out of the rock, each its own size. */
function ports(sites: readonly Site[], material: THREE.Material, size: number, seed: number): THREE.Mesh {
  const random = seeded(seed);
  const matrices = sites.map((site) => {
    const s = size * (0.6 + random() * 0.8);
    const p = site.at.clone().addScaledVector(site.normal, s * 0.3);
    return new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(Z_AXIS, site.normal), new THREE.Vector3(s, s, s * 0.6));
  });
  return new THREE.Mesh(boxes(matrices), material);
}

/** Built works: low blocks of hangars and batteries, the odd tower, standing out of the rock at the sites. */
function works(sites: readonly Site[], material: THREE.Material, size: number, seed: number): THREE.Mesh {
  const random = seeded(seed);
  const twist = new THREE.Quaternion();
  const matrices = sites.map((site) => {
    const q = new THREE.Quaternion().setFromUnitVectors(Z_AXIS, site.normal);
    twist.setFromAxisAngle(Z_AXIS, random() * Math.PI);
    q.multiply(twist);
    const w = size * (0.6 + random() * 1.4);
    const h = size * (0.5 + random() * 0.8);
    const tall = size * (0.3 + random() * (random() < 0.1 ? 3 : 0.6));
    const p = site.at.clone().addScaledVector(site.normal, tall * 0.3);
    return new THREE.Matrix4().compose(p, q, new THREE.Vector3(w, h, tall));
  });
  return new THREE.Mesh(boxes(matrices), material);
}

type Lit = ReturnType<typeof stationMaterial>;

function fortress(parts: readonly THREE.BufferGeometry[], rockMaterials: readonly Lit[], extra: readonly THREE.Mesh[], materials: readonly Lit[]): FictionObject {
  const group = new THREE.Group();
  parts.forEach((geometry, i) => group.add(new THREE.Mesh(geometry, rockMaterials[i])));
  for (const mesh of extra) group.add(mesh);
  const all = [...new Set([...rockMaterials, ...materials])];
  return {
    object: group,
    update(light: THREE.Vector3, camera: THREE.Camera, shine?: Planetshine, lighting = LIGHTING.natural) {
      lightMaterials(all, light, camera, shine, lighting);
    },
    dispose() {
      for (const geometry of parts) geometry.dispose();
      for (const mesh of extra) mesh.geometry.dispose();
      for (const material of all) material.dispose();
    },
  };
}

function rockMaterial(): Lit {
  return stationMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0.02 }), 0, 0);
}

/** The warm lamps of a fortress's ports and windows. */
function portMaterial(): Lit {
  return stationMaterial(new THREE.MeshStandardMaterial({ color: 0x302010, emissive: 0xffa848, emissiveIntensity: 1.6, roughness: 0.8 }), 1.4, 0);
}

function worksMaterial(color: number): Lit {
  return stationMaterial(new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.5 }), 0, 0);
}

/** A rock's bases -- clusters, each a few blocks of works and the rest lit ports -- and its lights strewn between them. */
function dress(
  geometry: THREE.BufferGeometry,
  bases: { readonly count: number; readonly each: number; readonly radius: number },
  scattered: number,
  seed: number,
  size: number,
  port: Lit,
  metal: Lit,
  facing?: (n: THREE.Vector3) => boolean,
): THREE.Mesh[] {
  const groups = clusters(geometry, bases.count, bases.each, bases.radius, seed, facing);
  const built = groups.flatMap((g) => g.slice(0, Math.ceil(g.length / 5)));
  const lit = [...groups.flatMap((g) => g.slice(Math.ceil(g.length / 5))), ...strewn(geometry, scattered, seed + 2, facing)];
  return [works(built, metal, size * 2, seed + 1), ports(lit, port, size, seed + 3)];
}

/**
 * Solomon: an asteroid made a fortress, as the series draws it in episode 35 -- a flat rock with
 * four great points of unequal reach, like a star seen face on, olive-grey, cut by crags and
 * gullies; its ports lit in clusters about its works. A unit tip to tip, its points along x and y,
 * its face toward +z -- at a Lagrange point, toward the Moon, the way it is framed from.
 */
export function createSolomon(): FictionObject {
  const reach = [1, 0.8, 0.94, 0.76];
  const edge = noise3(37);
  const form: RockForm = {
    shape: (d) => {
      const angle = Math.atan2(d.y, d.x);
      const k = ((Math.round(angle / (Math.PI / 2)) % 4) + 4) % 4;
      const point = Math.abs(Math.cos(2 * angle)) ** 4;
      // Its rim ragged, not a clean star.
      const rag = 1 + 0.08 * edge(Math.cos(angle) * 4, Math.sin(angle) * 4, 0);
      return ellipsoid(d, (0.24 + 0.26 * reach[k]! * point) * rag, 0.12 - 0.065 * point);
    },
    relief: relief(35, 9),
    depth: 0.03,
    squeeze: new THREE.Vector3(1, 1, 0.22),
  };
  const geometry = rock(
    form,
    [
      [44, 50, 36],
      [134, 130, 100],
    ],
    35,
  );
  const port = portMaterial();
  const metal = worksMaterial(0x6a6a60);
  // On its two faces, not its edges, where the series shows its bays.
  const faces = (n: THREE.Vector3): boolean => Math.abs(n.z) > 0.5;
  const extra = dress(geometry, { count: 30, each: 26, radius: 0.04 }, 500, 36, 0.0035, port, metal, faces);
  return fortress([geometry], [rockMaterial()], extra, [port, metal]);
}

/**
 * A Baoa Qu: two asteroids made one fortress -- a broad, ragged disc, the "umbrella", domed over a
 * long crag of rock that narrows to a point, with a lesser, ragged flange part way down it and a
 * tower at the top, lit all over with the lamps of its ports, as the novel and the Gundam Archive
 * describe it and MS IGLOO draws it. A unit from the stem's tip to the tower's along +z, the
 * umbrella toward +z.
 */
export function createABaoaQu(): FictionObject {
  const rim = noise3(46);
  const capForm: RockForm = {
    shape: (d) => {
      const angle = Math.atan2(d.y, d.x);
      const ragged = 1 + 0.16 * rim(Math.cos(angle) * 3, Math.sin(angle) * 3, 0.5) + 0.06 * Math.sin(5 * angle + 1);
      const p = ellipsoid(d, 0.35 * ragged, 0.07);
      // Domed: its rim drooping toward the stem.
      const out = Math.hypot(p.x, p.y) / 0.35;
      p.z -= 0.08 * out * out;
      return p;
    },
    relief: relief(42, 9),
    depth: 0.034,
    squeeze: new THREE.Vector3(1, 1, 0.25),
  };
  const lumpy = noise3(47);
  const flange = noise3(48);
  const stemForm: RockForm = {
    shape: (d) => {
      // Long toward -z, short toward the umbrella; drawn in to a point, a flange a quarter of the way down.
      const p = ellipsoid(d, 0.19, d.z < 0 ? 0.64 : 0.06);
      const down = Math.max(0, -p.z / 0.64);
      const angle = Math.atan2(d.y, d.x);
      const taper = Math.max(0.05, (1 - down) ** 1.25);
      const ledge = 0.6 * (1 + 0.6 * flange(Math.cos(angle) * 3, Math.sin(angle) * 3, 0)) * Math.exp(-(((down - 0.26) / 0.045) ** 2));
      const knobs = 1 + 0.22 * lumpy(Math.cos(angle) * 2, Math.sin(angle) * 2, down * 7);
      const f = (taper + Math.max(0, ledge)) * knobs;
      p.x *= f;
      p.y *= f;
      return p;
    },
    relief: relief(43, 9),
    depth: 0.032,
    squeeze: new THREE.Vector3(1, 1, 2),
  };
  const tones: Tones = [
    [34, 34, 34],
    [104, 102, 96],
  ];
  const cap = rock(capForm, tones, 42);
  cap.translate(0, 0, 0.22);
  const stem = rock(stemForm, tones, 43);
  stem.translate(0, 0, 0.12);
  const tower = new THREE.CylinderGeometry(0.008, 0.026, 0.2, 12);
  tower.rotateX(Math.PI / 2);
  tower.translate(0, 0, 0.36);
  const port = portMaterial();
  const metal = worksMaterial(0x74767a);
  const towerMetal = worksMaterial(0x8a8c90);
  const ground = rockMaterial();
  const extra = [
    new THREE.Mesh(tower, towerMetal),
    ...dress(cap, { count: 26, each: 30, radius: 0.04 }, 1400, 44, 0.003, port, metal),
    ...dress(stem, { count: 22, each: 26, radius: 0.035 }, 1000, 45, 0.003, port, metal),
  ];
  return fortress([cap, stem], [ground, ground], extra, [port, metal, towerMetal]);
}
