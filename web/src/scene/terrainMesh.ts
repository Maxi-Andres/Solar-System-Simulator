import type { BodyDefinition } from '@sss/tools/types';
import * as THREE from 'three';

import { buildTerrain, type Terrain, type TerrainHeader, type TerrainSite } from '../core/terrain.ts';
import { KM_PER_UNIT } from './scale.ts';
import { ellipsoidNormal, meshFramePointKm } from './surfaceGround.ts';

/**
 * The ground about a rover as it is (terrain.ts): a mesh through every point of the site's
 * heights, the orthophoto on it, lit by the Sun as the planet is.
 *
 * Its vertices are relative to the middle of the box, on the ellipsoid, in the planet mesh's own
 * frame -- small numbers, as the patch's are (surfaceGround.ts), which hangs it from the craft.
 */

const pending = new Map<string, Promise<Terrain>>();

/** How far below its edge the curtain about the fine ground reaches, metres. */
const SKIRT_M = 150;

/** Over how much of its edge the orthophoto is blended into the planet's own map, metres. */
const FADE_M = 1000;

/** A site's ground, fetched once: its heights and header now, its orthophoto when drawn. */
export function loadTerrain(
  site: TerrainSite,
  host: BodyDefinition,
  base: string = import.meta.env.BASE_URL,
): Promise<Terrain> {
  let promise = pending.get(site.id);
  if (promise === undefined) {
    const folder = `${base}terrain/${site.id}/`;
    const binary = (file: string): Promise<ArrayBuffer> =>
      fetch(`${folder}${file}`).then((response) => {
        if (!response.ok) throw new Error(`${site.id} ${file}: HTTP ${response.status}`);
        return response.arrayBuffer();
      });
    promise = Promise.all([
      fetch(`${folder}terrain.json`).then((response) => {
        if (!response.ok) throw new Error(`${site.id} terrain.json: HTTP ${response.status}`);
        return response.json() as Promise<TerrainHeader>;
      }),
      binary('heights.bin'),
      binary('context.bin'),
    ]).then(([header, heights, context]) =>
      buildTerrain(
        site,
        header,
        new Uint16Array(heights),
        new Int16Array(context),
        `${folder}ortho.webp`,
        host.radiusEquatorialKm,
      ),
    );
    // A failure is not kept: the next frame that wants it asks again.
    promise.catch(() => pending.delete(site.id));
    pending.set(site.id, promise);
  }
  return promise;
}

/** Each site asked for, and when its last try failed, ms: tried again a minute after. */
const requested = new Map<string, number | null>();
const RETRY_AFTER_MS = 60_000;

/**
 * Fetches a site's ground once and hands it to the store, which stands the craft on it from
 * then. A failure is logged, and asked again a minute on if it is still wanted.
 */
export function requestTerrain(
  site: TerrainSite,
  host: BodyDefinition,
  store: { addTerrain(terrain: Terrain): void },
): void {
  const failedAt = requested.get(site.id);
  if (failedAt === null || (failedAt !== undefined && Date.now() - failedAt < RETRY_AFTER_MS)) {
    return;
  }
  requested.set(site.id, null);
  loadTerrain(site, host).then(
    (terrain) => store.addTerrain(terrain),
    (error: unknown) => {
      requested.set(site.id, Date.now());
      console.error(`Could not load the ground at ${site.id}`, error);
    },
  );
}

/**
 * The mesh's geometry and where its origin is: the middle of the box on the ellipsoid, in the
 * planet mesh's frame, km.
 */
