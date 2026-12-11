import { useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

import type { BodyId } from '@sss/tools/types';

import type { EphemerisStore } from '../../core/ephemerisStore.ts';
import { valueOf } from '../../core/fiction.ts';
import { renderDemand } from '../../core/renderDemand.ts';
import { blackHoleDiscPole, fictionBlackHoleIds, fictionBlackHoleOf } from '../../core/fictionBodies.ts';
import type { SimClock } from '../../core/time.ts';
import { useFrame } from '../lazyLayer.tsx';
import { lensState } from '../lens.ts';
import { KM_PER_UNIT } from '../scale.ts';

/**
 * A fictional black hole's accretion disc, as Interstellar draws Gargantua's: the disc seen across
 * the shadow, and the far side of it bent up over the shadow and down under it into a halo, and a
 * thin ring of it again at the shadow's edge -- what the light of a flat disc does about a black
 * hole, not a design.
 *
 * ## How
 *
 * Per pixel, the ray from the camera is followed through the hole's curved space, backwards from
 * the eye, as the film's own images were made (James, von Tunzelmann, Franklin & Thorne 2015). The
 * hole is drawn without spin -- Schwarzschild's -- so a ray keeps to a plane through the hole, and
 * its path in that plane obeys
 *
 *     d²u/dt² + u = (3/2) u²      (u = 1/r, t the angle it has turned, lengths in horizons: r_s = 1)
 *
 * whose solutions depend on the ray's impact parameter b alone. So the paths are worked out once,
 * not per pixel per frame: a table of u along each path, from far off, for 512 values of b crowded
 * about the critical 3√3/2 where light circles the hole, and of the angle a path has turned by when
 * it reaches each distance (lightPaths). A pixel's ray is then a few lookups: its b and the plane
 * it turns in, where along its path the camera is, and the angles where that plane meets the
 * disc's -- half a turn apart. At each such crossing between the disc's edges it picks up the
 * disc's light there, which also hides what is behind, as the disc is thick: so the near side of
 * the disc covers the shadow, the far side seen over it is the first image, the thin ring the
 * second and third. A ray that falls in is black; one that leaves is clear, and the sky behind it
 * is the lens's (BlackHoleLens.tsx), which bends the stars and the glow about this hole too while
 * it is drawn.
 *
 * ## The disc
 *
 * Thin, in the plane of the orbit of the world named for it (FictionStarRecord.blackHole), from a
 * little outside the innermost stable orbit (three horizons out) to as wide as the film shows it,
 * its outer edge ragged. Its light as a thin disc's falls off from its inner edge (Novikov-Thorne's
 * r⁻³ (1 - √(r_in/r)), its peak just outside the edge), white-hot there and orange to brown
 * outward, exposed as film is. The gas is our own noise, as the film's is its artists': clumps and
 * dark lanes drawn out along the orbits and folded on themselves, over fine streaks, and arcs of the
 * disc brighter than others, so it is never the same all round -- all going round at each radius's
 * Kepler speed. Over it a thin haze, thicker outward, glows and dims what is behind it, as the
 * film's disc is soft at its faces. As in the film, the Doppler shift -- one side far brighter and
 * bluer than the other -- and the gravitational redshift are left out (Nolan's choice; James et al.
 * 2015).
 *
 * ## Drawn
 *
 * A full-screen pass with the opaque things, after the lens's sky (-1.5) and the stars (-1) and
 * before the bodies, as the lens draws the star about a hole: so a world in front of the disc is
 * drawn over it. The hole's own black sphere is left undrawn meanwhile (lensState.drawnByLens):
 * the shadow is traced here, and the near side of the disc runs in front of it. On while the disc
 * is two pixels or more across.
 */

/**
 * The sphere about the hole outside which a ray is taken as straight and passes nothing: a little
 * wider than the disc and its haze, so a ray that misses it is not traced at all. A ray that
 * enters has been bent by less than a hundredth of a radian on its way in from afar.
 */
const ENTRY_PER_OUTER = 1.3;
const ENTRY_MIN_RS = 16;

/**
 * The disc's turning sped up, so it can be seen going round as in the film: its inner edge, which
 * goes round in 17 hours, does so here in about 40 seconds while the clock runs at its own pace.
 * It turns with the clock -- stops when it is stopped -- at most so far in a frame, so a jump of the
 * date or a fast clock never whirls it.
 */
const TURN_SPEEDUP = 1_500;
const TURN_DAYS_PER_FRAME = 0.01;

/** The disc is traced at no more than so many pixels, and drawn up from there to the screen's, smoothly. */
const TRACE_PIXELS = 1_200_000;

/** How much of the disc's light spills round it, as a camera's lens and the film spread it. */
const BLOOM = 0.3;

/**
 * The table of paths (see the header): rows of impact parameter, crowded about the critical one
 * by an asinh so the photon ring is sharp; columns of turning angle, to two and a half turns, and
 * of 1/r for the camera's place along a path.
 */
const PATH_ROWS = 512;
const PATH_COLUMNS = 1024;
const PATH_TURN_MAX = 5 * Math.PI;
const PATH_B_MAX = 40;
const PATH_B_SPREAD = 0.02;
const CRITICAL_B = (3 * Math.sqrt(3)) / 2;
const ROW_A0 = Math.asinh(-CRITICAL_B / PATH_B_SPREAD);
const ROW_A1 = Math.asinh((PATH_B_MAX - CRITICAL_B) / PATH_B_SPREAD);
/** In the table, past where a path falls in, and past where it has left for good. */
const FELL_U = 1.5;
const GONE_U = -0.5;

/** The disc is drawn while its outer radius is this many pixels or more. */
const DRAWN_FROM_PX = 2;

/** The gas's pattern is made anew every so many days, faded across from the last, so the shear of the disc's turning never winds it up. */
const FLOW_PERIOD_DAYS = 0.25;

const VERTEX_SHADER = /* glsl */ `
varying vec2 vNdc;
void main() {
  vNdc = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = /* glsl */ `
uniform mat3 uViewToWorld;
uniform vec2 uTanHalf;
// The camera's way to the hole, world axes, unit; and how far, in horizons.
uniform vec3 uToHole;
uniform float uDistance;
uniform float uEntry;
// World to the disc's frame: x and z in its plane, y its pole.
uniform mat3 uToDisc;
uniform float uInner;
uniform float uOuter;
// The disc's turning: radians a day at one horizon (Kepler's, r^-1.5 from there); days, wrapped.
uniform float uOmega;
uniform float uTime;
uniform float uPeriod;
uniform sampler2D uPaths;
// One traced pixel's angle, radians.
uniform float uPixelAngle;

varying vec2 vNdc;

#define PI 3.14159265
#define PATH_ROWS ${PATH_ROWS.toFixed(1)}
#define PATH_COLUMNS ${PATH_COLUMNS.toFixed(1)}
#define PATH_TURN_MAX ${PATH_TURN_MAX.toFixed(6)}
#define PATH_B_SPREAD ${PATH_B_SPREAD.toFixed(6)}
#define CRITICAL_B ${CRITICAL_B.toFixed(6)}
#define ROW_A0 ${ROW_A0.toFixed(6)}
#define ROW_A1 ${ROW_A1.toFixed(6)}

// The table's row for an impact parameter, 0 to 1.
float rowOf(float b) {
  return clamp((asinh((b - CRITICAL_B) / PATH_B_SPREAD) - ROW_A0) / (ROW_A1 - ROW_A0), 0.0, 1.0);
}

vec2 paths(float row, float column) {
  return texture2D(uPaths, vec2((column * (PATH_COLUMNS - 1.0) + 0.5) / PATH_COLUMNS, (row * (PATH_ROWS - 1.0) + 0.5) / PATH_ROWS)).rg;
}

// 1/r along a path, by the angle it has turned from far off.
float uAlong(float row, float turned) {
  return paths(row, turned / PATH_TURN_MAX).r;
}

// The angle a path has turned by, from far off, when it first comes to 1/r = u.
float turnedAt(float row, float u) {
  return paths(row, u).g;
}

float hash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
    f.z
  );
}

