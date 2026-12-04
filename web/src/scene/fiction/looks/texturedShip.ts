import * as THREE from 'three';

import { LIGHTING } from '../../shading.ts';
import { gltfLoader, modelUrl } from '../../craftModels.ts';
import type { FictionObject } from '../fictionLooks.ts';
import type { Planetshine } from './shipMaterial.ts';

/**
 * The fictional ships drawn from models given to the project, each with its own textures (the Hail
 * Mary, drawn by our own ship shader, aside: looks/hailMary.ts).
 *
 * The Death Stars (Star Wars; core/starWars.ts), from two models given by their authors, friends of
 * Maxi's (models-source/death-star*\/SOURCE.md):
 * - the first, SebastianSosnowski's "Death Star - Star Wars" (Sketchfab, CC BY-NC-ND 4.0), used as
 *   it is -- its geometry and materials unchanged, its 4096-pixel textures re-encoded as 2048-pixel
 *   WebP (a format change, models-source/death-star/build.mjs), 3.0 MB;
 * - the second, N8's "Death Star II" (Sketchfab, CC BY 4.0), half-built as in the film, its
 *   textures the same way at quality 70, 8.8 MB, and its darkest materials lifted (baseFloor).
 *
 * Alien's Nostromo (doclusifer2's "Crucero Remolcador Nostromo", CC BY 4.0) and Star Trek's
 * Enterprise in its Kelvin-timeline form (LoganRolphh's "Star trek online | U.S.S. Enterprise
 * (Kelvin)", CC BY 4.0): models-source/nostromo, models-source/enterprise-kelvin.
 *
 * Interstellar's Endurance (devPilot's "Interstellar | Endurance [High Fidelity]"), Ranger
 * (ReiSakisaka's "Interstellar Ranger") and Lander (Crusty Bread's "Lander exterior model from
 * Interstellar"), and 2001's Discovery (uperesito's "Discovery 1"), all CC BY 4.0:
 * models-source/endurance, ranger, lander, discovery.
 *
 * **Drawn with their own textures, lit by their own star.** The scene's one light is a point at the
 * Sun with no falloff (SolarSystem.tsx), right for the Solar System and wrong 480 million light
 * years away. So each of the model's materials becomes a small shader of ours reading the same
 * maps -- colour, normal (perturbed by screen-space derivatives: the files carry no tangents),
 * roughness and metal, the emissive city lights -- lit from the direction `update` is handed each
 * frame (the station's star, SolarSystem.tsx), with the lighting mode's ambient and its world's
 * light on its night side, as the Hail Mary's shader is (shipMaterial.ts).
 *
 * **Its axes.** Normalised to a size of 1 about its centre -- a station's diameter, a ship's length --
 * turned so what leads looks along +z: a Death Star's superlaser dish, which the scene points at what
 * it aims at (core/hailMary.ts Station.pose); a ship's bow, which it points along its motion.
 */

export type TexturedDesign =
  | 'death-star'
  | 'death-star-ii'
  | 'nostromo'
  | 'enterprise-kelvin'
  | 'endurance'
  | 'ranger'
  | 'lander'
  | 'discovery';

interface ModelFrame {
  readonly file: string;
  /** Its centre in the file's units. */
  readonly centre: THREE.Vector3;
  /** Its size in the file's units: a station's diameter, a ship's length -- drawn as 1. */
  readonly size: number;
  /** What leads, in the file's frame: a dish's axis, a bow's direction. Turned onto +z. */
  readonly forward: THREE.Vector3;
  /** Which way is up in the file's frame, kept up about +z; absent, any roll. */
  readonly up?: THREE.Vector3;
  /** How bright the city lights are, against the star's light on the day side. */
  readonly emissiveGain: number;
  /**
   * The gain for a glow: a material the file marks brighter than its emissive colour (glTF
   * KHR_materials_emissive_strength above 1) or a see-through emissive one -- the Enterprise's
   * Bussard domes and the blue cage over them; absent, emissiveGain. Kept apart so a glow can be
   * bright, as a viewer's bloom shows it, while the hull's small lamps stay small.
   */
  readonly glowGain?: number;
  /**
   * Within one map, a saturated colour's gain apart from white's: the Enterprise's hull map holds both
   * the deflector's blue glow and its white lamps. 0 or absent, one gain for all of a map.
   */
  readonly colourGlowGain?: number;
  /**
   * The least a material's base colour factor is drawn at, as a share: a factor f is drawn as
   * floor + (1 - floor) f. The second model's author darkened most of its parts to 0 to 0.17 over
   * one grey texture -- fine under a viewer's all-round light, black under one star. 0 keeps the
   * file's own.
   */
  readonly baseFloor: number;
  /** Nodes of the file left out by name (prefix): parts that draw wrong here and nowhere else matter. */
  readonly hide?: readonly string[];
}