export function terrainGeometry(
  host: BodyDefinition,
  terrain: Terrain,
  mapOriginDeg: number,
): { readonly geometry: THREE.BufferGeometry; readonly originKm: THREE.Vector3 } {
  const { rows, columns, liftM } = terrain;
  const originKm = meshFramePointKm(
    host,
    (terrain.latMinDeg + terrain.latMaxDeg) / 2,
    (terrain.lonMinDeg + terrain.lonMaxDeg) / 2,
    mapOriginDeg,
  );
  // The grid, then its edge again SKIRT_M lower: a curtain hung from the edge, which hides any
  // gap between it and the coarser ground it meets.
  const ring: number[] = [];
  for (let column = 0; column < columns; column += 1) ring.push(column);
  for (let row = 1; row < rows; row += 1) ring.push(row * columns + columns - 1);
  for (let column = columns - 2; column >= 0; column -= 1) ring.push((rows - 1) * columns + column);
  for (let row = rows - 2; row > 0; row -= 1) ring.push(row * columns);
  const count = rows * columns + ring.length;
  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  // Where the planet's own map has each point, as the patch lays it out (surfaceGround.ts).
  const planetUvs = new Float32Array(count * 2);
  const turns = Math.floor(((terrain.lonMinDeg + terrain.lonMaxDeg) / 2 - mapOriginDeg) / 360) * 360;
  const place = (k: number, lat: number, lon: number, liftKm: number, u: number, v: number): void => {
    planetUvs[k * 2] = (lon - mapOriginDeg - turns) / 360;
    planetUvs[k * 2 + 1] = (lat + 90) / 180;
    const point = meshFramePointKm(host, lat, lon, mapOriginDeg);
    point.addScaledVector(ellipsoidNormal(host, point), liftKm).sub(originKm);
    positions[k * 3] = point.x / KM_PER_UNIT;
    positions[k * 3 + 1] = point.y / KM_PER_UNIT;
    positions[k * 3 + 2] = point.z / KM_PER_UNIT;
    // North at the top of the image, which the loader turns so v = 1 is its top row.
    uvs[k * 2] = u;
    uvs[k * 2 + 1] = v;
  };
  const latOf = (row: number): number => terrain.latMaxDeg - ((terrain.latMaxDeg - terrain.latMinDeg) * row) / (rows - 1);
  const lonOf = (column: number): number => terrain.lonMinDeg + ((terrain.lonMaxDeg - terrain.lonMinDeg) * column) / (columns - 1);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const k = row * columns + column;
      place(k, latOf(row), lonOf(column), liftM[k]! / 1000, column / (columns - 1), 1 - row / (rows - 1));
    }
  }
  ring.forEach((k, i) => {
    const row = Math.floor(k / columns);
    const column = k % columns;
    place(rows * columns + i, latOf(row), lonOf(column), (liftM[k]! - SKIRT_M) / 1000, column / (columns - 1), 1 - row / (rows - 1));
  });
  const indices = new Uint32Array(((rows - 1) * (columns - 1) + ring.length) * 6);
  let i = 0;
  for (let row = 0; row < rows - 1; row += 1) {
    for (let column = 0; column < columns - 1; column += 1) {
      const a = row * columns + column; // north-west
      const b = a + columns; // south-west
      // Counter-clockwise seen from above, split on south-west to north-east: terrainLiftM's.
      indices.set([a, b, a + 1, a + 1, b, b + 1], i);
      i += 6;
    }
  }
  // The ring runs clockwise seen from above (east along the north edge first): each quad's
  // outer face is the one turned to the outside.
  for (let j = 0; j < ring.length; j += 1) {
    const top0 = ring[j]!;
    const top1 = ring[(j + 1) % ring.length]!;
    const low0 = rows * columns + j;
    const low1 = rows * columns + ((j + 1) % ring.length);
    indices.set([top0, top1, low0, low0, top1, low1], i);
    i += 6;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('planetUv', new THREE.BufferAttribute(planetUvs, 2));
  // The ground's normals from the grid alone, so its edge is not bent by the curtain's faces.
  const gridCount = (rows - 1) * (columns - 1) * 6;
  geometry.setIndex(new THREE.BufferAttribute(indices.subarray(0, gridCount), 1));
  geometry.computeVertexNormals();
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  // The curtain lit as the ground it hangs from, not as a wall: from above it reads as more of
  // that ground, not as a dark rim.
  const normals = geometry.getAttribute('normal') as THREE.BufferAttribute;
  ring.forEach((k, j) => {
    const low = rows * columns + j;
    normals.setXYZ(low, normals.getX(k), normals.getY(k), normals.getZ(k));
  });
  // Hung from the craft and drawn only near it: never worth culling.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
  return { geometry, originKm };
}

