import type { BodyDefinition, BodyId } from '@sss/tools/types';

import { alphaCenMember } from './alphaCenBodies.ts';
import { blackHoleDefinition } from './blackHoles.ts';
import type { EphemerisStore } from './ephemerisStore.ts';
import { GM_EARTH, planetStateAboutStar, type ExoPlanet } from './exoplanets.ts';
import {
  FICTION,
  FICTION_ANCHOR_STARS,
  FICTION_COLOR,
  FICTION_STARS,
  type FictionAnchorStar,
  type FictionStarRecord,
  fictionBodyId,
  fictionRecord,
  inventedOrbit,
  valueOf,
  type FictionAnchor,
  type FictionRecord,
} from './fiction.ts';
import { stateToOsculatingElements } from './kepler.ts';
import { lagrangeState, massRatio } from './lagrange.ts';
import { companionBodyIdOf } from './multipleStars.ts';
import { registerStarDirection, towardStar } from './planetarySystems.ts';
import { addStarBody, addStarRecordBody, setStarDisc, starBodyDefinition, starBodyFacts } from './starBodies.ts';
import { idSeed, seededRandom } from './seeded.ts';
import { LY_KM, mapSquarePositionKm, PC_KM } from './starWars.ts';
import { temperatureToColorIndex } from '../scene/blackbody.ts';
import type { StarNameIndex, Stars3dSource } from './stars3d.ts';
import { J2000_JD } from './time.ts';
import type { StateVector, Vec3 } from './vec3.ts';

/**
 * Fiction's worlds made bodies (fiction.ts): each about the real body its canon anchors it to,
 * on the same machinery a real planet of another star runs on -- exoplanets.ts's orbit on the
 * sky's axes at its star, a state about its parent, so the frame tree carries it with the star
 * as the star moves (planetarySystems.ts addPlanets). A moon goes about its planet the same way.
 *
 * Added to the store only, never to a real system's list: planetarySystems.ts, alphaCenAPlanets.ts
 * and the Archive do not know them, so no count, list or statistic of real planets takes one in
 * (fictionBodies.test.ts). Done when the Fiction layer is first switched on (scene/fiction/), so
 * with it off they cost nothing.
 */

const AU_KM = 149_597_870.7;
const DAY_S = 86_400;

/**
 * The body a fictional one goes about, once its anchor is a body; null before. For a Lagrange
 * point, the star the point's planet goes round: a Trojan orbits the star, not the planet.
 */
export function resolveAnchor(store: EphemerisStore, anchor: FictionAnchor): BodyId | null {
  if (anchor.kind === 'alphaCen') {
    return store.bodies.find((body) => alphaCenMember(body.id) === anchor.member)?.id ?? null;
  }
  // An overlay is no body of its own: drawn over the real one (SolarSystem.tsx), never placed.
  if (anchor.kind === 'overlay') return null;
  if (anchor.kind === 'star') return starBodyByDesignation(store, anchor.designation);
  if (anchor.kind === 'starMember') {
    const id = companionBodyIdOf(anchor.system, anchor.key);
    return id !== null && store.isPropagatedBody(id) ? id : null;
  }
  if (anchor.kind === 'fictionStar') {
    const star = fictionBodyId(anchor.id);
    return store.isPropagatedBody(star) ? star : null;
  }
  const id = fictionBodyId(anchor.kind === 'fiction' ? anchor.id : anchor.of);
  if (!store.isPropagatedBody(id)) return null;
  return anchor.kind === 'fiction' ? id : store.body(id).parent;
}

/**
 * The orbit as exoplanets.ts draws one, about a parent of GM `gmParent` (km^3/s^2): the record's
 * values, or for a place the canon does not give, its invented orbit (fiction.ts inventedOrbit),
 * the same every time. The period from Kepler's third law where the record has none.
 */