const FRAMES: Readonly<Record<TexturedDesign, ModelFrame>> = {
  // A sphere of radius 50 at the origin, its pole along +y; the dish (the mesh "misa", Polish for
  // "bowl") centred at (0.09, 16.93, 42.86): 21.5 degrees north, facing +z. Measured from the file.
  'death-star': {
    file: 'fiction/death-star.glb',
    centre: new THREE.Vector3(0, 0, 0),
    size: 100,
    forward: new THREE.Vector3(0, 16.93, 42.86).normalize(),
    emissiveGain: 0.6,
    // Used as it is (CC BY-NC-ND): every factor is already 1.
    baseFloor: 0,
  },
  // Bounds (-387.9, -375.0, -390.0) to (358.0, 371.9, 355.6), its equator at y = -1: the middle of
  // the box, and its widest extent. The dish: where the hull's vertices sit well inside the sphere
  // (0.6 to 0.92 of its radius) away from the poles' exposed column -- 50 to 80 degrees from +y,
  // about longitude 0: 30 degrees north, facing +x. Measured from the file.
  'death-star-ii': {
    file: 'fiction/death-star-ii.glb',
    centre: new THREE.Vector3(-14.9, -1.5, -17.2),
    size: 746,
    forward: new THREE.Vector3(Math.sin(Math.PI / 3), Math.cos(Math.PI / 3), 0),
    emissiveGain: 0.6,
    // CC BY: adapted, and said so. The finished hull stays the lightest, the skeleton darker.
    baseFloor: 0.3,
  },
  // Bounds (-329.8, 414.6, -647.1) to (327.6, 716.4, 161.1): 808 long along z. Which end is the
  // bow is read from the file in the app (forward). Measured from the file.
  nostromo: {
    file: 'fiction/nostromo.glb',
    centre: new THREE.Vector3(-1.08, 565.5, -243.0),
    size: 808.2,
    forward: new THREE.Vector3(0, 0, -1),
    up: new THREE.Vector3(0, 1, 0),
    emissiveGain: 0.6,
    baseFloor: 0,
  },
  // Bounds (-8.34, -6.18, -21.08) to (8.34, 1.82, 14.61): 35.7 long along z, the saucer toward +z.
  // The nacelles' Bussard domes glow blue at glowGain (their own strength 5, under a half-black
  // shell); the hull's lamps at the others' gain -- at 4 they stood out as white squares.
  'enterprise-kelvin': {
    file: 'fiction/enterprise-kelvin.glb',
    centre: new THREE.Vector3(0, -2.18, -3.24),
    size: 35.69,
    forward: new THREE.Vector3(0, 0, 1),
    up: new THREE.Vector3(0, 1, 0),
    emissiveGain: 0.6,
    glowGain: 24,
    // The deflector's blue, in the hull's own map with the white lamps.
    colourGlowGain: 24,
    baseFloor: 0,
    // The saucer's overlay of flat arrows and panels (224 triangles over the hull, the white corner of
    // its light texture): white blocks here, not seen on Sketchfab's view of the same file -- left out,
    // an adaptation the model's CC BY allows (Maxi, 2026-11-28: "y sigue teniendo esto").
    hide: ['Mset.016'],
  },
  // Bounds (-18.21, -43.68, -43.68) to (10.88, 43.68, 43.68): the ring in the yz plane, 87.36
  // across, its axis along x -- drawn 64 m across. It goes axis first, the end it docks at (+x)
  // leading. Measured from the file.
  endurance: {
    file: 'fiction/endurance.glb',
    centre: new THREE.Vector3(-3.665, 0, 0),
    size: 87.356,
    forward: new THREE.Vector3(1, 0, 0),
    up: new THREE.Vector3(0, 1, 0),
    emissiveGain: 0.6,
    baseFloor: 0,
  },
  // Bounds (933.8, 321.0, -4417.2) to (1540.3, 542.7, -2514.2): 1903 long along z, 607 wide, 222
  // high. The thin wedge of the nose toward +z, the engines' thick block toward -z. Measured from the file.
  ranger: {
    file: 'fiction/ranger.glb',
    centre: new THREE.Vector3(1237.05, 431.85, -3465.71),
    size: 1902.96,
    forward: new THREE.Vector3(0, 0, 1),
    up: new THREE.Vector3(0, 1, 0),
    emissiveGain: 0.6,
    baseFloor: 0,
  },
  // Bounds (-0.501, -0.165, -0.657) to (0.508, 0.171, 0.743): 1.4 long along z, the four nozzles
  // at +z, its hatch on top (+y). Measured from the file.
  lander: {
    file: 'fiction/lander.glb',
    centre: new THREE.Vector3(0.004, 0.003, 0.043),
    size: 1.4,
    forward: new THREE.Vector3(0, 0, -1),
    up: new THREE.Vector3(0, 1, 0),
    emissiveGain: 0.6,
    baseFloor: 0,
  },
  // Bounds (-61.6, -57.9, -535.1) to (61.6, 58.5, 533.7): 1068.8 long along z, the command sphere
  // (114 across) at +z, the engines and their radiators at -z. Measured from the file.
  discovery: {
    file: 'fiction/discovery.glb',
    centre: new THREE.Vector3(-0.002, 0.304, -0.741),
    size: 1068.79,
    forward: new THREE.Vector3(0, 0, 1),
    up: new THREE.Vector3(0, 1, 0),
    emissiveGain: 0.6,
    baseFloor: 0,
  },
};