/**
 * A site's mesh, built once and kept: two craft on the same ground share it, and only one draws
 * it at a time (see surfaceGround.ts). The geometry is the planet mesh's frame for one origin of
 * its map, which does not change for a planet; another origin builds another.
 */
const meshes = new Map<Terrain, { readonly mapOriginDeg: number; readonly mesh: THREE.Mesh; readonly originKm: THREE.Vector3 }>();

export function terrainMesh(
  host: BodyDefinition,
  terrain: Terrain,
  mapOriginDeg: number,
  hostMaterial: THREE.Material,
): { readonly mesh: THREE.Mesh; readonly originKm: THREE.Vector3 } {
  let entry = meshes.get(terrain);
  if (entry === undefined || entry.mapOriginDeg !== mapOriginDeg) {
    if (entry !== undefined) {
      entry.mesh.removeFromParent();
      entry.mesh.geometry.dispose();
      const material = entry.mesh.material as THREE.MeshStandardMaterial;
      material.map?.dispose();
      material.dispose();
    }
    const { geometry, originKm } = terrainGeometry(host, terrain, mapOriginDeg);
    const mesh = new THREE.Mesh(geometry, terrainMaterial(terrain));
    mesh.frustumCulled = false;
    entry = { mapOriginDeg, mesh, originKm };
    meshes.set(terrain, entry);
  }
  // The planet's map, as it is drawn now: it is swapped for a finer one as the camera nears.
  const planet = hostMaterial as THREE.MeshStandardMaterial;
  const uniforms = (entry.mesh.material as THREE.MeshStandardMaterial).userData as TerrainUniforms;
  uniforms.uPlanetMap.value = planet.map ?? null;
  uniforms.uPlanetColor.value.copy(planet.color ?? WHITE);
  return entry;
}

interface TerrainUniforms {
  uPlanetMap: { value: THREE.Texture | null };
  uPlanetColor: { value: THREE.Color };
  uFade: { value: THREE.Vector2 };
}

const WHITE = new THREE.Color(1, 1, 1);

/**
 * The orthophoto as a material: diffuse, no shine, the planet's. Over the last FADE_M to the
 * box's edge it is blended into the planet's own map there, as the patch about it shows it.
 */
export function terrainMaterial(terrain: Terrain): THREE.MeshStandardMaterial {
  // Not drawn until its image is there: the plain ellipsoid's ground is under it meanwhile.
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, visible: false });
  const cos = Math.cos((((terrain.latMinDeg + terrain.latMaxDeg) / 2) * Math.PI) / 180);
  const uniforms: TerrainUniforms = {
    uPlanetMap: { value: null },
    uPlanetColor: { value: new THREE.Color(1, 1, 1) },
    // The fade's width in the box's own u and v.
    uFade: {
      value: new THREE.Vector2(
        FADE_M / ((terrain.lonMaxDeg - terrain.lonMinDeg) * terrain.metresPerDeg * cos),
        FADE_M / ((terrain.latMaxDeg - terrain.latMinDeg) * terrain.metresPerDeg),
      ),
    },
  };
  material.userData = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec2 planetUv;\nvarying vec2 vPlanetUv;\nvarying vec2 vBoxUv;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlanetUv = planetUv;\nvBoxUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D uPlanetMap;\nuniform vec3 uPlanetColor;\nuniform vec2 uFade;\nvarying vec2 vPlanetUv;\nvarying vec2 vBoxUv;',
      )
      .replace(
        '#include <map_fragment>',
        [
          '#include <map_fragment>',
          'vec2 fromEdge = min(vBoxUv, 1.0 - vBoxUv) / uFade;',
          // Where the photo has nothing -- transparent, at the edges of a camera's strip -- the
          // planet's own map, as at the box's edge.
          'float own = smoothstep(0.0, 1.0, min(fromEdge.x, fromEdge.y)) * diffuseColor.a;',
          'diffuseColor.a = 1.0;',
          'diffuseColor.rgb = mix(texture2D(uPlanetMap, vPlanetUv).rgb * uPlanetColor, diffuseColor.rgb, own);',
        ].join('\n'),
      );
  };
  new THREE.TextureLoader().load(terrain.orthoUrl, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    material.map = texture;
    material.visible = true;
    material.needsUpdate = true;
  });
  return material;
}
