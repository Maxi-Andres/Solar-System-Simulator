import type { BodyId } from '@sss/tools/types';

import { conicPosition, type PerifocalState } from './conic.ts';
import { facetRadiusRatio } from './drawnSphere.ts';
import type { EphemerisStore } from './ephemerisStore.ts';
import { FICTION_SHIPS, fictionBodyId, valueOf, type FictionPlacement, type FictionShipRecord } from './fiction.ts';
import { shipBodyDefinition } from './hailMary.ts';
import { propagate } from './kepler.ts';
import { surfaceFrame, surfaceState } from './surface.ts';
import { add, cross, dot, normalize, scale, type StateVector, type Vec3 } from './vec3.ts';

/**
 * Fictional things placed by something other than an orbit of their own about a fictional world
 * (fiction.ts FictionPlacement): on the ground of a real body (2001's TMA-1 in Tycho), at a
 * Lagrange point of a real moon (2010's monolith between Jupiter and Io), or on a conic about the
 * Sun (Rama's hyperbola through the Solar System). Each a body of the store, its state about its
 * parent -- the Moon, Jupiter, the Sun -- as a landing site's or a craft's is.
 */

const AU_KM = 149_597_870.7;
const GM_SUN_KM3_S2 = 1.32712440018e11;
const Y: Vec3 = { x: 0, y: 1, z: 0 };

/** The star a body goes round in the end: up its parents to the first star -- the Sun, or Soell. */
function starOf(store: EphemerisStore, id: BodyId): BodyId {
  let at = id;
  for (let steps = 0; steps < 8 && store.body(at).kind !== 'star'; steps += 1) {
    const parent = store.body(at).parent;
    if (parent === null) return 'sun';
    at = parent;
  }
  return store.body(at).kind === 'star' ? at : 'sun';
}

/** What is posed: a placement's state and the way it faces, kept between calls. */
export class Placed {
  #up: Vec3 = { x: 0, y: 0, z: 1 };
  #lastJd: number;
  /** The perifocal axes of a conic, its P and Q. */
  readonly #axes: { readonly p: Vec3; readonly q: Vec3 } | null;