export function fictionOrbit(record: FictionRecord, gmParentKm3S2: number): ExoPlanet {
  const massEarth = valueOf(record.massEarth) ?? 0;
  // Made up only where the record gives no distance of its own: a place invented for a whole
  // system (Star Wars' galaxy) keeps the orbits its record gives within it.
  const invented =
    record.position === 'invented' && valueOf(record.orbit.semiMajorAxisKm) === null
      ? inventedOrbit(record.id, { minKm: 0.3 * AU_KM, maxKm: 3 * AU_KM })
      : null;
  const mu = gmParentKm3S2 + massEarth * GM_EARTH;
  const given = record.orbit.periodDays === undefined ? null : valueOf(record.orbit.periodDays);
  // Drawn at the period's distance about the parent's mass, where the record asks (FictionOrbit).
  const a =
    invented?.semiMajorAxisKm ??
    (record.orbit.drawnFromPeriod === true && given !== null && gmParentKm3S2 > 0
      ? Math.cbrt((mu * (given * DAY_S) ** 2) / (4 * Math.PI ** 2))
      : null) ??
    valueOf(record.orbit.semiMajorAxisKm) ??
    AU_KM;
  const periodDays = given ?? (2 * Math.PI * Math.sqrt(a ** 3 / mu)) / DAY_S;
  // Periastron that long before J2000 that the mean anomaly then is the record's.
  const meanAnomalyDeg = record.orbit.meanAnomalyDeg === undefined ? 0 : (valueOf(record.orbit.meanAnomalyDeg) ?? 0);
  return {
    id: fictionBodyId(record.id),
    name: record.name,
    // Never drawn or counted as one: exoPlanetOf does not know it. The shape is for the sums.
    status: 'candidate',
    periodDays,
    semiMajorAxisAu: a / AU_KM,
    eccentricity: invented?.eccentricity ?? valueOf(record.orbit.eccentricity) ?? 0,
    argPeriastronDeg: 0,
    massEarth,
    massIsMinimum: false,
    phase: { kind: 'periastron', jd: J2000_JD - (meanAnomalyDeg / 360) * periodDays },
    inclinationDeg: invented?.inclinationDeg ?? valueOf(record.orbit.inclinationDeg),
    nodeDeg: invented?.nodeDeg ?? valueOf(record.orbit.nodeDeg),
    reference: `${record.work.title} (fiction)`,
  };
}

/**
 * The body a fictional world is: a sphere of its radius, drawn in its own look and lit by its
 * star (SolarSystem.tsx), its marker, orbit and label in fiction's colour.
 */
export function fictionBodyDefinition(record: FictionRecord, parent: BodyId): BodyDefinition {
  const radiusKm = valueOf(record.radiusKm) ?? 1;
  const gm = (valueOf(record.massEarth) ?? 0) * GM_EARTH;
  return {
    id: fictionBodyId(record.id),
    name: record.name,
    horizonsId: '',
    center: '',
    elementsCenter: '',
    stepDays: 0,
    vectorWindow: 'full',
    parent,
    // A Trojan is a minor body, as Jupiter's are asteroids; it is shown with the planets all the
    // same (fiction.ts fictionLayerKind).
    kind: record.kind === 'trojan' ? 'asteroid' : record.kind,
    radiusEquatorialKm: radiusKm,
    radiusPolarKm: radiusKm,
    gmKm3S2: gm,
    gmBodyOnlyKm3S2: gm,
    rotationPeriodHours: null,
    axialTiltDeg: null,
    rotation: null,
    triaxialRadiiKm: null,
    color: FICTION_COLOR,
    // A Trojan's orbit is its planet's, drawn already.
    drawOrbit: record.kind !== 'trojan',
    textures: null,
    rings: null,
    mission: null,
  };
}

/** The star body carrying `designation` (starBodies.ts), or null while there is none. */
export function starBodyByDesignation(store: EphemerisStore, designation: string): BodyId | null {
  for (const body of store.bodies) {
    if (body.kind === 'star' && starBodyFacts(body.id)?.designations.includes(designation) === true) return body.id;
  }
  return null;
}

/**
 * Makes the stars fiction is anchored to by catalogue bodies, pinned, with their measured mass --
 * 40 Eridani A, for Erid and Vulcan -- and their companions, so they are named in those worlds'
 * skies (fiction.ts FICTION_ANCHOR_STARS). Called once the Fiction layer is on (App.tsx); they stay
 * bodies after, as any star gone to does. A star already a body without its mass -- found by search
 * before the layer was on -- is made again with it, unless the camera is on it: the worlds' orbits
 * are drawn with it.
 */
export async function ensureFictionStars(
  store: EphemerisStore,
  stars3d: Stars3dSource,
  names: StarNameIndex,
  keep: BodyId,
): Promise<void> {
  const entryOf = (designation: string): number | null => {
    const { designations } = names.names;
    for (let k = 0; k < names.names.count; k += 1) {
      if (designations[k]?.includes(designation) === true) return k;
    }
    return null;
  };
  for (const star of FICTION_ANCHOR_STARS) {
    const k = entryOf(star.designation);
    if (k === null) {
      if (star.unnamed !== undefined) await ensureUnnamedAnchorStar(store, stars3d, star, keep);
      continue;
    }
    const existing = starBodyByDesignation(store, star.designation);
    if (existing !== null && store.body(existing).gmBodyOnlyKm3S2 === 0 && existing !== keep) {
      store.removePropagatedBody(existing);
    }
    await addStarBody(store, stars3d, names, k, keep, true, star.massSun);
    for (const companion of star.companions) {
      const c = entryOf(companion);
      if (c !== null) await addStarBody(store, stars3d, names, c, keep, true);
    }
  }
}

