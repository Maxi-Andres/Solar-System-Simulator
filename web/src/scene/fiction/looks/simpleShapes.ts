import * as THREE from 'three';

import { LIGHTING } from '../../shading.ts';
import type { FictionObject } from '../fictionLooks.ts';
import type { Planetshine } from './shipMaterial.ts';
import { lightMaterials, stationMaterial } from './texturedShip.ts';

/**
 * The fictional things drawn as plain shapes, our own, from what their works describe (no studio's
 * model): 2001's monoliths, Rama, Interstellar's wormhole, Halo's ring. Each a unit in size along the scene's
 * conventions -- its size the record's lengthM, what leads along +z, its up along +y.
 */

// --- The monoliths -------------------------------------------------------------------------------

/**
 * A slab in the proportions 1 : 4 : 9 -- "the squares of the first three integers", as Clarke
 * has it -- its height along +y the unit, its width along x, its thickness along z: its broad face
 * looks along +z, where the scene turns its heading. Jet black, its faces smooth enough to show the
 * light as a sheen and nothing else (Clarke: "completely black").
 */
export function createMonolith(): FictionObject {
  const geometry = new THREE.BoxGeometry(4 / 9, 1, 1 / 9);
  const material = stationMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x050505,
      roughness: 0.12,
      metalness: 0,
    }),
    0,
    0,
  );
  const mesh = new THREE.Mesh(geometry, material);
  return {
    object: mesh,
    update(light: THREE.Vector3, camera: THREE.Camera, shine?: Planetshine, lighting = LIGHTING.natural) {
      lightMaterials([material], light, camera, shine, lighting);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

// --- Rama ---------------------------------------------------------------------------------------

/** A texture from a function of its texel, made here in memory: no canvas, so it builds outside a browser too. */
function madeTexture(width: number, height: number, texel: (x: number, y: number) => number): THREE.DataTexture {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const grey = texel(x, y);
      const i = 4 * (y * width + x);
      data[i] = grey;
      data[i + 1] = Math.min(255, grey + 1);
      data[i + 2] = Math.min(255, grey + 3);
      data[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, width, height);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Rama's hull: dull grey plating in long panels -- the novel gives its outside as featureless but
 * for its ends; the seams only so it reads as built, not as a rod. Across (u) its girth, along (v)
 * its length, in panels slightly different in tone, seeded so the hull is the same every time, and
 * three girdle bands along it.
 */
function ramaHullTexture(): THREE.DataTexture {
  const tones = new Uint8Array(32 * 16);
  let seed = 31;
  for (let k = 0; k < tones.length; k += 1) {
    seed = (seed * 16807) % 2147483647;
    tones[k] = 112 + Math.floor((seed / 2147483647) * 22);
  }
  return madeTexture(256, 1024, (x, y) => {
    const band = [256, 512, 768].some((at) => Math.abs(y - at) < 3);
    if (band) return 62;
    const seam = x % 16 === 0 || y % 32 === 0;
    return seam ? 92 : tones[(Math.floor(y / 32) % 32) * 16 + Math.floor(x / 16)]!;
  });
}

/** Rama's ends: concentric rings about a hub, as the novel's airlocks at its north pole and its cones at the south. */
function ramaEndTexture(): THREE.DataTexture {
  return madeTexture(512, 512, (x, y) => {
    const r = Math.hypot(x - 256, y - 256);
    if (r < 22) return 76;
    return r < 244 && Math.abs(((r - 16) % 28) - 14) > 12 ? 70 : 120;
  });
}

/** A closed cylinder, `lengthOverDiameter` long for its width, its axis along +z, a unit long. */
export function createRama(lengthOverDiameter: number): FictionObject {
  const radius = 0.5 / lengthOverDiameter;
  const geometry = new THREE.CylinderGeometry(radius, radius, 1, 96, 1, true);
  geometry.rotateX(Math.PI / 2);
  const endGeometry = new THREE.CircleGeometry(radius, 96);
  const hull = ramaHullTexture();
  const ends = ramaEndTexture();
  const hullMaterial = stationMaterial(
    new THREE.MeshStandardMaterial({
      map: hull,
      roughness: 0.7,
      metalness: 0.3,
      side: THREE.DoubleSide,
    }),
    0,
    0,
  );
  const endMaterial = stationMaterial(
    new THREE.MeshStandardMaterial({
      map: ends,
      roughness: 0.7,
      metalness: 0.3,
      side: THREE.DoubleSide,
    }),
    0,
    0,
  );
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geometry, hullMaterial));
  const front = new THREE.Mesh(endGeometry, endMaterial);
  front.position.z = 0.5;
  const back = new THREE.Mesh(endGeometry, endMaterial);
  back.position.z = -0.5;
  back.rotation.y = Math.PI;
  group.add(front, back);
  return {
    object: group,
    update(light: THREE.Vector3, camera: THREE.Camera, shine?: Planetshine, lighting = LIGHTING.natural) {
      lightMaterials([hullMaterial, endMaterial], light, camera, shine, lighting);
    },
    dispose() {
      geometry.dispose();
      endGeometry.dispose();
      hull.dispose();
      ends.dispose();
      hullMaterial.dispose();
      endMaterial.dispose();
    },
  };
}

// --- The wormhole --------------------------------------------------------------------------------

/**
 * Interstellar's wormhole: a sphere through which another galaxy's sky is seen, bent -- straight
 * through at its middle, wrapped ever more toward its edge, as a lens bends it (Thorne's "crystal
 * ball", James, von Tunzelmann, Franklin & Thorne 2015). Not a solution of the geometry: the
 * deflection here grows as the fourth power of the impact parameter, to the edge's half turn, which
 * looks like the film's and claims nothing more; the other galaxy is drawn here, procedurally.
 * It gives off the light of the sky it shows, and takes none of the star's.
 */
const WORMHOLE_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPosition = world.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
    #include <logdepthbuf_vertex>
  }
