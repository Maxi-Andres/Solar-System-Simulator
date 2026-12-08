import type { Haze, SurfaceLook } from './worldShader.ts';

/**
 * Sea worlds, land and water under weather, in two characters: Caladan's, temperate and green, and
 * Giedi Prime's, dim and fouled (both from *Dune*).
 *
 * A temperate ocean world (Caladan, from *Dune*): seas over most of it, islands and coasts of green
 * and brown land, cold grey water toward the poles, small caps, and weather over all of it.
 *
 * What the canon gives: a world of seas -- the Atreides' castle on its cliffs above the sea, its
 * people fishermen and farmers of pundi rice on the coastal lowlands, its weather wet (Herbert, *Dune*,
 * 1965). Drawn from that character and from how Earth looks from orbit, nothing traced, no film's
 * artwork: open ocean the darkest thing on the disc but for its glint, the shelves off the coasts
 * lighter, land dark green under forest and paler where it is grass or farmland, brown and grey on
 * the heights, and the cloud by far the brightest.
 *
 * **The land** is the jungle moon's (jungleMoon.ts) warped fractal with the sea set higher, so about
 * a quarter of the surface stands above it: long coasts, archipelagos, no supercontinent. Toward the
 * poles the forest gives way to tundra browns, then ice.
 *
 * **The cloud** as the jungle moon's, heavier: weather systems with cumulus inside them, most over
 * the mid-latitudes' storm tracks.
 */
/** What sets one sea world apart from another: its colours, how much land, how much cloud where. */
interface SeaWorld {
  /** Lowers the land: 0.16 leaves about a quarter of the surface above the sea. */
  readonly seaLevel: number;
  readonly forest: Rgb;
  readonly fields: Rgb;
  readonly coast: Rgb;
  readonly tundra: Rgb;
  readonly rockLow: Rgb;
  readonly rockHigh: Rgb;
  readonly deep: Rgb;
  readonly polarSea: Rgb;
  readonly shelf: Rgb;
  readonly ice: Rgb;
  /** sin(latitude) where the caps begin. */
  readonly iceLatitude: number;
  readonly fallback: Rgb;
}

type Rgb = readonly [number, number, number];

const vec3 = (c: Rgb): string => `vec3(${c.map((v) => v.toFixed(3)).join(', ')})`;

