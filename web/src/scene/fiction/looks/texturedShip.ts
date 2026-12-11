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
 * Prey's Talos I (DozzaBB's "Talos One - 2022", Thingiverse, CC BY-SA): a print kit joined into one
 * model and painted, its STLs having no maps -- models-source/talos-i.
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
  | 'millennium-falcon'
  | 'nostromo'
  | 'enterprise-kelvin'
  | 'endurance'
  | 'ranger'
  | 'lander'
  | 'discovery'
  | 'talos-i'
  | 'rx-78-2'
  | 'zaku-ii'
  | 'bfg-10000'
  | 'brethren-moon'
  | 'battle-barge'
  | 'strike-cruiser'
  | 'omnissiah'
  | 'firestorm'
  | 'colony-open'
  | 'colony-closed';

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
  /**
   * A model painted by hand (models-source/warhammer/build.mjs), its paint in its vertices: the
   * shader adds its plating's panels and lit windows where the paint's alpha is 1, and its engines'
   * glow where it is a half, each in the model's own units and axes (forward, up).
   */
  readonly painted?: true;
  /**
   * A model painted by kind (models-source/warhammer/build.mjs): each kind's colour, linear RGB, in
   * the build's order -- flank, deck, keel, band, recess, gilt, prow, ram, engine. One file, painted
   * in each ship's own colours.
   */
  readonly palette?: Palette;
}

type Rgb = readonly [number, number, number];
type Palette = readonly [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];

const ENGINE: Rgb = [0.55, 0.75, 1.0];
const GOLD: Rgb = [0.5, 0.3, 0.09];
const BRONZE: Rgb = [0.2, 0.1, 0.045];
/**
 * The Warhammer 40,000 ships' paints, linear RGB albedo. The Imperial Fists' and the Navy's measured
 * off Battlefleet Gothic: Armada's own stills (the photos on their about pages) and brought down from
 * lit, tonemapped values to a paint's; the Mechanicus's in Games Workshop's colours for it. Each: flank, deck, keel, band, recess, gilt, prow, ram, engine.
 */