const SOLAR_RADIUS_KM = 695_700;

/** A direction seeded from an id, the same every time: uniform over the sphere. */
function seededDirection(id: string): Vec3 {
  const random = seededRandom(idSeed(id));
  const z = 2 * random() - 1;
  const phi = 2 * Math.PI * random();
  const r = Math.sqrt(1 - z * z);
  return { x: r * Math.cos(phi), y: r * Math.sin(phi), z };
}

/**
 * Where a star of the fiction's own is, km from the Sun: its map square laid on its galaxy
 * (starWars.ts); or near a real star, that far from where the star is when first placed, in a
 * direction seeded from its id -- null until that star is a body, so `store` is asked; or -- a companion -- that far
 * from its star along the galaxy map's east, held still.
 */
export function fictionStarPositionKm(star: FictionStarRecord, store?: EphemerisStore): Vec3 | null {
  if (star.galaxyCentre !== undefined) {
    const p = star.galaxyCentre.positionPc;
    return { x: p.x * PC_KM, y: p.y * PC_KM, z: p.z * PC_KM };
  }
  if (star.near !== undefined) {
    const real = store === undefined ? null : starBodyByDesignation(store, star.near.designation);
    const distance = valueOf(star.near.distanceLy);
    // Where the star is now, from the Sun, whose table holds today from the start (not J2000's):
    // what it has moved since is kilometres against light years.
    const now = Date.now() / 86_400_000 + 2_440_587.5;
    const there = real === null || store === undefined ? null : store.stateRelativeTo(real, 'sun', now);
    if (there === null || distance === null) return null;
    const direction = seededDirection(star.id);
    return {
      x: there.position.x + direction.x * distance * LY_KM,
      y: there.position.y + direction.y * distance * LY_KM,
      z: there.position.z + direction.z * distance * LY_KM,
    };
  }
  const square = star.mapSquare === undefined ? null : valueOf(star.mapSquare);
  if (square === null) return null;
  const within = star.withinSquare;
  const at = mapSquarePositionKm(
    square,
    within === undefined ? undefined : { east: valueOf(within.eastLy) ?? 0, north: valueOf(within.northLy) ?? 0 },
  );
  if (star.companionOf === undefined) return at;
  const host = FICTION_STARS.find((other) => other.id === star.companionOf!.id);
  const hostAt = host === undefined ? null : fictionStarPositionKm(host);
  const separation = valueOf(star.companionOf.separationAu);
  if (hostAt === null || separation === null) return null;
  // Off its star by the separation, in a fixed direction: the canon gives none, and any will do.
  const direction = { x: Math.cos(1.1), y: Math.sin(1.1) * 0.6, z: Math.sin(1.1) * 0.8 };
  return {
    x: hostAt.x + direction.x * separation * AU_KM,
    y: hostAt.y + direction.y * separation * AU_KM,
    z: hostAt.z + direction.z * separation * AU_KM,
  };
}

/** The fiction's black holes made bodies, by body id: what the disc and the framing are drawn from. */
const fictionBlackHoles = new Map<BodyId, { readonly star: FictionStarRecord; readonly store: EphemerisStore }>();

/** A black hole of the fiction's own that is a body (placeFictionStars), with its record; null for anything else. */
export function fictionBlackHoleOf(id: BodyId): FictionStarRecord | null {
  return fictionBlackHoles.get(id)?.star ?? null;
}

/** The fiction's black holes that are bodies, by body id. */
export function fictionBlackHoleIds(): readonly BodyId[] {
  return [...fictionBlackHoles.keys()];
}

/**
 * The pole of a fictional black hole's disc, scene frame: the orbital pole of the world whose plane it
 * is in (FictionStarRecord.blackHole.planeOf), from that world's state about it. Null until that world
 * is a body.
 */
export function blackHoleDiscPole(id: BodyId, jd: number): Vec3 | null {
  const held = fictionBlackHoles.get(id);
  const planeOf = held?.star.blackHole?.planeOf;
  if (held === undefined || planeOf === undefined) return null;
  const world = fictionBodyId(planeOf);
  if (!held.store.isPropagatedBody(world)) return null;
  const s = held.store.stateRelativeTo(world, id, jd);
  if (s === null) return null;
  const { position: r, velocity: v } = s;
  const n = { x: r.y * v.z - r.z * v.y, y: r.z * v.x - r.x * v.z, z: r.x * v.y - r.y * v.x };
  const length = Math.hypot(n.x, n.y, n.z);
  return length === 0 ? null : { x: n.x / length, y: n.y / length, z: n.z / length };
}