  constructor(
    readonly record: FictionShipRecord,
    readonly id: BodyId,
    readonly parent: BodyId,
    readonly placement: FictionPlacement,
    readonly store: EphemerisStore,
  ) {
    this.#lastJd = Date.now() / 86_400_000 + 2_440_587.5;
    if (placement.kind === 'conic') {
      const i = ((valueOf(placement.inclinationDeg) ?? 0) * Math.PI) / 180;
      const node = ((valueOf(placement.nodeDeg) ?? 0) * Math.PI) / 180;
      const w = ((valueOf(placement.periArgDeg) ?? 0) * Math.PI) / 180;
      const [cn, sn, ci, si, cw, sw] = [Math.cos(node), Math.sin(node), Math.cos(i), Math.sin(i), Math.cos(w), Math.sin(w)];
      this.#axes = {
        p: { x: cn * cw - sn * sw * ci, y: sn * cw + cn * sw * ci, z: sw * si },
        q: {
          x: -cn * sw - sn * cw * ci,
          y: -sn * sw + cn * cw * ci,
          z: cw * si,
        },
      };
    } else {
      this.#axes = null;
    }
  }

  /** Half its length, km: a thing on the ground stands on it, its middle that far up. */
  get #halfKm(): number {
    return (valueOf(this.record.lengthM) ?? 0) / 2000;
  }

  /** Its state about its parent at `jd`; null while what it is placed by is not yet known. */
  state(jd: number): StateVector | null {
    const p = this.placement;
    if (p.kind === 'surface') {
      const host = this.store.body(p.body);
      const lat = valueOf(p.latitudeDeg) ?? 0;
      const lon = valueOf(p.longitudeDeg) ?? 0;
      // On the ground as drawn, a little inside the true one where a facet sags (drawnSphere.ts).
      const drawn = facetRadiusRatio(lat, lon);
      const ground = surfaceState(host, lat, lon, jd);
      const { up } = surfaceFrame(host, lat, lon, jd);
      // A hair above it (1% of its height), so its foot does not flicker into the ground in the depth buffer.
      return {
        position: add(scale(ground.position, drawn), scale(up, this.#halfKm * 1.02)),
        velocity: scale(ground.velocity, drawn),
      };
    }
    if (p.kind === 'lagrange') {
      const moon = this.store.stateRelativeTo(p.moon, p.planet, jd);
      // Absent while the moon's own table is still coming, as the moon is.
      if (moon === null) return null;
      const mu =
        this.store.body(p.moon).gmBodyOnlyKm3S2 / (this.store.body(p.planet).gmBodyOnlyKm3S2 + this.store.body(p.moon).gmBodyOnlyKm3S2);
      // The Hill radius's share of the moon's distance: L1 that far inside the moon, L2 outside.
      const hill = Math.cbrt(mu / 3);
      const k = p.point === 1 ? 1 - hill : 1 + hill;
      // Off the point along the moon's motion, as far as it is said to stand.
      const ahead = p.aheadKm === undefined ? 0 : (valueOf(p.aheadKm) ?? 0);
      return {
        position: add(scale(moon.position, k), scale(normalize(moon.velocity), ahead)),
        velocity: scale(moon.velocity, k),
      };
    }
    const q = (valueOf(p.perihelionAu) ?? 1) * AU_KM;
    const e = valueOf(p.eccentricity) ?? 1.1;
    const tp = valueOf(p.perihelionJd) ?? jd;
    const perifocal: PerifocalState = { x: 0, y: 0, vx: 0, vy: 0 };
    conicPosition(q, e, jd - tp, GM_SUN_KM3_S2, perifocal);
    const { p: P, q: Q } = this.#axes!;
    return {
      position: add(scale(P, perifocal.x), scale(Q, perifocal.y)),
      velocity: add(scale(P, perifocal.vx), scale(Q, perifocal.vy)),
    };
  }

  /** Its up at the last instant it was posed. */
  get up(): Vec3 {
    return this.#up;
  }

  /**
   * The way it faces at `jd`, into `out` (the model's +z), and its up (+y): a thing on the ground
   * upright, its broad face along its heading; a thing at a Lagrange point turned to the moon, the
   * moon's orbital pole up; a thing on a conic along its motion, the orbit's pole up.
   */
  pose(jd: number, out: { x: number; y: number; z: number }): void {
    this.#lastJd = jd;
    const p = this.placement;
    let bow: Vec3;
    if (p.kind === 'surface') {
      const frame = surfaceFrame(this.store.body(p.body), valueOf(p.latitudeDeg) ?? 0, valueOf(p.longitudeDeg) ?? 0, jd);
      const heading = ((valueOf(p.headingDeg) ?? 0) * Math.PI) / 180;
      bow = add(scale(frame.north, Math.cos(heading)), scale(frame.east, Math.sin(heading)));
      this.#up = frame.up;
    } else if (p.kind === 'lagrange') {
      // While the moon's table is coming, its elements say well enough which way it lies: the
      // framing is asked for the moment it is searched for, before the table may be in.
      const elements = this.store.elementsFor(p.moon);
      const moon = this.store.stateRelativeTo(p.moon, p.planet, jd) ?? (elements === null ? null : propagate(elements, jd));
      bow = moon === null ? Y : normalize(moon.position);
      this.#up = moon === null ? Y : normalize(cross(moon.position, moon.velocity));
    } else {
      const s = this.state(jd);
      bow = s === null ? Y : normalize(s.velocity);
      if (s !== null) this.#up = normalize(cross(s.position, s.velocity));
    }
    out.x = bow.x;
    out.y = bow.y;
    out.z = bow.z;
  }

  /**
   * Where it is first seen from, six of its sizes out, its up up: a thing on the ground from in
   * front of its face and a little above; a thing at a Lagrange point from the moon's side, a little
   * off, so it stands against the planet or the moon, whichever is lit -- a black slab is seen
   * against nothing else; a thing on a conic from its side, the Sun's side, a little ahead.
   */
  framing(): {
    readonly km: number;
    readonly view: {
      direction: [number, number, number];
      up: [number, number, number];
    };
  } | null {
    const out = { x: 0, y: 0, z: 1 };
    this.pose(this.#lastJd, out);
    const bow: Vec3 = out;
    const up = this.#up;
    // A ship seen at a slant from nearer: it shows foreshortened, and from six of its sizes it is a speck.
    const ship = this.placement.kind === 'lagrange' && this.record.look.kind === 'ship';
    // A ring world from beyond its moon, off to the side, so the moon does not stand between.
    const ring = this.placement.kind === 'lagrange' && this.record.look.kind === 'ring';
    const km = (ship ? 2.5 : ring ? 5.5 : 6) * this.#halfKm;
    let d: Vec3;
    if (this.placement.kind === 'surface') {
      // In front of its face, a little above it.
      d = normalize(add(scale(bow, 0.85), scale(up, 0.35)));
    } else if (this.placement.kind === 'lagrange') {
      // Its faces to the planet and the moon, each some 20° across from L1, and whichever side of
      // them faces it the Sun lights the other's: from the moon's side when the planet's face is
      // lit, the planet behind it; otherwise from the planet's side, the moon behind it.
      // Its star's way from the planet, which is known before the moon's table is in.
      const star = starOf(this.store, this.placement.planet);
      const sun = this.store.stateRelativeTo(star, this.placement.planet, this.#lastJd);
      const planetLit = sun === null || dot(sun.position, bow) > 0;
      const toward = planetLit ? bow : scale(bow, -1);
      // Across its axis, on its star's side: what faces the camera is lit, not seen against the light.
      const side = cross(up, bow);
      const across = sun !== null && dot(sun.position, side) < 0 ? scale(side, -1) : side;
      d = ring
        ? // A ring world, its axis the orbit's pole, the line to its moon in its plane: from the moon's
          // side when the planet's face is lit, the planet behind it -- the picture the work gives --
          // otherwise from the planet's, the lit moon behind it; well above its plane, so it shows
          // as an open ellipse, toward its star, and beyond the moon, which stands off to one side.
          normalize(add(add(scale(across, 0.35), scale(toward, 0.75)), scale(up, 0.55)))
        : ship
        ? // A ship, long along its bow (Discovery): 35° off its axis, toward its side, so it is seen
          // at length -- along its axis only its end would show -- with the lit disc still in view
          // behind it, off to one side.
          normalize(add(add(scale(cross(up, toward), 0.57), scale(toward, 0.82)), scale(up, 0.06)))
        : // A little off its axis, some 8°: the 20° disc behind it still fills the view behind the slab.
          normalize(add(add(scale(toward, 0.99), scale(cross(up, toward), 0.12)), scale(up, 0.06)));
    } else {
      // From the side, broadside to its length, on the Sun's side of it, a little ahead: far out the
      // Sun lies nearly along its path, and from there only its end would show.
      const sun = this.store.stateRelativeTo('sun', this.id, this.#lastJd);
      const toward = sun === null ? up : normalize(sun.position);
      const across = add(toward, scale(bow, -dot(toward, bow)));
      const acrossLength = Math.hypot(across.x, across.y, across.z);
      const beside = acrossLength < 1e-6 ? up : scale(across, 1 / acrossLength);
      d = normalize(add(scale(beside, 0.94), scale(bow, 0.34)));
    }
    return { km, view: { direction: [d.x, d.y, d.z], up: [up.x, up.y, up.z] } };
  }
}

const placedById = new Map<BodyId, Placed>();

export function placedOf(id: BodyId): Placed | null {
  return placedById.get(id) ?? null;
}

/** placedOf's framing, for App.tsx's focus framing; null for anything else. */
export function placedFraming(id: BodyId): ReturnType<Placed['framing']> | null {
  return placedById.get(id)?.framing() ?? null;
}

/** The body a placement hangs from: the ground's body, the planet, the Sun. */
function parentOf(p: FictionPlacement): BodyId {
  return p.kind === 'surface' ? p.body : p.kind === 'lagrange' ? p.planet : 'sun';
}

/** Makes every placed fictional thing a body once what it hangs from is one; returns the ids added. */
export function placePlacements(store: EphemerisStore, ships: readonly FictionShipRecord[] = FICTION_SHIPS): BodyId[] {
  const added: BodyId[] = [];
  const there = (id: BodyId): boolean => store.isPropagatedBody(id) || store.bodies.some((body) => body.id === id);
  for (const record of ships) {
    const { placement } = record;
    const id = fictionBodyId(record.id);
    if (placement === undefined || store.isPropagatedBody(id)) continue;
    const parent = parentOf(placement);
    if (!there(parent) || (placement.kind === 'lagrange' && !there(placement.moon))) continue;
    const placed = new Placed(record, id, parent, placement, store);
    // Asks for the moon's table now, while nobody is looking: it comes in chunks, and a moon is
    // drawn from its chunk only once it is near. By the time this is searched for, it is here.
    if (placement.kind === 'lagrange') store.stateRelativeTo(placement.moon, placement.planet, Date.now() / 86_400_000 + 2_440_587.5);
    placedById.set(id, placed);
    store.addPropagatedBody({ ...shipBodyDefinition(record), parent }, null, (jd) => placed.state(jd), {
      exact: true,
      aboutParent: true,
      coverage: {
        startJd: Number.NEGATIVE_INFINITY,
        stopJd: Number.POSITIVE_INFINITY,
      },
    });
    added.push(id);
  }
  return added;
}