float fbm(vec3 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int k = 0; k < 4; k++) {
    sum += amp * noise3(p);
    p = p * 2.03 + vec3(1.7, 9.2, 4.1);
    amp *= 0.5;
  }
  return sum / 0.9375;
}

float fbm3(vec3 p) {
  return (0.5 * noise3(p) + 0.25 * noise3(p * 2.03 + vec3(1.7, 9.2, 4.1)) + 0.125 * noise3(p * 4.1 + vec3(3.3, 0.4, 7.7))) / 0.875;
}

// The disc's gas: clumps and lanes, drawn out along the orbits and folded on themselves (a
// warped noise), over fine streaks -- sampled on a circle of the angle, so it closes on itself.
float gas(float r, float angle, float seed) {
  vec3 o = seed * vec3(3.1, 7.7, 1.3);
  vec3 p = vec3(r * 1.5, cos(angle) * r * 0.42, sin(angle) * r * 0.42) + o;
  vec2 q = vec2(fbm3(p), fbm3(p + vec3(5.2, 1.3, 2.8)));
  float clumps = fbm(p * vec3(1.8, 1.0, 1.0) + 2.4 * vec3(q.x - 0.5, q.y - 0.5, q.x - q.y));
  vec3 s = vec3(r * 9.0, cos(angle) * 2.2, sin(angle) * 2.2) + o;
  float streaks = 0.6 * noise3(s) + 0.4 * noise3(s * vec3(2.3, 2.0, 2.0));
  // And on the largest scale, arcs of the disc brighter and others dimmer, so it is never the same all round.
  float big = noise3(vec3(cos(angle) * 1.3, sin(angle) * 1.3, r * 0.12) + o * 0.37);
  return smoothstep(0.28, 0.78, 0.72 * clumps + 0.28 * streaks) * (0.45 + 1.1 * big);
}

