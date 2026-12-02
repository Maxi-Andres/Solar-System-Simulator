import type { Haze, SurfaceLook } from './worldShader.ts';

/**
 * A world burnt and frozen in turn (Trisolaris, from *The Three-Body Problem*): dark rock baked bare,
 * its old seas pale flats of salt and frost, thin air.
 *
 * What the canon gives: a planet of three suns whose "chaotic eras" scorch it when a sun comes close
 * and freeze it when they all go far -- seas boiled off and frozen, its people dehydrated to wait them
 * out, civilizations burnt over two hundred times (Liu Cixin, *The Three-Body Problem*, 2006, Ken Liu's
 * translation 2014). Nothing in the books gives its look from space: drawn from that character, after
 * Mercury's and Venus's baked plains, nothing traced, no series' artwork.
 *
 * **The ground.** Dark basalt plains, browner where a sun has baked them hardest; highlands of ridged
 * noise, paler and rougher; the old sea floors, in the low ground, pale flats of salt with frost on
 * their shaded sides and dark sediment rings; and everywhere a craquelure of cracks, ground split by
 * heat and cold, from the ridged field at a fine scale.
 *
 * **The air** thin, a faint grey-blue limb.
 *
 * Baked at 512 a face in half floats (the relief), 17 MB with mipmaps.
 */

/** The relief in the map's alpha: 0 to this many radii above the lowest ground. */
const HEIGHT_RANGE = 0.02;

export const SCORCHED: SurfaceLook = {
  layers: 1,
  faceSize: 512,
  halfFloat: true,
  fallback: [0.16, 0.13, 0.11],
  uniforms: () => ({}),
  bake: /* glsl */ `
    const float HEIGHT_RANGE = ${HEIGHT_RANGE.toFixed(4)};

    vec4 bakeLayer0(vec3 direction, float footprint) {
      vec3 warp = vec3(
        fbm(direction + vec3(2.3, 0.0, 0.0), 1.5, 4, 0.5, footprint),
        fbm(direction + vec3(0.0, 6.1, 0.0), 1.5, 4, 0.5, footprint),
        fbm(direction + vec3(0.0, 0.0, 9.7), 1.5, 4, 0.5, footprint)
      );
      vec3 p = direction + 0.13 * warp;
      float land = fbm(p, 1.2, 6, 0.5, footprint);
      float highMask = smoothstep(0.05, 0.3, land);
      float ridges = ridged(p + 4.0, 3.0, 7, footprint);
      float highlands = highMask * smoothstep(0.2, 0.8, ridges);
      float sea = smoothstep(-0.1, -0.3, land);

      // Basalt plains, browner where baked hardest.
      float bake = fbm(p + 11.0, 2.0, 5, 0.55, footprint);
      vec3 basalt = mix(vec3(0.07, 0.065, 0.06), vec3(0.2, 0.12, 0.07), smoothstep(-0.2, 0.5, bake));
      vec3 high = mix(vec3(0.17, 0.15, 0.13), vec3(0.34, 0.3, 0.27), smoothstep(0.7, 1.0, ridges));
      vec3 albedo = mix(basalt, high, highlands);
      // Old sea floors: dark rings, then pale salt and frost.
      float salt = smoothstep(-0.25, -0.45, land);
      float frost = smoothstep(0.1, 0.5, fbm(p + 31.0, 3.5, 4, 0.5, footprint)) * salt;
      vec3 floor_ = mix(vec3(0.12, 0.1, 0.09), vec3(0.42, 0.38, 0.33), salt);
      floor_ = mix(floor_, vec3(0.62, 0.64, 0.66), frost * 0.5);
      albedo = mix(albedo, floor_, sea);
      // Ground split by heat and cold: a fine net of cracks.
      float cracks = smoothstep(0.93, 0.99, ridged(p + 47.0, 22.0, 3, footprint));
      albedo *= 1.0 - 0.45 * cracks * (1.0 - sea * 0.6);
      albedo *= 1.0 + 0.1 * fbm(p + 59.0, 26.0, 4, 0.5, footprint);
      float height = clamp(0.35 + 0.4 * land + 0.5 * highlands - 0.05 * cracks, 0.0, 1.0);
      return vec4(encodeAlbedo(tinted(albedo)), height);
    }
  `,
  glsl: /* glsl */ `
    const float HEIGHT_RANGE = ${HEIGHT_RANGE.toFixed(4)};

    float reliefAt(vec3 d, float lod) {
      return textureLod(uLayer0, d, lod).a * HEIGHT_RANGE;
    }

    Surface surface(vec3 direction, float footprint, vec3 toCamera, vec3 toStar) {
      float close = magnification(footprint);
      vec4 ground = layer0(detailWarp(direction, 0.6 * close));
      Surface s;
      s.albedo = decodeAlbedo(ground.rgb);
      float fine = 0.0;
      if (close > 0.0) {
        fine = detailFbm(direction + 19.0, 1.5 / TEXEL, 3, 0.5, footprint);
        s.albedo *= 1.0 + close * 0.2 * fine;
      }
      float spacing = max(footprint, TEXEL);
      float lod = max(log2(footprint / TEXEL), 0.0);
      vec3 east = normalize(cross(abs(direction.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), direction));
      vec3 north = cross(direction, east);
      float dEast = reliefAt(normalize(direction + spacing * east), lod) - reliefAt(normalize(direction - spacing * east), lod);
      float dNorth = reliefAt(normalize(direction + spacing * north), lod) - reliefAt(normalize(direction - spacing * north), lod);
      s.normal = normalize(direction - (dEast * east + dNorth * north) / (2.0 * spacing));
      if (close > 0.0) s.normal = normalize(s.normal + close * (bumped(direction, fine * TEXEL * 0.1, 1.0) - direction));
      s.minnaert = 0.85;
      s.specular = 0.0;
      s.roughness = 0.12;
      s.cloud = 0.0;
      s.cloudAlbedo = vec3(0.0);
      return s;
    }
  `,
};

/** Thin air: Rayleigh a twentieth of Earth's, a little grey dust; a faint grey-blue limb. */
export const SCORCHED_AIR: Haze = {
  rayleigh: [0.0025, 0.005, 0.012],
  mie: 0.01,
  mieAsymmetry: 0.7,
  scaleHeight: 0.002,
  absorption: [0.0, 0.0, 0.0],
};