function seaWorld(w: SeaWorld): SurfaceLook {
  return {
  layers: 2,
  // The second layer is the sky and the relief: cloud cover, cloud brightness, height.
  dataLayers: [1],
  fallback: w.fallback,
  uniforms: (world) => ({
    uClouds: { value: world.clouds ?? 0 },
  }),
  bake: /* glsl */ `
    uniform float uClouds;

    vec3 continentWarp(vec3 direction) {
      return vec3(
        simplex(direction * 1.9 + vec3(23.0, 0.0, 0.0)),
        simplex(direction * 1.9 + vec3(0.0, 31.0, 0.0)),
        simplex(direction * 1.9 + vec3(0.0, 0.0, 47.0))
      );
    }

    /** Height of the land above the sea, negative under it: a quarter of the surface above. */
    float landHeight(vec3 direction, vec3 warp, float footprint) {
      float outline = fbm(direction + 0.36 * warp, 1.6, 4, 0.5, footprint);
      float terrain = fbm(direction + 0.02 * warp, 16.0, 6, 0.5, footprint);
      return outline + 0.22 * terrain - ${w.seaLevel.toFixed(3)};
    }

    float mountains(vec3 direction, vec3 warp, float land, float footprint) {
      float ridges = ridged(direction + 0.05 * warp + 9.0, 3.4, 8, footprint);
      return smoothstep(0.02, 0.18, land) * ridges * ridges;
    }

    /** The ground: square-rooted albedo, and how much of the texel is open water. */
    vec4 bakeLayer0(vec3 direction, float footprint) {
      vec3 warp = continentWarp(direction);
      float land = landHeight(direction, warp, footprint);
      float peaks = mountains(direction, warp, land, footprint);
      float latitude = abs(direction.y);

      // Forest dark green, grass and fields paler and yellower, by a fractal of their own.
      float cover = fbm(direction + 0.04 * warp + 11.0, 8.0, 6, 0.55, footprint);
      vec3 forest = ${vec3(w.forest)};
      vec3 fields = ${vec3(w.fields)};
      vec3 ground = mix(forest, fields, smoothstep(-0.1, 0.45, cover));
      // Lowlands by the coasts paler and wetter: the rice paddies, marsh.
      ground = mix(ground, ${vec3(w.coast)}, (1.0 - smoothstep(0.0, 0.05, land)) * 0.5);
      // Toward the poles, tundra browns.
      ground = mix(ground, ${vec3(w.tundra)}, smoothstep(0.6, 0.8, latitude + 0.05 * cover));
      // The heights: brown, then grey rock.
      vec3 rock = mix(${vec3(w.rockLow)}, ${vec3(w.rockHigh)}, smoothstep(0.7, 0.9, peaks));
      ground = mix(ground, rock, smoothstep(0.45, 0.7, peaks + 0.1 * cover));

      // Water: dark in the open, greyer toward the poles, lighter and greener over the shelves.
      float shelf = smoothstep(-0.08, 0.0, land);
      vec3 deep = mix(${vec3(w.deep)}, ${vec3(w.polarSea)}, smoothstep(0.5, 0.85, latitude));
      vec3 water = mix(deep, ${vec3(w.shelf)}, shelf * shelf);
      float isLand = smoothstep(-0.004, 0.004, land);

      // Polar caps, edged by the fractal so they are not circles, a little sea ice around them.
      float ice = smoothstep(${w.iceLatitude.toFixed(3)}, ${(w.iceLatitude + 0.015).toFixed(3)}, latitude + 0.04 * land + 0.02 * cover);

      vec3 albedo = mix(water, ground, isLand);
      albedo = mix(albedo, ${vec3(w.ice)}, ice);
      return vec4(encodeAlbedo(tinted(albedo)), (1.0 - isLand) * (1.0 - ice));
    }

    /** The sky and the relief: cloud cover, cloud brightness, mountain height. */
    vec4 bakeLayer1(vec3 direction, float footprint) {
      vec3 warp = continentWarp(direction);
      float land = landHeight(direction, warp, footprint * 4.0);
      float relief = mountains(direction, warp, land, footprint);

      vec3 cloudWarp = vec3(
        simplex(direction * 2.7 + vec3(59.0, 0.0, 0.0)),
        simplex(direction * 2.7 + vec3(0.0, 61.0, 0.0)),
        simplex(direction * 2.7 + vec3(0.0, 0.0, 73.0))
      );
      vec3 stretch = vec3(1.0, 1.6, 1.0);
      vec3 cloudAt = (direction + 0.11 * cloudWarp) * stretch;
      float systems = fbm(cloudAt + 17.0, 1.5, 2, 0.5, footprint);
      float billows = 0.8 * fbm(cloudAt, 4.0, 4, 0.55, footprint)
        + 0.3 * fbm((direction + 0.02 * cloudWarp) * stretch + 5.0, 60.0, 3, 0.55, footprint)
        + 0.25 * billow((direction + 0.01 * cloudWarp) * stretch + 9.0, 110.0, 4, 0.6, footprint);
      // The storm tracks of the mid-latitudes heaviest, the equator next, the subtropics clearest.
      float sinLatitude = direction.y;
      float belt = 0.4 * exp(-pow(sinLatitude / 0.16, 2.0))
        + 0.6 * exp(-pow((abs(sinLatitude) - 0.75) / 0.2, 2.0))
        - 0.35 * exp(-pow((abs(sinLatitude) - 0.42) / 0.14, 2.0));
      float cover = clamp(uClouds + 0.2 * belt, 0.0, 1.0);
      float field = 0.55 * systems + 0.75 * billows;
      float threshold = mix(0.42, -0.42, cover);
      float thickness = smoothstep(threshold, threshold + 0.22, field) * smoothstep(0.0, 0.02, uClouds);
      float brightness = smoothstep(threshold + 0.05, threshold + 0.4, field);
      return vec4(thickness, brightness, relief, 1.0);
    }
  `,
  glsl: /* glsl */ `
    Surface surface(vec3 direction, float footprint, vec3 toCamera, vec3 toStar) {
      vec4 ground = layer0(direction);
      vec4 sky = layer1(direction);
      Surface s;
      s.minnaert = 1.0;
      s.albedo = decodeAlbedo(ground.rgb);
      s.specular = 0.02 * ground.a;
      s.roughness = 0.5;
      float height = sky.b;
      if (footprint < TEXEL) {
        float closer = smoothstep(TEXEL, 0.5 * TEXEL, footprint);
        float detail = detailFbm(direction, 700.0, 2, 0.5, footprint) * closer * (1.0 - ground.a);
        s.albedo *= 1.0 + 0.3 * detail;
        height += 0.04 * detail;
      }
      s.normal = bumped(direction, height, 0.02);
      s.cloud = sky.r;
      s.cloudAlbedo = vec3(mix(0.45, 0.8, sky.g));
      return s;
    }
  `,
  };
}