// The disc's light (r) and how much it hides (a) at radius r, angle phi in its plane -- its
// light still linear, coloured at the end; and its own outer edge, ragged.
float profileAt(float r) {
  float x = uInner / r;
  // Novikov-Thorne, normalised to 1 at its peak, r = 49/36 r_in.
  return x * x * x * (1.0 - sqrt(x)) / 0.05669;
}

vec2 disc(float r, float phi) {
  // The pattern goes round at each radius's own speed, made anew each period and faded across.
  float w = uOmega * pow(r, -1.5);
  float tau = uTime / uPeriod;
  float f1 = fract(tau);
  float f2 = fract(tau + 0.5);
  float n1 = gas(r, phi - w * f1 * uPeriod, floor(tau));
  float n2 = gas(r, phi - w * f2 * uPeriod, floor(tau + 0.5) + 0.5);
  float n = mix(n1, n2, abs(2.0 * f1 - 1.0));
  float edge = uOuter * (0.62 + 0.38 * noise3(vec3(cos(phi) * 2.5, sin(phi) * 2.5, 0.37)));
  float body = smoothstep(uInner, uInner * 1.05, r) * (1.0 - smoothstep(edge * 0.55, edge, r));
  float pr = profileAt(r);
  float light = body * (pr * (0.08 + 7.5 * n * n * n) + 1.6 * pr * pr * pr * (0.15 + 1.3 * n * n));
  float hides = body * (0.3 + 0.7 * min(n, 1.0)) * (0.6 + 0.4 * min(profileAt(r) * 2.0, 1.0));
  return vec2(light, clamp(hides, 0.0, 0.97));
}