/**
 * Where a fictional black hole is first seen from: as the film first shows Gargantua, its disc
 * nearly edge-on -- six degrees above its plane -- close, at 1.8 times the disc's outer radius,
 * so the disc runs across the shadow and the light bent over and under it rings it; its pole up.
 * Null for anything else, or before its disc's plane is known.
 */
export function blackHoleFraming(id: BodyId): { readonly km: number; readonly view: { direction: [number, number, number]; up: [number, number, number] } } | null {
  const held = fictionBlackHoles.get(id);
  const disc = held?.star.blackHole;
  if (held === undefined || disc === undefined) return null;
  const jd = Date.now() / 86_400_000 + 2_440_587.5;
  const pole = blackHoleDiscPole(id, jd);
  if (pole === null) return null;
  const rs = held.store.body(id).radiusEquatorialKm;
  const outer = valueOf(disc.discOuterRs) ?? 12;
  // Across the disc: any line in its plane, the one toward the Sun's side, which is fixed.
  const from = fictionStarPositionKm(held.star);
  const sun = from === null ? { x: 1, y: 0, z: 0 } : { x: -from.x, y: -from.y, z: -from.z };
  const along = dotV(sun, pole);
  const flat = { x: sun.x - along * pole.x, y: sun.y - along * pole.y, z: sun.z - along * pole.z };
  const flatLength = Math.hypot(flat.x, flat.y, flat.z) || 1;
  const tilt = (6 * Math.PI) / 180;
  const c = Math.cos(tilt) / flatLength;
  const s = Math.sin(tilt);
  const d = { x: flat.x * c + pole.x * s, y: flat.y * c + pole.y * s, z: flat.z * c + pole.z * s };
  return { km: 1.8 * outer * rs, view: { direction: [d.x, d.y, d.z], up: [pole.x, pole.y, pole.z] } };
}