const VERTEX_SHADER = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  // The texture coordinates' own transform (KHR_texture_transform): a quantised model's are stored
  // scaled to integers and brought back by it -- left out, every map is read in the wrong place.
  uniform mat3 uUvTransform;
  varying vec2 vUv;
  varying vec3 vViewPosition;
  varying vec3 vNormal;
  void main() {
    vUv = (uUvTransform * vec3(uv, 1.0)).xy;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform sampler2D uMap;
  uniform sampler2D uNormalMap;
  uniform sampler2D uRoughMetal;
  uniform sampler2D uEmissiveMap;
  uniform vec4 uBaseColor;
  uniform vec3 uEmissive;
  uniform vec4 uHas; // map, normal map, rough/metal map, emissive map
  uniform vec2 uRoughMetalFactor;
  uniform float uAlphaTest;
  uniform vec3 uLight;
  uniform float uIrradiance;
  uniform float uAmbient;
  uniform vec3 uFillDirection;
  uniform vec3 uFillColor;
  uniform float uFillIrradiance;
  uniform float uEmissiveGain;
  uniform float uColourGlowGain;
  uniform float uBlend;
  varying vec2 vUv;
  varying vec3 vViewPosition;
  varying vec3 vNormal;

  // A tangent-space normal map applied without tangents (Mikkelsen 2010, as three's
  // perturbNormal2Arb): the frame from the derivatives of position and texture coordinates.
  vec3 perturb(vec3 position, vec3 normal, vec3 mapNormal, vec2 uv) {
    vec3 q0 = dFdx(position);
    vec3 q1 = dFdy(position);
    vec2 st0 = dFdx(uv);
    vec2 st1 = dFdy(uv);
    vec3 q1perp = cross(q1, normal);
    vec3 q0perp = cross(normal, q0);
    vec3 t = q1perp * st0.x + q0perp * st1.x;
    vec3 b = q1perp * st0.y + q0perp * st1.y;
    float det = max(dot(t, t), dot(b, b));
    float s = det == 0.0 ? 0.0 : inversesqrt(det);
    return normalize(t * (mapNormal.x * s) + b * (mapNormal.y * s) + normal * mapNormal.z);
  }

  void main() {
    #include <logdepthbuf_fragment>
    vec4 base = uBaseColor;
    if (uHas.x > 0.5) base *= texture2D(uMap, vUv);
    if (base.a < uAlphaTest) discard;
    vec3 albedo = base.rgb;

    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    if (uHas.y > 0.5) {
      vec3 mapNormal = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;
      n = perturb(-vViewPosition, n, mapNormal, vUv);
    }
    float rough = uRoughMetalFactor.x;
    float metal = uRoughMetalFactor.y;
    if (uHas.z > 0.5) {
      vec4 rm = texture2D(uRoughMetal, vUv);
      rough *= rm.g;
      metal *= rm.b;
    }
    rough = clamp(rough, 0.05, 1.0);

    vec3 v = normalize(-vViewPosition);
    vec3 l = uLight;
    vec3 h = normalize(l + v);
    float nl = max(dot(n, l), 0.0);
    float nv = max(dot(n, v), 1e-3);
    float nh = max(dot(n, h), 0.0);
    float vh = max(dot(v, h), 0.0);
    vec3 f0 = mix(vec3(0.04), albedo, metal);
    vec3 fresnel = f0 + (1.0 - f0) * pow(1.0 - vh, 5.0);
    float a = rough * rough;
    float a2 = a * a;
    float d = a2 / (PI * pow(nh * nh * (a2 - 1.0) + 1.0, 2.0));
    float k = a * 0.5;
    float visibility = 0.25 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k));
    vec3 diffuse = (1.0 - metal) * (1.0 - fresnel) * albedo / PI;
    vec3 radiance = (diffuse + d * visibility * fresnel) * uIrradiance * nl;

    // Its world's lit face on its night side, Lambert: broad and soft.
    if (uFillIrradiance > 0.0) {
      radiance += diffuse * uFillColor * uFillIrradiance * uIrradiance * max(dot(n, uFillDirection), 0.0);
    }
    // The lighting mode's ambient: none under Natural.
    radiance += (diffuse + metal * f0 / PI) * uAmbient;

    // Its own lights, in their own colour: seen on the night side, lost in the day. At a fixed level
    // -- the Natural star's 5 times 0.05 -- not the lighting mode's star: under Flood that is 0.39,
    // and a lamp is not dimmer because the scene is floodlit.
    vec3 emissive = uEmissive;
    if (uHas.w > 0.5) emissive *= texture2D(uEmissiveMap, vUv).rgb;
    float gain = uEmissiveGain;
    if (uColourGlowGain > 0.0) {
      // A coloured glow (the Enterprise's deflector, blue) apart from the white lamps beside it in
      // the same map: by its saturation, the lamps kept small, the glow bright.
      float top = max(max(emissive.r, emissive.g), emissive.b);
      float chroma = top - min(min(emissive.r, emissive.g), emissive.b);
      gain = mix(uEmissiveGain, uColourGlowGain, smoothstep(0.15, 0.45, chroma / max(top, 1e-4)));
    }
    radiance += emissive * gain * 0.25;

    gl_FragColor = vec4(radiance, uBlend > 0.5 ? base.a : 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** One of the model's materials, as ours: its maps, lit by `update`. */
export function stationMaterial(
  source: THREE.MeshStandardMaterial,
  emissiveGain: number,
  baseFloor: number,
  colourGlowGain = 0,
): THREE.ShaderMaterial {
  const lift = (f: number): number => baseFloor + (1 - baseFloor) * f;
  // One transform for all of a material's maps: the quantiser gives each of them the same.
  const first = source.map ?? source.normalMap ?? source.emissiveMap ?? source.roughnessMap ?? source.metalnessMap;
  first?.updateMatrix();
  const uvTransform = first === null ? new THREE.Matrix3() : first.matrix.clone();
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    side: source.side,
    // Glass and the like (alpha BLEND), drawn over what is behind it.
    transparent: source.transparent,
    depthWrite: !source.transparent,
    uniforms: {
      uMap: { value: source.map },
      uNormalMap: { value: source.normalMap },
      // glTF packs roughness in green and metalness in blue of one texture.
      uRoughMetal: { value: source.roughnessMap ?? source.metalnessMap },
      uEmissiveMap: { value: source.emissiveMap },
      uBaseColor: { value: new THREE.Vector4(lift(source.color.r), lift(source.color.g), lift(source.color.b), source.opacity) },
      uEmissive: { value: source.emissive.clone().multiplyScalar(source.emissiveIntensity) },
      uHas: {
        value: new THREE.Vector4(
          source.map === null ? 0 : 1,
          source.normalMap === null ? 0 : 1,
          source.roughnessMap === null && source.metalnessMap === null ? 0 : 1,
          source.emissiveMap === null ? 0 : 1,
        ),
      },
      uRoughMetalFactor: { value: new THREE.Vector2(source.roughness, source.metalness) },
      uAlphaTest: { value: source.alphaTest },
      uLight: { value: new THREE.Vector3(1, 0, 0) },
      uIrradiance: { value: LIGHTING.natural.sun },
      uAmbient: { value: LIGHTING.natural.ambient },
      uFillDirection: { value: new THREE.Vector3(0, -1, 0) },
      uFillColor: { value: new THREE.Color(1, 1, 1) },
      uFillIrradiance: { value: 0 },
      uEmissiveGain: { value: emissiveGain },
      uColourGlowGain: { value: colourGlowGain },
      uBlend: { value: source.transparent ? 1 : 0 },
      uUvTransform: { value: uvTransform },
    },
  });
}