void main() {
  vec3 d = uToDisc * normalize(uViewToWorld * vec3(vNdc * uTanHalf, -1.0));
  vec3 toHole = uToDisc * uToHole;
  float D = uDistance;
  // The ray's plane: e1 from the hole to the camera, e2 the way the ray turns.
  vec3 e1 = -toHole;
  float out_ = dot(d, e1);
  vec3 side = d - out_ * e1;
  float h = D * length(side);
  // Past the entry sphere it misses; going away from the hole from beyond the disc, it meets nothing.
  if ((D > uEntry && h > uEntry) || (out_ > 0.0 && D > uOuter * 1.15)) {
    discard;
  }
  bool inward = out_ <= 0.0;
  vec3 e2 = length(side) > 1e-6 ? normalize(side) : normalize(cross(e1, abs(e1.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  // Its impact parameter, as from far off, and its row; where along its path the camera is.
  float b = inversesqrt(max(1.0 / (h * h) - 1.0 / (D * D * D), 1e-12));
  float row = rowOf(b);
  float atCamera = turnedAt(row, 1.0 / D);
  // Where its plane meets the disc's: e1.y cos t + e2.y sin t = 0, every half turn.
  float first = mod(atan(e2.y, e1.y) + 0.5 * PI, PI);
  if (first < 1e-3) {
    first += PI;
  }
  float step_ = PATH_TURN_MAX / (PATH_COLUMNS - 1.0);
  // Light gathered, linear; how much of what is behind still shows.
  float light = 0.0;
  float glow = 0.0;
  float clear = 1.0;
  bool fell = false;
  // From within the haze -- a world in the disc's plane, as Miller's is -- the disc is seen edge-on,
  // a line of light round the sky that no crossing of the plane gives: the haze about the camera,
  // sampled along the ray as if straight, denser near, until it leaves the haze or nears the hole.
  vec3 camera_ = D * e1;
  float hazeHere = 0.045 * length(camera_.xz) + 0.08;
  if (abs(camera_.y) < 3.0 * hazeHere && D < uOuter * 1.1) {
    float reach = 2.2 * uOuter;
    for (int i = 0; i < 16; i++) {
      float f = (float(i) + 0.5) / 16.0;
      vec3 x = camera_ + d * (reach * f * f);
      float ds = reach * 2.0 * f / 16.0;
      float r = length(x.xz);
      if (length(x) < 1.6) {
        break;
      }
      // Its denser middle only, or from inside it the whole sky is fog.
      float haze = 0.35 * (0.045 * r + 0.08);
      float y = x.y / haze;
      if (abs(y) > 3.0 && abs(x.y) > abs(camera_.y)) {
        break;
      }
      float e = profileAt(max(r, uInner)) * smoothstep(uInner * 0.8, uInner * 1.1, r) * (1.0 - smoothstep(uOuter * 0.5, uOuter * 1.05, r));
      e *= exp(-y * y) * (0.55 + 0.9 * noise3(x * vec3(0.9, 2.0, 0.9) + vec3(0.0, uTime * 0.7, 0.0)));
      glow += clear * e * ds * 0.25;
      clear *= exp(-e * ds * 0.12);
    }
  }
  for (int k = 0; k < 5; k++) {
    float t = first + float(k) * PI;
    // Along the table: on from the camera inward, or back toward far off going out.
    float at = inward ? atCamera + t : atCamera - t;
    if (at < 0.0 || at > PATH_TURN_MAX) {
      break;
    }
    float u = uAlong(row, at);
    if (u >= 1.0) {
      fell = true;
      break;
    }
    if (u <= 0.0) {
      break;
    }
    float r = 1.0 / u;
    vec3 p = r * (cos(t) * e1 + sin(t) * e2);
    // How steeply it crosses, from its path either side: the haze it goes through is its
    // thickness over that.
    float du = (uAlong(row, at + step_) - uAlong(row, at - step_)) / (2.0 * step_) * (inward ? 1.0 : -1.0);
    vec3 v = (-du / (u * u)) * (cos(t) * e1 + sin(t) * e2) + r * (-sin(t) * e1 + cos(t) * e2);
    float slope = max(abs(v.y) / length(v), 0.07);
    if (r > uInner * 0.8 && r < uOuter * 1.1) {
      float haze = 0.045 * r + 0.08;
      float e = profileAt(max(r, uInner)) * smoothstep(uInner * 0.8, uInner * 1.1, r) * (1.0 - smoothstep(uOuter * 0.5, uOuter * 1.05, r));
      e *= 0.55 + 0.9 * noise3(p * vec3(0.9, 2.0, 0.9) + vec3(0.0, uTime * 0.7, 0.0));
      float column = 1.7725 * haze / slope;
      glow += clear * e * column * 0.1;
      clear *= exp(-e * column * 0.12);
    }
    if (r > uInner && r < uOuter) {
      // The third crossing on is the thin ring, drawn whole below.
      if (k >= 2) {
        break;
      }
      vec2 e = disc(r, atan(p.z, p.x));
      light += clear * e.y * e.x;
      clear *= 1.0 - e.y;
      if (clear < 0.01) {
        break;
      }
    }
  }
  // Inward and inside the critical impact parameter, it falls in at the end.
  fell = fell || (inward && b < CRITICAL_B);
  // The thin ring at the shadow's edge: the disc's third and later images, which the table's rows
  // are too coarse to keep whole -- drawn as what they add up to, a line a pixel or so wide at the
  // critical impact parameter.
  if (inward) {
    float width = max(1.2 * D * uPixelAngle, 1e-4);
    float off = (b - CRITICAL_B) / width;
    light += clear * 0.55 * exp(-off * off);
  }
  // Coloured as film is exposed: the faint warm brown, orange, and white where it is brightest.
  vec3 colour = vec3(1.0) - exp(-(light * vec3(2.2, 1.0, 0.45) + glow * vec3(1.5, 0.85, 0.45)));
  if (fell) {
    gl_FragColor = vec4(colour, 1.0);
    return;
  }
  if (clear > 0.999 && max(colour.r, colour.g) < 0.002) {
    discard;
  }
  gl_FragColor = vec4(colour, 1.0 - clear);
}
`;

/** Draws the traced disc up onto the screen: its colour already weighted by its alpha. */
const SHOW_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uTraced;
uniform float uBloom;
varying vec2 vNdc;
void main() {
  vec2 uv = vNdc * 0.5 + 0.5;
  vec4 traced = texture2D(uTraced, uv);
  vec3 spill = 0.35 * textureLod(uTraced, uv, 2.0).rgb + 0.35 * textureLod(uTraced, uv, 3.5).rgb + 0.3 * textureLod(uTraced, uv, 5.0).rgb;
  vec4 colour = vec4(traced.rgb + uBloom * spill, traced.a);
  if (colour.a <= 0.0 && max(colour.r, colour.g) < 0.002) {
    discard;
  }
  gl_FragColor = colour;
}
`;

/**
 * The paths of light about a hole that does not spin (see the header), once: per row an impact
 * parameter b; in red 1/r along the path by the angle turned from far off -- FELL_U past where it
 * falls in, GONE_U past where it has left -- and in green the angle turned when 1/r first reaches
 * the column's own value of 1/r, 0 to 1. u'' = -u + (3/2) u², from u = 0, u' = 1/b, by RK4.
 */
let pathTable: THREE.DataTexture | null = null;
function lightPaths(): THREE.DataTexture {
  if (pathTable !== null) return pathTable;
  const data = new Uint16Array(PATH_ROWS * PATH_COLUMNS * 2);
  const substeps = 8;
  const dt = PATH_TURN_MAX / (PATH_COLUMNS - 1) / substeps;
  const along = new Float32Array(PATH_COLUMNS);
  const turned = new Float32Array(PATH_COLUMNS);
  const accel = (u: number): number => -u + 1.5 * u * u;
  for (let row = 0; row < PATH_ROWS; row += 1) {
    const s = row / (PATH_ROWS - 1);
    const b = Math.max(1e-4, CRITICAL_B + PATH_B_SPREAD * Math.sinh(ROW_A0 + s * (ROW_A1 - ROW_A0)));
    let u = 0;
    let w = 1 / b;
    let t = 0;
    let done: number | null = null;
    // The next column of 1/r to note the turned angle for, while the path is still coming in.
    let next = 1;
    let reached = 0;
    along[0] = 0;
    turned[0] = 0;
    for (let column = 1; column < PATH_COLUMNS; column += 1) {
      for (let k = 0; k < substeps && done === null; k += 1) {
        const u0 = u;
        const k1u = w;
        const k1w = accel(u);
        const k2u = w + 0.5 * dt * k1w;
        const k2w = accel(u + 0.5 * dt * k1u);
        const k3u = w + 0.5 * dt * k2w;
        const k3w = accel(u + 0.5 * dt * k2u);
        const k4u = w + dt * k3w;
        const k4w = accel(u + dt * k3u);
        u += (dt / 6) * (k1u + 2 * k2u + 2 * k3u + k4u);
        w += (dt / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
        t += dt;
        if (w > 0 || u > u0) {
          while (next < PATH_COLUMNS && next / (PATH_COLUMNS - 1) <= Math.min(u, 1)) {
            const target = next / (PATH_COLUMNS - 1);
            turned[next] = t - dt + ((target - u0) / (u - u0)) * dt;
            next += 1;
          }
          reached = t;
        }
        if (u >= 1) done = FELL_U;
        else if (u < 0) done = GONE_U;
      }
      along[column] = done ?? u;
    }
    // Where a path never comes: its nearest approach's angle, as the camera cannot be there.
    for (; next < PATH_COLUMNS; next += 1) turned[next] = reached;
    for (let column = 0; column < PATH_COLUMNS; column += 1) {
      const i = 2 * (row * PATH_COLUMNS + column);
      data[i] = THREE.DataUtils.toHalfFloat(along[column]!);
      data[i + 1] = THREE.DataUtils.toHalfFloat(turned[column]!);
    }
  }
  pathTable = new THREE.DataTexture(data, PATH_COLUMNS, PATH_ROWS, THREE.RGFormat, THREE.HalfFloatType);
  pathTable.minFilter = THREE.LinearFilter;
  pathTable.magFilter = THREE.LinearFilter;
  pathTable.wrapS = THREE.ClampToEdgeWrapping;
  pathTable.wrapT = THREE.ClampToEdgeWrapping;
  pathTable.needsUpdate = true;
  return pathTable;
}

const scratchHole = new THREE.Vector3();
const scratchSize = new THREE.Vector2();
const scratchClear = new THREE.Color();

/** Every fictional black hole's disc, while the Fiction layer is on (see the header). */
export function AccretionDiscs({
  store,
  clock,
  focus,
  visible,
}: {
  readonly store: EphemerisStore;
  readonly clock: SimClock;
  readonly focus: BodyId;
  readonly visible: boolean;
}) {
  const { camera, size, gl } = useThree();

  // The trace, drawn off screen at a fraction of the pixels: its quad, its scene, its target.
  const trace = useMemo(() => {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uViewToWorld: { value: new THREE.Matrix3() },
        uTanHalf: { value: new THREE.Vector2(1, 1) },
        uToHole: { value: new THREE.Vector3(0, 0, -1) },
        uDistance: { value: 1e6 },
        uEntry: { value: ENTRY_MIN_RS },
        uToDisc: { value: new THREE.Matrix3() },
        uInner: { value: 3 },
        uOuter: { value: 12 },
        uOmega: { value: 0 },
        uTime: { value: 0 },
        uPeriod: { value: FLOW_PERIOD_DAYS },
        uPaths: { value: lightPaths() },
        uPixelAngle: { value: 0.001 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      blending: THREE.NoBlending,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(quad);
    // Its mipmaps are the bloom's (SHOW_FRAGMENT_SHADER).
    const target = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: true,
      depthBuffer: false,
    });
    return { material, quad, scene, target, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  }, []);

  const mesh = useMemo(() => {
    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: { uTraced: { value: trace.target.texture }, uBloom: { value: BLOOM } },
        vertexShader: VERTEX_SHADER,
        fragmentShader: SHOW_FRAGMENT_SHADER,
        // Over what is beneath by its alpha, its colour already weighted by it.
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        transparent: false,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    quad.frustumCulled = false;
    quad.renderOrder = -0.4;
    quad.visible = false;
    return quad;
  }, [trace]);

  useEffect(
    () => () => {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      trace.quad.geometry.dispose();
      trace.material.dispose();
      trace.target.dispose();
      lensState.extraHoles.clear();
    },
    [mesh, trace],
  );

  // The disc's own clock, days: the simulation's, sped up (TURN_SPEEDUP).
  const turning = useRef<{ days: number; lastJd: number | null }>({ days: 0, lastJd: null });

  // After the lens has picked its hole and cleared what it draws (-0.5), before the bodies: the
  // hole's sphere is left undrawn while its shadow is traced here.
  useFrame(() => {
    mesh.visible = false;
    lensState.extraHoles.clear();
    const jd = clock.tdbJulianDay;
    const turn = turning.current;
    const clockMoved = turn.lastJd !== null && jd !== turn.lastJd;
    if (turn.lastJd !== null) {
      const step = (jd - turn.lastJd) * TURN_SPEEDUP;
      turn.days = (turn.days + Math.max(-TURN_DAYS_PER_FRAME, Math.min(TURN_DAYS_PER_FRAME, step))) % 1000;
    }
    turn.lastJd = jd;
    if (!visible) return;
    const camera3 = camera as THREE.PerspectiveCamera;
    const pixelsPerRadian = size.height / (2 * Math.tan((camera3.fov * Math.PI) / 360));
    let best: { id: BodyId; px: number; km: number } | null = null;
    for (const id of fictionBlackHoleIds()) {
      if (!store.isPropagatedBody(id)) continue;
      lensState.extraHoles.add(id);
      const record = fictionBlackHoleOf(id);
      const outer = record?.blackHole === undefined ? null : valueOf(record.blackHole.discOuterRs);
      const state = store.stateRelativeTo(id, focus, jd);
      if (state === null || outer === null) continue;
      const km = Math.hypot(
        state.position.x - camera.position.x * KM_PER_UNIT,
        state.position.y - camera.position.y * KM_PER_UNIT,
        state.position.z - camera.position.z * KM_PER_UNIT,
      );
      const px = ((outer * store.body(id).radiusEquatorialKm) / km) * pixelsPerRadian;
      if (px >= DRAWN_FROM_PX && (best === null || px > best.px)) best = { id, px, km };
    }
    if (best === null) return;
    const record = fictionBlackHoleOf(best.id);
    const pole = blackHoleDiscPole(best.id, jd);
    const state = store.stateRelativeTo(best.id, focus, jd);
    if (record?.blackHole === undefined || pole === null || state === null) return;
    const rs = store.body(best.id).radiusEquatorialKm;
    const gm = store.body(best.id).gmKm3S2;
    const uniforms = trace.material.uniforms;
    camera3.updateMatrixWorld();
    (uniforms['uViewToWorld']!.value as THREE.Matrix3).setFromMatrix4(camera3.matrixWorld);
    const tanHalf = Math.tan((camera3.fov * Math.PI) / 360);
    (uniforms['uTanHalf']!.value as THREE.Vector2).set(tanHalf * camera3.aspect, tanHalf);
    scratchHole
      .set(
        state.position.x - camera.position.x * KM_PER_UNIT,
        state.position.y - camera.position.y * KM_PER_UNIT,
        state.position.z - camera.position.z * KM_PER_UNIT,
      )
      .normalize();
    (uniforms['uToHole']!.value as THREE.Vector3).copy(scratchHole);
    uniforms['uDistance']!.value = best.km / rs;
    // The disc's frame: x across it, toward any fixed line in its plane; y its pole; z = x × y.
    const p = new THREE.Vector3(pole.x, pole.y, pole.z);
    const seed = Math.abs(p.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const across = seed.sub(p.clone().multiplyScalar(seed.dot(p))).normalize();
    const third = new THREE.Vector3().crossVectors(across, p);
    (uniforms['uToDisc']!.value as THREE.Matrix3).set(
      across.x, across.y, across.z,
      p.x, p.y, p.z,
      third.x, third.y, third.z,
    );
    const outer = valueOf(record.blackHole.discOuterRs) ?? 12;
    uniforms['uInner']!.value = valueOf(record.blackHole.discInnerRs) ?? 3;
    uniforms['uOuter']!.value = outer;
    uniforms['uEntry']!.value = Math.max(ENTRY_MIN_RS, ENTRY_PER_OUTER * outer);
    // Kepler's angular speed at one horizon, radians a day.
    uniforms['uOmega']!.value = Math.sqrt(gm / rs ** 3) * 86_400;
    uniforms['uTime']!.value = turn.days;

    // Traced off screen at no more than TRACE_PIXELS, cleared to nothing first.
    gl.getDrawingBufferSize(scratchSize);
    const scale = Math.min(1, Math.sqrt(TRACE_PIXELS / Math.max(1, scratchSize.x * scratchSize.y)));
    const width = Math.max(1, Math.round(scratchSize.x * scale));
    const height = Math.max(1, Math.round(scratchSize.y * scale));
    if (trace.target.width !== width || trace.target.height !== height) trace.target.setSize(width, height);
    uniforms['uPixelAngle']!.value = (2 * tanHalf) / height;
    const before = gl.getRenderTarget();
    gl.getClearColor(scratchClear);
    const clearAlpha = gl.getClearAlpha();
    gl.setRenderTarget(trace.target);
    gl.setClearColor(0x000000, 0);
    gl.clear(true, false, false);
    gl.render(trace.scene, trace.camera);
    gl.setRenderTarget(before);
    gl.setClearColor(scratchClear, clearAlpha);

    mesh.visible = true;
    lensState.drawnByLens.add(best.id);
    // The disc turns with the clock, a motion the scene's estimate of what moves on screen
    // (renderDemand.ts) does not know of: left to it, a still camera got the live floor's few
    // frames a second and the gas went round in jumps.
    if (clockMoved) renderDemand.animating();
  }, -0.4);

  return <primitive object={mesh} />;
}