export const TEMPERATE: SurfaceLook = seaWorld({
  seaLevel: 0.16,
  forest: [0.03, 0.06, 0.03],
  fields: [0.085, 0.1, 0.05],
  coast: [0.07, 0.09, 0.06],
  tundra: [0.095, 0.085, 0.065],
  rockLow: [0.09, 0.075, 0.06],
  rockHigh: [0.14, 0.135, 0.13],
  deep: [0.01, 0.025, 0.055],
  polarSea: [0.025, 0.035, 0.045],
  shelf: [0.03, 0.07, 0.08],
  ice: [0.62, 0.66, 0.7],
  iceLatitude: 0.93,
  fallback: [0.03, 0.05, 0.08],
});

/** Earth's air: its Rayleigh depths at 680, 550 and 440 nm and a little wet haze (jungleMoon.ts). */
export const TEMPERATE_AIR: Haze = {
  rayleigh: [0.045, 0.0976, 0.235],
  mie: 0.035,
  mieAsymmetry: 0.75,
  scaleHeight: (2 * 8.5) / 6371,
};

/**
 * A dim, fouled world (Giedi Prime, from *Dune*): "a marginally viable planet with low photosynthetic
 * range", the novel's glossary says, the Harkonnens' -- so land more than Caladan's, little of it
 * green, the green it has dull and olive; grey-brown plains and black rock, dark grey seas, and over
 * it all a brown haze of its industry. Nothing traced, no film's artwork.
 */
export const INDUSTRIAL: SurfaceLook = seaWorld({
  seaLevel: 0.02,
  forest: [0.035, 0.04, 0.025],
  fields: [0.06, 0.055, 0.04],
  coast: [0.045, 0.045, 0.035],
  tundra: [0.07, 0.065, 0.058],
  rockLow: [0.035, 0.032, 0.03],
  rockHigh: [0.075, 0.072, 0.07],
  deep: [0.012, 0.016, 0.02],
  polarSea: [0.02, 0.022, 0.025],
  shelf: [0.03, 0.035, 0.03],
  ice: [0.45, 0.45, 0.44],
  iceLatitude: 0.95,
  fallback: [0.04, 0.04, 0.035],
});

/**
 * Its air: Earth's Rayleigh, under a thick haze of smoke and soot that scatters forward and takes
 * the blue -- a brown limb instead of a blue one.
 */
export const INDUSTRIAL_AIR: Haze = {
  rayleigh: [0.045, 0.0976, 0.235],
  mie: 0.12,
  mieAsymmetry: 0.7,
  scaleHeight: (2 * 8.5) / 6371,
  absorption: [0.02, 0.05, 0.12],
};

/**
 * A world of shallow sea and nothing else (Miller's planet, from *Interstellar*): water knee-deep
 * over all of it, the film's grey-green under a pale sky -- so no land, the sea set above every
 * height, the "deep" water the colour of a shallow shelf over pale ground, and thin weather. Our
 * own, nothing traced, no film's artwork.
 */
export const OCEAN: SurfaceLook = seaWorld({
  seaLevel: 1.2,
  forest: [0.03, 0.06, 0.03],
  fields: [0.085, 0.1, 0.05],
  coast: [0.07, 0.09, 0.06],
  tundra: [0.095, 0.085, 0.065],
  rockLow: [0.09, 0.075, 0.06],
  rockHigh: [0.14, 0.135, 0.13],
  deep: [0.05, 0.07, 0.075],
  polarSea: [0.06, 0.075, 0.08],
  shelf: [0.07, 0.09, 0.09],
  ice: [0.62, 0.66, 0.7],
  iceLatitude: 0.985,
  fallback: [0.06, 0.08, 0.085],
});