const Z_AXIS = new THREE.Vector3(0, 0, 1);
const WHITE = new THREE.Color(1, 1, 1);

/** Points stationMaterial's materials at their light, in `camera`'s view space, with the lighting mode's star and ambient. */
export function lightMaterials(
  materials: readonly THREE.ShaderMaterial[],
  lightDirection: THREE.Vector3,
  camera: THREE.Camera,
  planetshine: Planetshine | undefined,
  lighting: { readonly sun: number; readonly ambient: number },
): void {
  for (const material of materials) {
    const u = material.uniforms;
    (u['uLight']!.value as THREE.Vector3).copy(lightDirection).transformDirection(camera.matrixWorldInverse);
    u['uIrradiance']!.value = lighting.sun;
    u['uAmbient']!.value = lighting.ambient;
    if (planetshine === undefined || planetshine.strength <= 0) {
      u['uFillIrradiance']!.value = 0;
    } else {
      (u['uFillDirection']!.value as THREE.Vector3).copy(planetshine.direction).transformDirection(camera.matrixWorldInverse);
      u['uFillIrradiance']!.value = planetshine.strength;
      (u['uFillColor']!.value as THREE.Color).copy(planetshine.color ?? WHITE);
    }
  }
}

/** A ship or station from its model, fetched on the first update, a unit in size, what leads along +z. */
export function createTexturedShip(design: TexturedDesign): FictionObject {
  const frame = FRAMES[design];
  const root = new THREE.Group();
  root.name = design;
  const materials: THREE.ShaderMaterial[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  let requested = false;
  let disposed = false;

  const fetchModel = (): void => {
    requested = true;
    gltfLoader()
      .then((loader) => loader.loadAsync(modelUrl(frame.file)))
      .then((gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        // The file's centre to the origin, a unit in size, what leads onto +z -- and, where the file
        // has an up, that up kept up (+y) about it.
        const turn = new THREE.Quaternion().setFromUnitVectors(frame.forward, Z_AXIS);
        if (frame.up !== undefined) {
          const up = frame.up.clone().applyQuaternion(turn);
          const roll = Math.atan2(up.x, up.y);
          turn.premultiply(new THREE.Quaternion().setFromAxisAngle(Z_AXIS, roll));
        }
        const holder = new THREE.Group();
        holder.quaternion.copy(turn);
        holder.scale.setScalar(1 / frame.size);
        model.position.copy(frame.centre).negate();
        holder.add(model);
        for (const prefix of frame.hide ?? []) {
          model.traverse((object) => {
            if (object.name.startsWith(prefix)) object.visible = false;
          });
        }
        model.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (!mesh.isMesh) return;
          const source = mesh.material as THREE.MeshStandardMaterial;
          const glows = source.emissiveIntensity > 1 || (source.transparent && source.emissiveMap !== null);
          const gain = glows ? (frame.glowGain ?? frame.emissiveGain) : frame.emissiveGain;
          const material = stationMaterial(source, gain, frame.baseFloor, glows ? 0 : (frame.colourGlowGain ?? 0));
          materials.push(material);
          geometries.push(mesh.geometry);
          mesh.material = material;
          // Its parts are inside the sphere's bounds; the scene's culling is by the whole.
          mesh.frustumCulled = false;
        });
        root.add(holder);
      })
      .catch((error: unknown) => {
        console.error(`Could not load the ${design} model`, error);
      });
  };

  return {
    object: root,
    update(lightDirection: THREE.Vector3, camera: THREE.Camera, planetshine?: Planetshine, lighting = LIGHTING.natural) {
      if (!requested) fetchModel();
      lightMaterials(materials, lightDirection, camera, planetshine, lighting);
    },
    dispose() {
      disposed = true;
      for (const material of materials) {
        for (const key of ['uMap', 'uNormalMap', 'uRoughMetal', 'uEmissiveMap']) {
          (material.uniforms[key]!.value as THREE.Texture | null)?.dispose();
        }
        material.dispose();
      }
      for (const geometry of geometries) geometry.dispose();
    },
  };
}