function dotV(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/**
 * Makes the fiction's own stars bodies (fiction.ts FICTION_STARS): each a star like any other --
 * a disc of its radius in its temperature's colour, its mass for its worlds' orbits -- held still
 * where its galaxy and map put it, or by the real star it is near once that is a body, and its direction registered so its worlds' orbits are laid
 * out against it. A black hole (Gargantua) is made one, of its mass (blackHoles.ts), at its galaxy's
 * centre: drawn as its shadow, its disc by scene/AccretionDisc.tsx. Returns the ids added.
 */
export function placeFictionStars(store: EphemerisStore): BodyId[] {
  const added: BodyId[] = [];
  for (const star of FICTION_STARS) {
    const id = fictionBodyId(star.id);
    if (store.isPropagatedBody(id)) continue;
    const position = fictionStarPositionKm(star, store);
    const temperature = valueOf(star.temperatureK);
    const radius = valueOf(star.radiusSun);
    const mass = valueOf(star.massSun);
    if (position === null || temperature === null || radius === null || mass === null) continue;
    const length = Math.hypot(position.x, position.y, position.z);
    if (star.blackHole !== undefined) {
      registerStarDirection(id, { x: position.x / length, y: position.y / length, z: position.z / length });
      const state: StateVector = { position, velocity: { x: 0, y: 0, z: 0 } };
      store.addPropagatedBody({ ...blackHoleDefinition(id, star.name, mass), color: FICTION_COLOR }, null, () => state, { exact: true });
      fictionBlackHoles.set(id, { star, store });
      added.push(id);
      continue;
    }
    const colorIndex = temperatureToColorIndex(temperature);
    setStarDisc(id, colorIndex, temperature);
    registerStarDirection(id, { x: position.x / length, y: position.y / length, z: position.z / length });
    const state: StateVector = { position, velocity: { x: 0, y: 0, z: 0 } };
    store.addPropagatedBody(
      { ...starBodyDefinition(id, star.name, colorIndex, radius * SOLAR_RADIUS_KM, mass), color: FICTION_COLOR },
      null,
      () => state,
      { exact: true },
    );
    added.push(id);
  }
  return added;
}

/**
 * An anchor star the names index does not list (FictionAnchorStar.unnamed) made a body: found by its
 * Hipparcos number in the 3D catalogue, named and sized here, pinned; and its companions likewise.
 */
async function ensureUnnamedAnchorStar(store: EphemerisStore, stars3d: Stars3dSource, star: FictionAnchorStar, keep: BodyId): Promise<void> {
  const make = async (
    hip: number,
    entry: { display: string; designations: readonly string[]; spectralType: string },
    massSun: number | null,
    radiusSun: number | null,
  ): Promise<void> => {
    const at = await stars3d.indexOfHip(hip);
    if (at === null) return;
    await addStarRecordBody(
      store,
      stars3d,
      at.tier,
      at.index,
      { display: entry.display, iau: false, designations: entry.designations, system: null, nearest: null, spectralType: entry.spectralType },
      keep,
      true,
      massSun,
      radiusSun,
    );
  };
  const own = star.unnamed!;
  if (starBodyByDesignation(store, star.designation) === null) await make(own.hip, own, star.massSun, own.radiusSun);
  for (const companion of star.unnamedCompanions ?? []) {
    if (starBodyByDesignation(store, companion.designations[0] ?? companion.display) === null) {
      await make(companion.hip, companion, companion.massSun, companion.radiusSun);
    }
  }
}

/**
 * Resolves with `id` once it is a body: at once if it is, or when the Fiction layer's chunk has
 * placed it -- search switches the layer on and goes to the world the moment it is there.
 */
export function whenPlaced(store: EphemerisStore, id: BodyId): Promise<BodyId> {
  // A body from the start -- Venus, which a Petrova line runs to -- is there already.
  const there = (): boolean => store.isPropagatedBody(id) || store.bodies.some((body) => body.id === id);
  if (there()) return Promise.resolve(id);
  return new Promise((resolve) => {
    const unsubscribe = store.subscribe(() => {
      if (!there()) return;
      unsubscribe();
      resolve(id);
    });
  });
}

/**
 * A fictional body's state about its parent at an instant: on its own orbit (exoplanets.ts), or
 * at its planet's L4 or L5 (lagrange.ts) -- the planet's state about the star turned 60 degrees
 * about its orbit's pole. Null for a Lagrange point of a record that is not there.
 */
function stateFunction(record: FictionRecord, gmParent: number, toward: Vec3): ((jd: number) => StateVector) | null {
  const anchor = record.anchor;
  if (anchor.kind !== 'lagrange') {
    const orbit = fictionOrbit(record, gmParent);
    return (jd) => planetStateAboutStar(orbit, jd, toward);
  }
  const planet = fictionRecord(anchor.of);
  if (planet === null) return null;
  const orbit = fictionOrbit(planet, gmParent);
  const mu = massRatio(gmParent, (valueOf(planet.massEarth) ?? 0) * GM_EARTH);
  return (jd) => lagrangeState(planetStateAboutStar(orbit, jd, toward), mu, anchor.point);
}

/** The unit direction from the Sun to the star a body is about: its own, or its nearest ancestor's. */
function towardHost(store: EphemerisStore, id: BodyId): Vec3 | null {
  for (let current: BodyId | null = id; current !== null; current = store.body(current).parent) {
    const toward = towardStar(current);
    if (toward !== null) return toward;
  }
  return null;
}

/**
 * Makes every record whose anchor is a body a body itself, parents before moons, and returns the
 * ids added. A record whose anchor is not a body yet -- Alpha Centauri before its stars are
 * placed -- is left for a later call.
 */
export function placeFiction(store: EphemerisStore, records: readonly FictionRecord[] = FICTION): BodyId[] {
  const added: BodyId[] = [];
  let progress = true;
  while (progress) {
    progress = false;
    for (const record of records) {
      const id = fictionBodyId(record.id);
      if (store.isPropagatedBody(id)) continue;
      const parent = resolveAnchor(store, record.anchor);
      const toward = parent === null ? null : towardHost(store, parent);
      if (parent === null || toward === null) continue;
      const gmParent = store.body(parent).gmBodyOnlyKm3S2;
      const state = stateFunction(record, gmParent, toward);
      if (state === null) continue;
      const mu = gmParent + (valueOf(record.massEarth) ?? 0) * GM_EARTH;
      store.addPropagatedBody(
        fictionBodyDefinition(record, parent),
        // What the orbit line is first drawn from, as a real planet's (planetarySystems.ts).
        stateToOsculatingElements(state(J2000_JD), mu, J2000_JD, id, parent),
        state,
        // Not flagged approximate: there is no better answer it falls back from. The FICTION
        // tag says what it is.
        { aboutParent: true, exact: true },
      );
      added.push(id);
      progress = true;
    }
  }
  return added;
}