`;

const WORMHOLE_FRAGMENT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  float hash3(vec3 p) {
    return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  }

  // The other galaxy's sky: a band of light, a warm core and its dust, and stars.
  vec3 otherSky(vec3 d) {
    vec3 pole = normalize(vec3(0.25, 0.85, 0.46));
    float lat = asin(clamp(dot(d, pole), -1.0, 1.0));
    float band = exp(-pow(lat / 0.16, 2.0));
    vec3 core = normalize(vec3(0.72, -0.08, 0.69));
    float angle = acos(clamp(dot(d, core), -1.0, 1.0));
    float bulge = exp(-pow(angle / 0.32, 2.0));
    float dust = 1.0 - 0.6 * exp(-pow(lat / 0.03, 2.0)) * smoothstep(1.4, 0.2, angle);
    vec3 colour = (vec3(0.30, 0.38, 0.62) * band * 0.55 + vec3(1.0, 0.72, 0.42) * bulge * 1.3) * dust;
    vec3 p = d * 220.0;
    vec3 cell = floor(p);
    float h = hash3(cell);
    float star = step(0.982, h) * smoothstep(0.45, 0.0, length(fract(p) - 0.5));
    colour += vec3(0.9 + 0.1 * h, 0.9, 0.85 + 0.15 * fract(h * 7.0)) * star * 1.5;
    return colour;
  }

  void main() {
    #include <logdepthbuf_fragment>
    vec3 view = normalize(vWorldPosition - cameraPosition);
    vec3 n = normalize(vWorldNormal);
    // How far from the middle the ray meets it, 0 to 1 at the edge.
    float b = clamp(length(cross(view, n)), 0.0, 1.0);
    float deflection = PI * pow(b, 4.0);
    vec3 axis = cross(view, n);
    float axisLength = length(axis);
    vec3 bent = view;
    if (axisLength > 1e-5) {
      axis /= axisLength;
      bent = view * cos(deflection) + cross(axis, view) * sin(deflection) + axis * dot(axis, view) * (1.0 - cos(deflection));
    }
    vec3 colour = otherSky(normalize(bent));
    // The thin bright ring at its edge, where the other sky is compressed most.
    colour += vec3(0.5, 0.55, 0.7) * smoothstep(0.93, 0.995, b) * 0.6;
    gl_FragColor = vec4(colour, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** The wormhole's mouth, a unit across. */
export function createWormhole(): FictionObject {
  const geometry = new THREE.SphereGeometry(0.5, 96, 64);
  const material = new THREE.ShaderMaterial({
    vertexShader: WORMHOLE_VERTEX,
    fragmentShader: WORMHOLE_FRAGMENT,
  });
  const mesh = new THREE.Mesh(geometry, material);
  return {
    object: mesh,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

// --- Halo's ring ---------------------------------------------------------------------------------

/** A colour texture from a function of its texel, in memory, as madeTexture's grey one. */
function madeColourTexture(
  width: number,
  height: number,
  texel: (x: number, y: number, out: Uint8Array, i: number) => void,
): THREE.DataTexture {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = 4 * (y * width + x);
      texel(x, y, data, i);
      data[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, width, height);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/** A hash of a lattice point, 0..1: the noise's random values, the same every time. */
function lattice(x: number, y: number, z: number): number {
  let h = (x * 374_761_393 + y * 668_265_263 + z * 2_147_483_647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1_274_126_177);
  return ((h ^ (h >>> 16)) >>> 0) / 4_294_967_295;
}

/** Smooth value noise in three dimensions, 0..1. */
function valueNoise(x: number, y: number, z: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const fade = (t: number): number => t * t * (3 - 2 * t);
  const u = fade(x - xi);
  const v = fade(y - yi);
  const w = fade(z - zi);
  const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
  const corner = (dx: number, dy: number, dz: number): number => lattice(xi + dx, yi + dy, zi + dz);
  return mix(
    mix(mix(corner(0, 0, 0), corner(1, 0, 0), u), mix(corner(0, 1, 0), corner(1, 1, 0), u), v),
    mix(mix(corner(0, 0, 1), corner(1, 0, 1), u), mix(corner(0, 1, 1), corner(1, 1, 1), u), v),
    w,
  );
}

/** Octaves of it, 0..1. */
function fbm(x: number, y: number, z: number, octaves: number): number {
  let sum = 0;
  let amplitude = 0.5;
  let total = 0;
  let f = 1;
  for (let k = 0; k < octaves; k += 1) {
    sum += amplitude * valueNoise(x * f, y * f, z * f);
    total += amplitude;
    amplitude *= 0.5;
    f *= 2.03;
  }
  return sum / total;
}

/**
 * The ring's inner face, as the game shows it: grassland and forest, grey cliffs, snow on the
 * heights, lakes and narrow seas, thin cloud -- our own, procedural. Around (u) its circumference,
 * seamless, as the noise is sampled on a circle; across (v) its width, the ground rising to the
 * walls at each edge. The ring is a hundred times longer around than it is wide, the texture
 * twenty-six: laid four times around it, its features keep their shape.
 */
function ringLandTexture(): THREE.DataTexture {
  const width = 4096;
  const height = 160;
  // The circle the noise is sampled on, as long around as the texture is in widths.
  const around = width / height;
  return madeColourTexture(width, height, (x, y, out, i) => {
    const angle = (2 * Math.PI * x) / width;
    const cx = (Math.cos(angle) * around) / (2 * Math.PI);
    const cy = (Math.sin(angle) * around) / (2 * Math.PI);
    const across = y / (height - 1);
    const s = 7;
    const ground = fbm(cx * s + 11, cy * s + 3, across * s * 1.2, 6);
    const moisture = fbm(cx * s * 0.6 + 40, cy * s * 0.6 + 17, across * s * 0.8 + 5, 4);
    // The ground rises toward each wall.
    const edge = Math.abs(across - 0.5) * 2;
    const rise = ground + (0.35 * Math.max(0, edge - 0.7)) / 0.3;
    let r: number;
    let g: number;
    let b: number;
    if (rise < 0.43) {
      // Water: deep blue to greener shallows.
      const depth = Math.min(1, (0.43 - rise) / 0.12);
      r = 40 - 22 * depth;
      g = 92 - 40 * depth;
      b = 118 - 20 * depth;
    } else if (rise < 0.66) {
      // Grass and forest, by moisture.
      const forest = Math.min(1, Math.max(0, (moisture - 0.45) / 0.15));
      r = 92 - 44 * forest;
      g = 118 - 34 * forest;
      b = 58 - 20 * forest;
    } else if (rise < 0.76) {
      // Grey cliffs and rock.
      const t = (rise - 0.66) / 0.1;
      r = 104 + 18 * t;
      g = 104 + 16 * t;
      b = 98 + 18 * t;
    } else {
      // Snow on the heights.
      r = 222;
      g = 226;
      b = 232;
    }
    // Thin cloud over all of it.
    const cloud = Math.min(0.8, Math.max(0, fbm(cx * 12 + 70, cy * 12 + 31, across * 10 + 9, 5) - 0.56) * 3.2);
    out[i] = Math.round(r + (235 - r) * cloud);
    out[i + 1] = Math.round(g + (238 - g) * cloud);
    out[i + 2] = Math.round(b + (242 - b) * cloud);
  });
}

/** The ring's outer hull: dull metal in panels, seams, and a darker band along each edge. */
function ringHullTexture(): THREE.DataTexture {
  const tones = new Uint8Array(512 * 8);
  let seed = 97;
  for (let k = 0; k < tones.length; k += 1) {
    seed = (seed * 16807) % 2147483647;
    tones[k] = 118 + Math.floor((seed / 2147483647) * 26);
  }
  const texture = madeTexture(4096, 64, (x, y) => {
    if (y < 6 || y > 57) return 70;
    const seam = x % 8 === 0 || y % 8 === 0;
    return seam ? 96 : tones[Math.floor(y / 8) * 512 + Math.floor(x / 8)]!;
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

/**
 * Halo's ring: a band `widthOverDiameter` wide for its diameter of one, its axis along +y -- the
 * scene's up, its orbit's pole -- so its star lies in its plane and lights its inner face, which
 * has day and night as it turns. Land on that face; metal outside;
 * walls along both edges, a twelfth of its width high -- the game's are sheer and tall, and it gives
 * no number.
 */
export function createHaloRing(widthOverDiameter: number): FictionObject {
  const radius = 0.5;
  const width = widthOverDiameter;
  const wall = width / 12;
  const segments = 1024;
  const repeat = 4;
  const land = new THREE.CylinderGeometry(radius * 0.9995, radius * 0.9995, width, segments, 1, true);
  const hull = new THREE.CylinderGeometry(radius, radius, width, segments, 1, true);
  const wallGeometry = new THREE.RingGeometry(radius - wall, radius, segments, 1);
  wallGeometry.rotateX(Math.PI / 2);
  const landMap = ringLandTexture();
  landMap.repeat.set(repeat, 1);
  const hullMap = ringHullTexture();
  hullMap.repeat.set(repeat * 2, 1);
  // Both faces of each, the nearer drawn: the land, just inside the hull, from within; the hull from
  // without. A face seen from behind takes its normal reversed (stationMaterial), so each is lit on
  // the side it is seen from, whichever way its triangles wind.
  const landMaterial = stationMaterial(
    new THREE.MeshStandardMaterial({ map: landMap, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
    0,
    0,
  );
  const hullMaterial = stationMaterial(
    new THREE.MeshStandardMaterial({ map: hullMap, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide }),
    0,
    0,
  );
  const wallMaterial = stationMaterial(
    new THREE.MeshStandardMaterial({ color: 0x8a8c90, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide }),
    0,
    0,
  );
  const group = new THREE.Group();
  group.add(new THREE.Mesh(land, landMaterial), new THREE.Mesh(hull, hullMaterial));
  for (const side of [1, -1]) {
    const edge = new THREE.Mesh(wallGeometry, wallMaterial);
    edge.position.y = (side * width) / 2;
    group.add(edge);
  }
  const materials = [landMaterial, hullMaterial, wallMaterial];
  return {
    object: group,
    update(light: THREE.Vector3, camera: THREE.Camera, shine?: Planetshine, lighting = LIGHTING.natural) {
      lightMaterials(materials, light, camera, shine, lighting);
    },
    dispose() {
      land.dispose();
      hull.dispose();
      wallGeometry.dispose();
      landMap.dispose();
      hullMap.dispose();
      for (const material of materials) material.dispose();
    },
  };
}

// --- The Expanse's Ring --------------------------------------------------------------------------

/**
 * The Ring's band, as the series shows it from outside: grey, grainy, flecked with blue -- not
 * plated, as Halo's or Rama's hulls are: grown by the protomolecule, not built -- in fine streaks
 * around it. Around (u) seamless, as the noise is sampled on a circle; across (v) its width.
 */
function gateBandTexture(): THREE.DataTexture {
  const width = 4096;
  const height = 32;
  return madeColourTexture(width, height, (x, y, out, i) => {
    const angle = (2 * Math.PI * x) / width;
    const across = y / (height - 1);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    // Streaks along the band, and a fine grain over them.
    const streak = fbm(c * 60 + 7, s * 60 + 3, across * 2, 4);
    const grain = valueNoise(c * 900 + 1, s * 900 + 9, across * 40);
    const grey = 70 + 60 * streak + 50 * (grain - 0.5);
    // Flecks of blue, here and there.
    const fleck = Math.max(0, fbm(c * 25 + 40, s * 25 + 17, across, 3) - 0.62) * 4;
    out[i] = Math.round(Math.max(0, Math.min(255, grey * (1 - 0.35 * fleck))));
    out[i + 1] = Math.round(Math.max(0, Math.min(255, grey * (1 - 0.15 * fleck))));
    out[i + 2] = Math.round(Math.max(0, Math.min(255, grey * 1.08 + 70 * fleck)));
  });
}

/**
 * The Expanse's Ring: a thin hoop `widthOverDiameter` along its axis and `depthOverDiameter` deep,
 * for its diameter of one, its axis along +y -- the up it is posed with, toward the Sun. Open: from
 * outside the stars show through it, as the series shows it; the slow zone within is not drawn. Its
 * proportions are the drawing's, after the series: the canon gives only its diameter.
 */
export function createGate(widthOverDiameter: number, depthOverDiameter: number): FictionObject {
  const outer = 0.5;
  const inner = outer - depthOverDiameter;
  const width = widthOverDiameter;
  const segments = 1024;
  const outside = new THREE.CylinderGeometry(outer, outer, width, segments, 1, true);
  const inside = new THREE.CylinderGeometry(inner, inner, width, segments, 1, true);
  const face = new THREE.RingGeometry(inner, outer, segments, 1);
  face.rotateX(-Math.PI / 2);
  const bandMap = gateBandTexture();
  const bandMaterial = stationMaterial(
    new THREE.MeshStandardMaterial({ map: bandMap, roughness: 0.85, metalness: 0.2, side: THREE.DoubleSide }),
    0,
    0,
  );
  const group = new THREE.Group();
  group.add(new THREE.Mesh(outside, bandMaterial), new THREE.Mesh(inside, bandMaterial));
  for (const side of [1, -1]) {
    const edge = new THREE.Mesh(face, bandMaterial);
    edge.position.y = (side * width) / 2;
    group.add(edge);
  }
  return {
    object: group,
    update(light: THREE.Vector3, camera: THREE.Camera, shine?: Planetshine, lighting = LIGHTING.natural) {
      lightMaterials([bandMaterial], light, camera, shine, lighting);
    },
    dispose() {
      outside.dispose();
      inside.dispose();
      face.dispose();
      bandMap.dispose();
      bandMaterial.dispose();
    },
  };
}

// --- A pyramid ------------------------------------------------------------------------------------

/**
 * A square pyramid standing on its base, Prey: Mooncrash's Pytheas Labs as the game shows it: steep
 * faces of white plating. Height 1 along +y, its base 1.4 across, centred on its middle.
 */
export function createPyramid(): FictionObject {
  // Four sides: a cone's radius to a corner, its faces turned square to x and z.
  const geometry = new THREE.ConeGeometry(1.4 / Math.SQRT2, 1, 4, 1);
  geometry.rotateY(Math.PI / 4);
  geometry.computeVertexNormals();
  const material = stationMaterial(new THREE.MeshStandardMaterial({ color: 0xd8d6d0, roughness: 0.5, metalness: 0.3, flatShading: true }), 0, 0);
  const mesh = new THREE.Mesh(geometry.toNonIndexed(), material);
  mesh.geometry.computeVertexNormals();
  geometry.dispose();
  return {
    object: mesh,
    update(light: THREE.Vector3, camera: THREE.Camera, shine?: Planetshine, lighting = LIGHTING.natural) {
      lightMaterials([material], light, camera, shine, lighting);
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}
