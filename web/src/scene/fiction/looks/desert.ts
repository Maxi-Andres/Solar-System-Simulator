import type { Haze, SurfaceLook } from './worldShader.ts';

/**
 * A whole world of sand (Arrakis, from *Dune*): no open water anywhere, the ergs of its deep desert
 * from pole to pole, belts of bare rock rising out of them, small white caps at its poles.
 *
 * What the canon gives: a desert planet with no open water, its sand seas ("the bled", "the erg")
 * the greater part of it, broken by rock -- the Shield Wall, the cliffs and sinks where people live
 * -- the "polar cap" of the north the one ice (Herbert, *Dune*, 1965, and its appendix "The Ecology
 * of Dune"). Drawn from that character, after the Sahara's and the Rub' al Khali's ergs as seen from
 * orbit: nothing traced, no film's artwork.
 *
 * **The ground.** Most of it erg: pale gold to tan sand, laid out in long ridges along the winds,
 * their crests a paler, finer grain, and between them darker, coarser flats. Rising from the sand,
 * belts of rock from ridged noise -- dark brown and grey, as the Shield Wall and the "rock islands"
 * of the novel -- with salt pans in their sinks. Toward each pole the sand gives way to dark frozen
 * ground, then a small cap of white.
 *
 * **The air** dry and dusty, its haze a pale tan: a little Rayleigh, fine dust that scatters forward.
 *
 * Baked at 512 a face in half floats (the relief), 17 MB with mipmaps.
 */

/** The relief in the map's alpha: 0 to this many radii above the lowest ground. */
const HEIGHT_RANGE = 0.015;

export const DESERT: SurfaceLook = {
  layers: 1,
  faceSize: 512,
  halfFloat: true,
  fallback: [0.52, 0.38, 0.22],
  uniforms: () => ({}),
  bake: /* glsl */ `
    const float HEIGHT_RANGE = ${HEIGHT_RANGE.toFixed(4)};

    vec4 bakeLayer0(vec3 direction, float footprint) {
      vec3 warp = vec3(
        fbm(direction + vec3(3.1, 0.0, 0.0), 1.4, 4, 0.5, footprint),
        fbm(direction + vec3(0.0, 7.7, 0.0), 1.4, 4, 0.5, footprint),
        fbm(direction + vec3(0.0, 0.0, 11.9), 1.4, 4, 0.5, footprint)
      );
      vec3 p = direction + 0.15 * warp;
      float latitude = abs(direction.y);

      // Belts of rock where the ridged field runs high; sand everywhere else.
      float rockField = fbm(p + 19.0, 1.3, 5, 0.5, footprint);
      float rockMask = smoothstep(0.02, 0.2, rockField);
      float ridges = ridged(p + 5.0, 3.6, 7, footprint);
      float rock = rockMask * smoothstep(0.1, 0.6, ridges);

      // The ergs, each its own sand: pale gold, orange ochre, grey-tan, in broad seas.
      float seaA = fbm(p + 2.0, 1.6, 5, 0.55, footprint);
      float seaB = fbm(p + 83.0, 2.1, 5, 0.55, footprint);
      vec3 sand = mix(vec3(0.47, 0.36, 0.25), vec3(0.66, 0.5, 0.31), smoothstep(-0.4, 0.4, seaA));
      sand = mix(sand, vec3(0.6, 0.37, 0.19), smoothstep(0.0, 0.45, seaB) * 0.7);
      // Its ridges, too fine to see from far: long dunes along the winds, in patches.
      float swing = 6.0 * fbm(p + 23.0, 2.0, 4, 0.5, footprint);
      float ridge = 0.5 + 0.5 * sin(dot(direction, vec3(90.0, 420.0, 60.0)) + swing);
      float crests = smoothstep(0.6, 0.95, ridge) * smoothstep(-0.1, 0.3, fbm(p + 37.0, 4.0, 3, 0.5, footprint));
      sand *= 0.95 + 0.08 * crests;
      // Coarser, darker flats between the seas.
      float flats = smoothstep(0.1, 0.4, fbm(p + 43.0, 3.2, 4, 0.5, footprint)) * 0.4;
      sand = mix(sand, vec3(0.34, 0.25, 0.17), flats);

      // Rock: dark brown and grey, paler on its crests; salt pans in its sinks.
      vec3 stone = mix(vec3(0.15, 0.11, 0.08), vec3(0.33, 0.28, 0.24), smoothstep(0.75, 1.0, ridges));
      vec3 albedo = mix(sand, stone, rock);
      float pan = rockMask * smoothstep(0.08, 0.0, ridges) * smoothstep(0.3, 0.6, fbm(p + 53.0, 4.0, 3, 0.5, footprint));
      albedo = mix(albedo, vec3(0.7, 0.65, 0.56), pan * 0.8);

      // Toward the poles: dark frozen ground, then a small white cap.
      float edge = 0.04 * fbm(p + 61.0, 5.0, 4, 0.5, footprint);
      float frozen = smoothstep(0.86, 0.93, latitude + edge);
      albedo = mix(albedo, vec3(0.22, 0.2, 0.19), frozen * 0.7);
      float cap = smoothstep(0.955, 0.975, latitude + edge);
      albedo = mix(albedo, vec3(0.82, 0.83, 0.85), cap);

      albedo *= 1.0 + 0.08 * fbm(p + 71.0, 24.0, 4, 0.5, footprint);
      float height = clamp(0.3 + 0.1 * seaA + 0.6 * rock + 0.03 * crests * (1.0 - rock), 0.0, 1.0);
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
        fine = detailFbm(direction + 17.0, 1.5 / TEXEL, 3, 0.5, footprint);
        s.albedo *= 1.0 + close * 0.15 * fine;
      }
      float spacing = max(footprint, TEXEL);
      float lod = max(log2(footprint / TEXEL), 0.0);
      vec3 east = normalize(cross(abs(direction.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), direction));
      vec3 north = cross(direction, east);
      float dEast = reliefAt(normalize(direction + spacing * east), lod) - reliefAt(normalize(direction - spacing * east), lod);
      float dNorth = reliefAt(normalize(direction + spacing * north), lod) - reliefAt(normalize(direction - spacing * north), lod);
      s.normal = normalize(direction - (dEast * east + dNorth * north) / (2.0 * spacing));
      if (close > 0.0) s.normal = normalize(s.normal + close * (bumped(direction, fine * TEXEL * 0.1, 1.0) - direction));
      s.minnaert = 0.92;
      s.specular = 0.0;
      s.roughness = 0.12;
      s.cloud = 0.0;
      s.cloudAlbedo = vec3(0.0);
      return s;
    }
  `,
};

/** Dry, dusty air: Rayleigh a tenth of Earth's, fine pale dust scattering forward; a narrow tan limb. */
export const DESERT_AIR: Haze = {
  rayleigh: [0.005, 0.008, 0.016],
  mie: 0.03,
  mieAsymmetry: 0.72,
  scaleHeight: 0.0025,
  absorption: [0.0, 0.012, 0.04],
};
