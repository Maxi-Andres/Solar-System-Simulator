import * as THREE from 'three';

import { LIGHTING } from '../../shading.ts';
import type { FictionObject } from '../fictionLooks.ts';
import type { Planetshine } from './shipMaterial.ts';
import { lightMaterials, stationMaterial } from './texturedShip.ts';

/**
 * The fictional things drawn as plain shapes, our own, from what their works describe (no studio's
 * model): 2001's monoliths, Rama, Interstellar's wormhole. Each a unit in size along the scene's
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
