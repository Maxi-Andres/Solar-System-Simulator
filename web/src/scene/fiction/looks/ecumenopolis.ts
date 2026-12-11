import * as THREE from 'three';

import type { Haze, SurfaceLook } from './worldShader.ts';

/**
 * A world that is one city (`ecumenopolis`: Coruscant). Not procedural, unlike every other
 * palette: its surface is Mateusz Woliński's (SpatialNeglect) Coruscant maps on Sketchfab (CC BY-NC
 * 4.0; models-source/coruscant/SOURCE.md), drawn after the saga's own images of the planet -- the
 * dark, brown-purple city by day, lit by its districts' great concentric rings and the lines
 * between them, and at night those rings and lines and a dust of lights in amber.
 *
 * Three equirectangular maps, read straight on the sphere (the bake is a stand-in, one flat texel a
 * face, so the prebaked-surface machinery has its image): the city's colour, its lights, and the
 * cloud over it. The lights are the one thing in the world shader that shines: `gEmission`, added
 * past the ground's shading -- under the day's sunlight they are a faint glow along the rings, on
 * the night side all there is.
 */

/** The maps, made by models-source/coruscant/build.mjs. */
const MAPS = 'textures/fiction/coruscant-maps/';

/** Loaded once, shared by every material of the look (one world draws it). */
let maps: { albedo: THREE.Texture; lights: THREE.Texture; clouds: THREE.Texture } | null = null;

function cityMaps(): NonNullable<typeof maps> {
  if (maps !== null) return maps;
  const loader = new THREE.TextureLoader();
  const load = (file: string, colour: boolean): THREE.Texture => {
    // Without a document (the tests, the bake's key) an empty texture: nothing to load into.
    const texture =
      typeof document === 'undefined' ? new THREE.Texture() : loader.load(`${import.meta.env.BASE_URL}${MAPS}${file}`);
    texture.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.anisotropy = 8;
    return texture;
  };
  maps = { albedo: load('city-albedo.webp', true), lights: load('city-lights.webp', true), clouds: load('clouds.webp', false) };
  return maps;
}

/** The lights' radiance, a share of the star's irradiance over pi at full white in the map. */
const CITY_GLOW = 0.25;

/**
 * Its air: Earth's, thinner over the ground -- the films' Coruscant is brown under a blue limb,
 * not a blue world -- with a little more of the dust and smog a city's air carries.
 */
export const ECUMENOPOLIS_AIR: Haze = {
  rayleigh: [0.018, 0.04, 0.095],
  mie: 0.03,
  mieAsymmetry: 0.75,
  scaleHeight: (2 * 8.5) / 6371,
};

export const ECUMENOPOLIS: SurfaceLook = {
  layers: 1,
  faceSize: 4,
  fallback: [0.04, 0.03, 0.035],
  uniforms: () => {
    const { albedo, lights, clouds } = cityMaps();
    return { uCityAlbedo: { value: albedo }, uCityLights: { value: lights }, uCityClouds: { value: clouds }, uCityGlow: { value: CITY_GLOW } };
  },
  // A stand-in: the surface is read from the maps, not baked.
  bake: /* glsl */ `
    vec4 bakeLayer0(vec3 direction, float footprint) {
      return vec4(encodeAlbedo(vec3(0.04, 0.03, 0.035)), 1.0);
    }
  `,
  glsl: /* glsl */ `
    uniform sampler2D uCityAlbedo;
    uniform sampler2D uCityLights;
    uniform sampler2D uCityClouds;
    uniform float uCityGlow;

    /**
     * A map read at a direction, equirectangular about local y. Its derivatives are taken from
     * whichever of two longitudes is continuous here, so the seam at the antimeridian does not
     * drop to the smallest mip in a line of noise.
     */
    vec2 cityUv(vec3 d) {
      return vec2(atan(d.z, d.x) / (2.0 * PI) + 0.5, 0.5 + asin(clamp(d.y, -1.0, 1.0)) / PI);
    }

    vec4 equirect(sampler2D map, vec3 d) {
      vec2 uv = cityUv(d);
      vec2 alt = vec2(fract(uv.x + 0.5), uv.y);
      vec2 dx = dFdx(uv);
      vec2 dy = dFdy(uv);
      vec2 dxAlt = dFdx(alt);
      vec2 dyAlt = dFdy(alt);
      if (dot(dxAlt, dxAlt) + dot(dyAlt, dyAlt) < dot(dx, dx) + dot(dy, dy)) {
        dx = dxAlt;
        dy = dyAlt;
      }
      return textureGrad(map, uv, dx, dy);
    }

    Surface surface(vec3 direction, float footprint, vec3 toCamera, vec3 toStar) {
      Surface s;
      // The map's colour, already linear (sRGB decoded): a city's roofs, dark and dull.
      s.albedo = equirect(uCityAlbedo, direction).rgb * 0.55;
      s.normal = direction;
      s.minnaert = 1.0;
      s.specular = 0.0;
      s.roughness = 1.0;
      s.cloud = smoothstep(0.08, 0.7, equirect(uCityClouds, direction).r) * 0.85;
      s.cloudAlbedo = vec3(0.8);
      // The lights: the map's rings and lines, recoloured as the films' night side is -- sodium
      // amber, the brightest going to a yellow white -- over a dust of lights everywhere between
      // them, denser near the hubs: districts the map leaves dark.
      vec3 map = equirect(uCityLights, direction).rgb;
      float ring = pow(dot(map, vec3(0.2126, 0.7152, 0.0722)), 0.8);
      // The map blurred a long way: how near a hub this is, for the dust to gather round.
      float nearHub = dot(textureLod(uCityLights, cityUv(direction), 6.0).rgb, vec3(0.33));
      // The dust as districts: patches of noise at three scales, each seen as its average from
      // far and as itself up close (octaveWeight), so it neither flickers nor vanishes.
      float districts = 0.0;
      float weight = 0.0;
      for (int i = 0; i < 3; i++) {
        float frequency = 60.0 * pow(4.0, float(i));
        float w = octaveWeight(frequency, footprint);
        float n = smoothstep(0.3, 0.85, simplex(direction * frequency + float(i) * 17.0));
        districts += mix(0.15, n, w);
        weight += 1.0;
      }
      districts /= weight;
      float dust = districts * (0.1 + 4.0 * nearHub * nearHub / (nearHub + 0.05));
      vec3 amber = vec3(1.0, 0.5, 0.16);
      vec3 hot = vec3(1.0, 0.82, 0.55);
      gEmission = (mix(amber, hot, smoothstep(0.3, 0.9, ring)) * ring * 1.4 + amber * dust * 0.7) * uCityGlow;
      return s;
    }
  `,
};