const PALETTES = {
  imperialFists: [[0.38, 0.25, 0.085], [0.45, 0.31, 0.11], [0.12, 0.08, 0.05], [0.38, 0.25, 0.085], [0.02, 0.015, 0.012], BRONZE, [0.38, 0.25, 0.085], BRONZE, ENGINE],
  navy: [[0.038, 0.037, 0.043], [0.047, 0.046, 0.053], [0.015, 0.015, 0.018], [0.2, 0.01, 0.006], [0.012, 0.012, 0.014], GOLD, [0.2, 0.01, 0.006], GOLD, ENGINE],
  mechanicus: [[0.22, 0.012, 0.008], [0.26, 0.015, 0.01], [0.03, 0.025, 0.025], [0.05, 0.045, 0.04], [0.015, 0.012, 0.01], [0.35, 0.18, 0.06], [0.22, 0.012, 0.008], [0.35, 0.18, 0.06], ENGINE],
} satisfies Record<string, Palette>;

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
  // NintendObi-Wan's Millennium Falcon (CC BY 4.0, a remix of Stym's, CC BY-SA 4.0): it comes
  // banked, rolled 24 degrees and yawed 5.5, so its axes are the hull's principal ones -- its thinnest
  // the hull's up, its longest its length, 21.04 from the mandibles' tips (+z) to the stern, 15.50
  // wide and 4.77 high (34.52 m by 25.43 m by 7.8 m: the canon's 25.61 m wide and 7.8 m high). The
  // cockpit on the starboard side. Measured from the file (models-source/millennium-falcon/SOURCE.md).
  'millennium-falcon': {
    file: 'fiction/millennium-falcon.glb',
    centre: new THREE.Vector3(-0.179, 0.311, 2.299),
    size: 21.04,
    forward: new THREE.Vector3(-0.0951, 0.0485, 0.9943),
    up: new THREE.Vector3(0.4072, 0.9133, -0.0057),
    emissiveGain: 0.6,
    baseFloor: 0,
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
  // Bounds (-4.179, -1.955, -3.995) to (1.031, 1.253, 4.927): the tower 8.922 long along z, the
  // Arboretum's crown at +z, the labs' arms along x. Its broad face, -y, turned to look along +z --
  // the way the scene turns a thing at a Lagrange point, to the moon -- and the tower stood up (+y).
  // Painted, not textured: the kit's STLs carry no maps (models-source/talos-i/build.mjs).
  'talos-i': {
    file: 'fiction/talos-i.glb',
    centre: new THREE.Vector3(-1.574, -0.351, 0.466),
    size: 8.922,
    forward: new THREE.Vector3(0, -1, 0),
    up: new THREE.Vector3(0, 0, 1),
    emissiveGain: 0,
    baseFloor: 0,
  },
  // Gundam's mobile suits (models-source/gundam-mobile-suits/SOURCE.md), each stood up (+y) and
  // facing the way it leads (+z): the scene turns a mobile suit to its star. Measured from the built
  // files. Davix's RX-78 (CC BY 4.0): bounds (-2.081, -6.892, -4.618) to (5.264, 7.122, 5.122), 14.01
  // high to the top of the sabres on its back, its shield and rifle out to the sides; turned on
  // Sketchfab's turntable, so it faces (0.784, 0, 0.621), as seen in the app.
  'rx-78-2': {
    file: 'fiction/rx-78-2.glb',
    centre: new THREE.Vector3(1.591, 0.115, 0.252),
    size: 14.01,
    forward: new THREE.Vector3(0.784, 0, 0.621),
    up: new THREE.Vector3(0, 1, 0),
    emissiveGain: 0.6,
    baseFloor: 0,
  },
  // Kanin Pungeen's MS-06F (artoriusmodel, CC BY 4.0), its rig baked into the pose it stands in:
  // bounds (11.293, 1.387, -4.246) to (21.538, 19.170, 4.429), 17.78 high, its shield on its right
  // shoulder and its machine gun at its side; it faces (0.44, 0, 0.9), as seen in the app.
  'zaku-ii': {
    file: 'fiction/zaku-ii.glb',
    centre: new THREE.Vector3(16.415, 10.279, 0.092),
    size: 17.78,
    forward: new THREE.Vector3(0.44, 0, 0.9),
    up: new THREE.Vector3(0, 1, 0),
    emissiveGain: 0.6,
    baseFloor: 0,
  },
  // Hagia's colony (Sketchfab, CC BY 4.0): the cylinder along x, 1023 long (-511.5 to 511.5) and 147
  // across, its centre at the origin; the docking port and the mirrors' hinges at +x, the farm ring
  // (983 across) at -x; one mirror above (+y). The dock end turned to lead (+z), the mirror kept up.
  // Inside, its own emissive map of Earth's land and seas, seen through the windows. Measured from the file.
  'colony-open': {
    file: 'fiction/gundam-colony.glb',
    centre: new THREE.Vector3(0, 0, 0),
    size: 1023.06,
    forward: new THREE.Vector3(1, 0, 0),
    up: new THREE.Vector3(0, 1, 0),
    emissiveGain: 0.6,
    // The land inside (its own strength 1.6) seen through the glass, and the farm pods' lamps.
    glowGain: 4,
    baseFloor: 0,
  },
  // Side 3's closed type, the same model without its mirrors: THE ORIGIN's closed colonies have none,
  // lit by solar plants about them instead. Its windows stay: the model has no closed hull.
  'colony-closed': {
    file: 'fiction/gundam-colony.glb',
    centre: new THREE.Vector3(0, 0, 0),
    size: 1023.06,
    forward: new THREE.Vector3(1, 0, 0),
    up: new THREE.Vector3(0, 1, 0),
    emissiveGain: 0.6,
    glowGain: 4,
    baseFloor: 0,
    // three's loader drops the dots from node names (PropertyBinding.sanitizeNodeName).
    hide: ['Cylinder034', 'Cylinder035', 'Cylinder036'],
  },
  // GameHorizons' BFG-10000 (Sketchfab, CC BY): bounds (-759.7, -626.3, -977.6) to (566.0, 580.9,
  // 1302.0), its barrel 2279.6 long along z, the muzzle at +z, its turret's foot at -y. Measured
  // from the file. A thing on the ground stands with its middle half its length up (fictionPlacement.ts):
  // its centre is set that far above its foot, -626.3 + 2279.6 / 2, so it stands on the ground.
  'bfg-10000': {
    file: 'fiction/bfg-10000.glb',
    centre: new THREE.Vector3(-96.9, 513.5, 162.2),
    size: 2279.56,
    forward: new THREE.Vector3(0, 0, 1),
    up: new THREE.Vector3(0, 1, 0),
    emissiveGain: 1,
    baseFloor: 0,
  },
  // Christian Day's Brethren Moon (Sketchfab, CC BY), sculpted in Nomad: bounds (-1.45, -0.99, -0.70) to
  // (0.50, 0.67, 0.44), 1.95 long along x -- its head at +x, its tentacles trailing to -x. Its
  // colours in its vertices, no maps. The head turned to lead (+z). Measured from the file.
  'brethren-moon': {
    file: 'fiction/brethren-moon.glb',
    centre: new THREE.Vector3(-0.475, -0.16, -0.13),
    size: 1.95,
    forward: new THREE.Vector3(1, 0, 0),
    up: new THREE.Vector3(0, 1, 0),
    emissiveGain: 0,
    baseFloor: 0,
  },
  // The Warhammer 40,000 ships (models-source/warhammer/SOURCE.md), painted by kind in each ship's
  // own colours (PALETTES): bounds from the built files, each up along z. The battle barge is
  // jimjimjimmyjim's (his file is the game's Baleful Edict); the strike cruiser is his; the Firestorm
  // his; the Mechanicus ship MrMetalhorrore's.
  'battle-barge': {
    painted: true,
    palette: PALETTES.imperialFists,
    file: 'fiction/battle-barge.glb',
    centre: new THREE.Vector3(0, -0.142, 0.042),
    size: 1.082,
    forward: new THREE.Vector3(0, -1, 0),
    up: new THREE.Vector3(0, 0, 1),
    emissiveGain: 0,
    baseFloor: 0,
  },
  'strike-cruiser': {
    painted: true,
    palette: PALETTES.imperialFists,
    file: 'fiction/strike-cruiser.glb',
    centre: new THREE.Vector3(94272.7, 5157.5, 60551.1),
    size: 1113255.7,
    forward: new THREE.Vector3(-1, 0, 0),
    up: new THREE.Vector3(0, 0, 1),
    emissiveGain: 0,
    baseFloor: 0,
  },
  'firestorm': {
    painted: true,
    palette: PALETTES.navy,
    file: 'fiction/firestorm.glb',
    centre: new THREE.Vector3(0, -0.825, 12.04),
    size: 55,
    forward: new THREE.Vector3(0, -1, 0),
    up: new THREE.Vector3(0, 0, 1),
    emissiveGain: 0,
    baseFloor: 0,
  },
  'omnissiah': {
    painted: true,
    palette: PALETTES.mechanicus,
    file: 'fiction/omnissiah.glb',
    centre: new THREE.Vector3(248.5, 351, -103.5),
    size: 6335,
    forward: new THREE.Vector3(1, 0, 0),
    up: new THREE.Vector3(0, 0, 1),
    emissiveGain: 0,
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
  #ifdef USE_COLOR
    varying vec3 vColor;
  #endif
  #ifdef PAINTED
    varying vec3 vObject;
    varying vec3 vObjectNormal;
    varying float vMark;
  #endif
  void main() {
    vUv = (uUvTransform * vec3(uv, 1.0)).xy;
    #ifdef PAINTED
      vObject = position;
      vObjectNormal = normal;
      #ifdef USE_COLOR_ALPHA
        vMark = color.a;
      #else
        vMark = 0.0;
      #endif
    #endif
    #ifdef USE_COLOR
      // Its colour's red, green and blue, whether it carries an alpha too (USE_COLOR_ALPHA) or not.
      vColor = color.rgb;
    #endif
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
  #ifdef USE_COLOR
    varying vec3 vColor;
  #endif
  #ifdef PALETTE
    uniform vec3 uPalette[9];
  #endif
  #ifdef PAINTED
    uniform vec3 uUpObject;
    uniform vec3 uForwardObject;
    uniform float uCell;
    varying vec3 vObject;
    varying vec3 vObjectNormal;
    varying float vMark;
    float hash2(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }
    float hash3(vec3 p) {
      return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
    }
    // Value noise, 0 to 1, smooth between the lattice's points.
    float noise3(vec3 p) {
      vec3 i = floor(p);
      vec3 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
        mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
        f.z);
    }
  #endif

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
    #ifdef USE_COLOR
      #ifdef PALETTE
        // The build's kind of paint (red, as k / 15) in this ship's colours, by its occlusion (green).
        base.rgb *= uPalette[int(floor(vColor.r * 15.0 + 0.5))] * vColor.g;
      #else
        base.rgb *= vColor;
      #endif
    #endif
    if (base.a < uAlphaTest) discard;
    vec3 albedo = base.rgb;
    #ifdef PAINTED
      // Where on the hull, in its own units: along its length, up its height, and across.
      vec3 side = cross(uUpObject, uForwardObject);
      vec3 on = vec3(dot(vObject, uForwardObject), dot(vObject, uUpObject), dot(vObject, side));
      vec3 nObj = normalize(vObjectNormal);
      // The face's two axes: a side face runs along and up; a deck or keel along and across.
      bool flank = abs(dot(nObj, side)) > 0.6;
      bool deck = abs(dot(nObj, uUpObject)) > 0.6;
      vec2 face = flank ? on.xy : deck ? on.xz : on.zy;
      // Plates a few windows across, barely apart in shade, with fine seams between.
      vec2 plate = face / (uCell * vec2(4.0, 2.0));
      float shade = 0.94 + 0.1 * hash2(floor(plate));
      vec2 seam = abs(fract(plate) - 0.5);
      // Seams and windows fade out as they shrink below a few pixels: drawn smaller, they glitter.
      float plateSize = max(fwidth(plate.x), fwidth(plate.y));
      float line = smoothstep(0.485, 0.5, max(seam.x, seam.y)) * (1.0 - smoothstep(0.02, 0.06, plateSize));
      // Grime: soot and wear at two scales, and streaks drawn out along the hull as from its engines.
      vec3 q = on / uCell;
      float grime = 0.55 * noise3(q * 0.06) + 0.3 * noise3(q * 0.25) + 0.15 * noise3(q * 1.1);
      float streak = noise3(vec3(q.x * 0.015, q.y * 0.5, q.z * 0.5));
      albedo *= shade * (1.0 - 0.3 * line) * (0.5 + 0.7 * grime) * (0.75 + 0.35 * streak);
    #endif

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
    #ifdef PAINTED
      if (vMark > 0.75 && flank) {
        // Rows of lit windows down its flanks, warm, a few in each row dark.
        vec2 cell = face / uCell;
        vec2 inCell = fract(cell);
        float lit = step(hash2(floor(cell) + 7.0), 0.42) * step(0.5, fract(floor(cell.y) * 0.5));
        float pane = step(0.3, inCell.x) * step(inCell.x, 0.7) * step(0.25, inCell.y) * step(inCell.y, 0.75);
        float cellSize = max(fwidth(cell.x), fwidth(cell.y));
        radiance += vec3(1.0, 0.72, 0.38) * lit * pane * 0.6 * (1.0 - smoothstep(0.12, 0.3, cellSize));
      } else if (vMark > 0.25 && vMark < 0.75) {
        // Its engines' glow, in the paint's own colour.
        radiance += base.rgb * 2.5;
      }
    #endif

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
  painted: { readonly up: THREE.Vector3; readonly forward: THREE.Vector3; readonly size: number } | null = null,
  palette: Palette | null = null,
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
    // Each vertex's own colour, where the source asks for it (a rock's ground: gundam.ts).
    vertexColors: source.vertexColors,
    // Glass and the like (alpha BLEND), drawn over what is behind it.
    transparent: source.transparent,
    depthWrite: !source.transparent,
    defines: { ...(painted === null ? {} : { PAINTED: '' }), ...(palette === null ? {} : { PALETTE: '' }) },
    uniforms: {
      // A hand-painted model's axes and its window's size, a three-hundredth of its length.
      uUpObject: { value: painted?.up.clone().normalize() ?? new THREE.Vector3(0, 0, 1) },
      uForwardObject: { value: painted?.forward.clone().normalize() ?? new THREE.Vector3(1, 0, 0) },
      uCell: { value: painted === null ? 1 : painted.size / 300 },
      uPalette: { value: (palette ?? PALETTES.navy).map(([r, g, b]) => new THREE.Vector3(r, g, b)) },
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
          const material = stationMaterial(
            source,
            gain,
            frame.baseFloor,
            glows ? 0 : (frame.colourGlowGain ?? 0),
            // Its plates and windows in the file's own units: a quantised mesh's positions are integers,
            // brought to the model's units by its node's scale.
            frame.painted === true ? { up: frame.up ?? Z_AXIS, forward: frame.forward, size: frame.size / mesh.scale.x } : null,
            frame.palette ?? null,
          );
          // A sculpt exported without normals (the Brethren Moon): smooth ones from its faces, or
          // every light would read a zero normal and it would be black in its own star's light.
          if (mesh.geometry.getAttribute('normal') === undefined) mesh.geometry.computeVertexNormals();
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
