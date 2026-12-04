import { surfaceLuminanceRelativeToSun, temperatureToColorIndex } from '../scene/blackbody.ts';
import { skyAxes } from './exoplanets.ts';
import { julianEpochJd, skyOrbitState, type SkyOrbit } from './skyOrbit.ts';
import { normalizeName } from './normalizeName.ts';
import { starState, type StarNameIndex } from './stars3d.ts';
import type { StateVector, Vec3 } from './vec3.ts';

/**
 * The bright stars the catalogue holds as one point that are two, three or four stars, each put
 * on its measured orbit (orbitingStars.ts), as Sirius and Alpha Centauri are: Spica, Capella,
 * Castor's two pairs about each other, Algol's eclipsing pair and its third star, Alnitak,
 * Procyon and its white dwarf, Polaris and its companion, and 36 Ophiuchi A and B.
 *
 * **A system is a tree of orbits.** Each orbit is of one part about another -- a star, or a
 * pair's barycentre -- in the visual-binary elements (skyOrbit.ts), the orbiting part's
 * argument of periastron, its node the one where it recedes. Each part is placed about its
 * parent's barycentre by the other's share of their mass.
 *
 * **Its size is an angle, at the distance the catalogue draws the system at** -- as the famous
 * stars' discs are (brightStars.ts): so from here the stars stand apart by what was measured,
 * whatever the dispute over how far off they are. A radius is likewise scaled from its paper's
 * distance to the catalogue's. Orbits known only from spectra and light curves (Spica's) have no
 * angle, and are in AU.
 *
 * **Where the catalogue's point is.** Its record (stars3d, J2000) is one star's or one pair's
 * light, moving straight. Where an orbit is short against Hipparcos's three years (Spica's four
 * days, Capella's 104, Algol's 680) the mission saw its mean, the barycentre near enough, and the
 * system moves straight from it. Where it is long (Procyon's 41 years, Polaris's 29, Castor's
 * 459, Alnitak's 7.4), the record is its brighter star at the mission's epoch, 1991.25, moving
 * as that star moved then; the barycentre is worked out from it as Sirius's is (sirius.ts) --
 * the star's place less its orbit then, and its motion across the sky less its orbit's -- keeping
 * the catalogue's radial velocity, the system's.
 *
 * Mintaka stays a point: its inner pair is known from spectra and eclipses, with no node, and its
 * outer orbit is preliminary. Castor C, YY Geminorum, is its own star in the catalogue, 71" off
 * on no published orbit.
 */

const AU_KM = 149_597_870.7;
const SOLAR_RADIUS_KM = 695_700;
const HIPPARCOS_EPOCH_JD = julianEpochJd(1991.25);
const DAYS_PER_YEAR = 365.25;

/** A star of a system: its name, mass, size and temperature, each from its paper. */
export interface MemberStar {
  readonly key: string;
  readonly name: string;
  readonly massSun: number;
  /** Its radius, solar radii, at the paper's distance; scaled to the catalogue's (radiusKm). */
  readonly radiusSun: number;
  readonly temperatureK: number;
}

/** One part's orbit about the other: elements as a paper gives them, the orbiting part's ω. */
export interface MemberOrbit {
  readonly periodDays: number;
  readonly periastronJd: number;
  readonly eccentricity: number;
  /** Semi-major axis: an angle, mas, or for an orbit seen only in spectra, AU. */
  readonly semiMajorAxis: { readonly mas: number } | { readonly au: number };
  readonly inclinationDeg: number;
  readonly nodeDeg: number;
  readonly argPeriastronDeg: number;
  /** Apsidal motion, degrees a day, where measured (Spica's). */
  readonly apsidalDegPerDay?: number;
}

export type SystemPart =
  | { readonly star: MemberStar }
  | { readonly orbit: MemberOrbit; readonly primary: SystemPart; readonly secondary: SystemPart };

export interface MultipleStar {
  readonly id: string;
  readonly name: string;
  /** The catalogue's record (stars3d, J2000): position pc, velocity km/s, as its file holds it. */
  readonly record: readonly number[];
  /** The distance its papers' radii are at, pc. */
  readonly paperDistancePc: number;
  /**
   * What the record follows: the barycentre, or one part's light at its astrometry's epoch --
   * Hipparcos's 1991.25, or Gaia's 2016.0 where the record is Gaia's (36 Ophiuchi B).
   */
  readonly recordFollows:
    | 'barycentre'
    | { readonly part: string; readonly secondaryLight?: number; readonly epochYear?: number };
  readonly root: SystemPart;
  readonly sources: string;
}

// The papers, by system: see each one's `sources`.

const SPICA: MultipleStar = {
  id: 'spica',
  name: 'Spica',
  record: [-69.9910202, -30.9295845, -2.74473977, -3.44249988, 9.24811077, -16.4300232, -3.44028401, -0.235, 14, 2],
  paperDistancePc: 77,
  recordFollows: 'barycentre',
  root: {
    // Tkachenko et al. 2016 Table 7; ω the primary's, so Ab's is 180° on; apsidal motion and its
    // zero from Harrington et al. 2016. Clockwise on the sky (Bailey et al. 2019): i = 180 - 63.1.
    // Its node, 130.4°, is one of two: neither polarimetry nor intensity interferometry tells
    // which is ascending.
    orbit: {
      periodDays: 4.0145,
      periastronJd: 2_454_189.4,
      eccentricity: 0.133,
      semiMajorAxis: { au: (28.2 * SOLAR_RADIUS_KM) / AU_KM },
      inclinationDeg: 180 - 63.1,
      nodeDeg: 130.4,
      argPeriastronDeg: 255.6 + 180,
      apsidalDegPerDay: 8.36e-3,
    },
    primary: { star: { key: 'Aa', name: 'Spica Aa', massSun: 11.43, radiusSun: 7.47, temperatureK: 25_300 } },
    secondary: { star: { key: 'Ab', name: 'Spica Ab', massSun: 7.21, radiusSun: 3.74, temperatureK: 20_900 } },
  },
  // Temperatures, Tkachenko et al. 2016 Table 7.
  sources:
    'Tkachenko et al. 2016, MNRAS 458, 1964; Harrington et al. 2016, A&A 590, A54; Bailey et al. 2019, Nat. Astron. 3, 636',
};

const CAPELLA: MultipleStar = {
  id: 'capella',
  name: 'Capella',
  record: [1.71265304, 11.9703293, 5.09907866, 2.79566669, 37.6016541, -13.287323, -0.510225117, 0.795, 5, 67],
  paperDistancePc: 1000 / 75.994,
  recordFollows: 'barycentre',
  root: {
    // Torres et al. 2015, astrometry and velocities together: the node is the ascending one.
    // ω is Aa's, the heavier and cooler; Ab's is 180° on.
    orbit: {
      periodDays: 104.02128,
      periastronJd: 2_448_147.6,
      eccentricity: 0.00089,
      semiMajorAxis: { mas: 56.442 },
      inclinationDeg: 137.156,
      nodeDeg: 40.522,
      argPeriastronDeg: 342.6 + 180,
    },
    primary: { star: { key: 'Aa', name: 'Capella Aa', massSun: 2.5687, radiusSun: 11.98, temperatureK: 4970 } },
    secondary: { star: { key: 'Ab', name: 'Capella Ab', massSun: 2.4828, radiusSun: 8.83, temperatureK: 5730 } },
  },
  sources: 'Torres, Claret, Pavlovski & Dotter 2015, ApJ 807, 26',
};

const CASTOR_B_PERIOD = 2.92835083;

/**
 * Castor Ab and Bb, twin red dwarfs of M2 or M3 (Torres et al. 2022), neither measured: the radius
 * Mann et al. 2015's relations give their 0.386 solar masses, and Pecaut & Mamajek's temperature
 * between M2.5 V and M3 V.
 */
const M_DWARF_RADIUS = 0.375;
const M_DWARF_K = 3450;

const CASTOR: MultipleStar = {
  id: 'castor',
  name: 'Castor',
  record: [-5.31183052, 14.4062052, 2.73374701, 9.79302216, 11.7554407, -12.1135302, 0.614967585, 0.034, 23, 67],
  paperDistancePc: 1000 / 66.356,
  recordFollows: { part: 'p' },
  root: {
    // Torres et al. 2022: all three orbits with the velocities, every node the ascending one.
    // A--B: ω is B's.
    orbit: {
      periodDays: 459.1 * DAYS_PER_YEAR,
      periastronJd: julianEpochJd(1959.59),
      eccentricity: 0.3382,
      semiMajorAxis: { mas: 6722 },
      inclinationDeg: 115.107,
      nodeDeg: 41.304,
      argPeriastronDeg: 251.84,
    },
    primary: {
      // Aa--Ab: ω is Aa's, so Ab's is 180° on.
      orbit: {
        periodDays: 9.2127496,
        periastronJd: 2_455_817.7868,
        eccentricity: 0.48769,
        semiMajorAxis: { mas: 8.002 },
        inclinationDeg: 35,
        nodeDeg: 95.1,
        argPeriastronDeg: 264.968 + 180,
      },
      primary: { star: { key: 'Aa', name: 'Castor Aa', massSun: 2.371, radiusSun: 2.089, temperatureK: 9750 } },
      secondary: { star: { key: 'Ab', name: 'Castor Ab', massSun: 0.3859, radiusSun: M_DWARF_RADIUS, temperatureK: M_DWARF_K } },
    },
    secondary: {
      // Ba--Bb: circular; its epoch is Ba's greatest velocity of recession, where Bb is half an
      // orbit past its node (u = 180°), so the node is crossed half a period before.
      orbit: {
        periodDays: CASTOR_B_PERIOD,
        periastronJd: 2_456_705.4942 - CASTOR_B_PERIOD / 2,
        eccentricity: 0,
        semiMajorAxis: { mas: 3.4442 },
        inclinationDeg: 110.5,
        nodeDeg: 106.47,
        argPeriastronDeg: 0,
      },
      primary: { star: { key: 'Ba', name: 'Castor Ba', massSun: 1.789, radiusSun: 1.648, temperatureK: 8250 } },
      secondary: { star: { key: 'Bb', name: 'Castor Bb', massSun: 0.3865, radiusSun: M_DWARF_RADIUS, temperatureK: M_DWARF_K } },
    },
  },
  // Aa's and Ba's temperatures are the ones Torres et al. matched their spectra with, not measured.
  sources: 'Torres et al. 2022, ApJ 941, 8; Mann et al. 2015, ApJ 804, 64',
};

/** Algol's primary minimum, HJD, and its period, days: Kreiner's up-to-date elements. */
const ALGOL_PRIMARY_MINIMUM = 2_452_500.172;
const ALGOL_ECLIPSE_PERIOD = 2.867338;

const ALGOL: MultipleStar = {
  id: 'algol',
  name: 'Algol',
  record: [14.1893892, 21.1698914, 10.519352, 1.77127743, 3.02267408, 1.22532809, -0.112262219, -0.003, 60, 67],
  paperDistancePc: 1000 / 34.7,
  recordFollows: 'barycentre',
  root: {
    // Baron et al. 2012, the outer orbit: ω is Ab's (their C). Its node as Zavala et al. 2010
    // chose it; astrometry alone, so which node is ascending is theirs, not a measurement.
    orbit: {
      periodDays: 680.168,
      periastronJd: 2_446_927.22,
      eccentricity: 0.227,
      semiMajorAxis: { mas: 93.43 },
      inclinationDeg: 83.66,
      nodeDeg: 132.66,
      argPeriastronDeg: 310.02,
    },
    primary: {
      // The eclipsing pair, circular: Aa2 in front of Aa1 at primary minimum, a quarter of an
      // orbit before its node (u = -90°, nearest us). Phased from a modern eclipse ephemeris.
      orbit: {
        periodDays: ALGOL_ECLIPSE_PERIOD,
        periastronJd: ALGOL_PRIMARY_MINIMUM + ALGOL_ECLIPSE_PERIOD / 4,
        eccentricity: 0,
        semiMajorAxis: { mas: 2.15 },
        inclinationDeg: 98.7,
        nodeDeg: 43.43,
        argPeriastronDeg: 0,
      },
      primary: { star: { key: 'Aa1', name: 'Algol Aa1', massSun: 3.17, radiusSun: 2.73, temperatureK: 12_550 } },
      secondary: { star: { key: 'Aa2', name: 'Algol Aa2', massSun: 0.7, radiusSun: 3.48, temperatureK: 4900 } },
    },
    secondary: { star: { key: 'Ab', name: 'Algol Ab', massSun: 1.76, radiusSun: 1.73, temperatureK: 7550 } },
  },
  // Temperatures, Kolbas et al. 2015, MNRAS 451, 4150; the eclipses, Kreiner's up-to-date elements
  // (TIDAK, 2021), fitted to 27 primary minima of 2012-2020.
  sources: 'Baron et al. 2012, ApJ 752, 20; Kolbas et al. 2015, MNRAS 451, 4150; Kreiner 2004, AcA 54, 207',
};

const ALNITAK: MultipleStar = {
  id: 'alnitak',
  name: 'Alnitak',
  record: [18.9172802, 203.214111, -96.4460144, -4.25613356, 1.70503807, 2.75774312, -5.02798128, -0.199, 31, 2],
  paperDistancePc: 387,
  // Ab carries 0.117 of the pair's light (2.2 magnitudes fainter, Hummel et al.).
  recordFollows: { part: '', secondaryLight: 0.117 },
  root: {
    // Hummel et al. 2013, interferometry with both stars' velocities: the node is the ascending
    // one; ω is Ab's. Masses and radii at their adopted 387 pc.
    orbit: {
      periodDays: 2687.3,
      periastronJd: 2_452_734.2,
      eccentricity: 0.338,
      semiMajorAxis: { mas: 35.9 },
      inclinationDeg: 139.3,
      nodeDeg: 83.8,
      argPeriastronDeg: 24.2,
    },
    primary: { star: { key: 'Aa', name: 'Alnitak Aa', massSun: 33, radiusSun: 20, temperatureK: 29_500 } },
    secondary: { star: { key: 'Ab', name: 'Alnitak Ab', massSun: 14, radiusSun: 7.3, temperatureK: 29_000 } },
  },
  // Aa's temperature measured (Bouret et al. 2008, as Hummel et al. quote it); Ab's, of a B0.5 IV, is
  // the one Blazère et al. 2015 took, not measured.
  sources: 'Hummel et al. 2013, A&A 554, A52',
};

const PROCYON: MultipleStar = {
  id: 'procyon',
  name: 'Procyon',
  record: [-1.46929848, 3.04141808, -0.969805121, 11.5612345, -3.77747989, -17.4044743, 2.67086935, 0.432, 7, 67],
  paperDistancePc: 1000 / 285,
  recordFollows: { part: 'p' },
  root: {
    // Bond et al. 2015, from Hubble's images and the ground's, without velocities: ω is B's, and
    // which node is ascending is the convention's.
    orbit: {
      periodDays: 40.84 * DAYS_PER_YEAR,
      periastronJd: julianEpochJd(1968.076),
      eccentricity: 0.39785,
      semiMajorAxis: { mas: 4307.5 },
      inclinationDeg: 31.408,
      nodeDeg: 100.683,
      argPeriastronDeg: 89.23,
    },
    primary: { star: { key: 'A', name: 'Procyon A', massSun: 1.478, radiusSun: 2.055, temperatureK: 6530 } },
    secondary: { star: { key: 'B', name: 'Procyon B', massSun: 0.592, radiusSun: 0.01232, temperatureK: 7740 } },
  },
  // A's radius from its 5.448 mas (Kervella et al. 2004, A&A 413, 251) at Bond et al.'s parallax; its
  // temperature theirs. B's radius and temperature, Bond et al.
  sources: 'Bond et al. 2015, ApJ 813, 106; Kervella et al. 2004, A&A 413, 251',
};

const POLARIS: MultipleStar = {
  id: 'polaris',
  name: 'Polaris',
  record: [1.34329164, 53.712574, 121.255142, -11.225769, 17.831892, -25.056324, -3.64314318, 0.636, 46, 67],
  paperDistancePc: 136.9,
  recordFollows: { part: 'p' },
  root: {
    // Evans et al. 2024, its replicated solution, with velocities: the node is the ascending one;
    // ω is Aa's, so Ab's is 180° on.
    orbit: {
      periodDays: 29.416 * DAYS_PER_YEAR,
      periastronJd: julianEpochJd(2016.831),
      eccentricity: 0.6354,
      semiMajorAxis: { mas: 129.55 },
      inclinationDeg: 127.57,
      nodeDeg: 201.28,
      argPeriastronDeg: 304.54 + 180,
    },
    primary: { star: { key: 'Aa', name: 'Polaris Aa', massSun: 5.13, radiusSun: 46.27, temperatureK: 6000 } },
    secondary: { star: { key: 'Ab', name: 'Polaris Ab', massSun: 1.316, radiusSun: 1.359, temperatureK: 6350 } },
  },
  // Aa's temperature near its pulsation's maximum (Usenko et al. 2005, as Barron et al. 2022 take
  // it); Ab, unmeasured, an F6 V's radius and temperature (Pecaut & Mamajek 2013), 7.2 magnitudes
  // fainter than Aa.
  sources: 'Evans et al. 2024, ApJ 971, 190',
};

/**
 * 36 Ophiuchi A and B, two orange dwarfs 19.4 light years away on a long, very eccentric orbit
 * -- Giedi Prime's star in *Dune* is "Ophiuchi B (36)" (dune.ts). The catalogue's point is B's
 * light where Gaia measured it in 2016.0: its parallax, 168.13 mas, is B's in Gaia DR3, not A's
 * 168.00, though its name and magnitude are the pair's. C, 4,400 AU off, is its own star.
 */
const OPHIUCHI_36: MultipleStar = {
  id: '36-oph',
  name: '36 Ophiuchi',
  record: [-1.0295854, -5.8463902, -0.3682747, -10.297977, 4.0015903, -33.12048, 5.4582295, 0.855, 746, 113],
  paperDistancePc: 1000 / 168.13,
  recordFollows: { part: 's', epochYear: 2016 },
  root: {
    // The Sixth Orbit Catalog's (USNO), Irwin, Yang & Walker 1996, the shortest of their three
    // solutions, which the catalogue's note calls marginally preferable; graded preliminary. B
    // about A; Giovinazzi et al.'s 501 years and e 0.90 (Jankowski et al. 2026) give no node.
    orbit: {
      periodDays: 470.9 * DAYS_PER_YEAR,
      periastronJd: julianEpochJd(1677.86),
      eccentricity: 0.916,
      semiMajorAxis: { mas: 13_000 },
      inclinationDeg: 99.794,
      nodeDeg: 94.155,
      argPeriastronDeg: 89.8,
    },
    primary: { star: { key: 'A', name: '36 Ophiuchi A', massSun: 0.803, radiusSun: 0.728, temperatureK: 5103 } },
    secondary: { star: { key: 'B', name: '36 Ophiuchi B', massSun: 0.867, radiusSun: 0.718, temperatureK: 5171 } },
  },
  // Masses Giovinazzi et al.'s and radii Hardegree-Ullman et al. 2023's, both as Jankowski et al.
  // 2026 table 1 gives them; temperatures Luck 2017 (A) and 2018 (B).
  sources:
    'Irwin, Yang & Walker 1996, PASP 108, 580 (USNO Sixth Orbit Catalog); Jankowski et al. 2026, ApJ 1012, 272; Luck 2017, AJ 153, 21; Luck 2018, AJ 155, 111',
};

export const MULTIPLE_STARS: readonly MultipleStar[] = [SPICA, CAPELLA, CASTOR, ALGOL, ALNITAK, PROCYON, POLARIS, OPHIUCHI_36];

// --- Where each star is ------------------------------------------------------------------


function recordArray(system: MultipleStar): Float32Array {
  return new Float32Array(system.record);
}

/** The catalogue's distance to the system, pc. */
export function catalogueDistancePc(system: MultipleStar): number {
  const [x, y, z] = system.record as [number, number, number];
  return Math.hypot(x, y, z);
}

/** A star's radius, km, at the catalogue's distance. */
export function memberRadiusKm(system: MultipleStar, star: MemberStar): number {
  return star.radiusSun * SOLAR_RADIUS_KM * (catalogueDistancePc(system) / system.paperDistancePc);
}

function massOf(part: SystemPart): number {
  return 'star' in part ? part.star.massSun : massOf(part.primary) + massOf(part.secondary);
}

function skyOrbitOf(system: MultipleStar, orbit: MemberOrbit, jd: number): SkyOrbit {
  const size = orbit.semiMajorAxis;
  const omega =
    orbit.argPeriastronDeg + (orbit.apsidalDegPerDay === undefined ? 0 : orbit.apsidalDegPerDay * (jd - orbit.periastronJd));
  return {
    semiMajorAxisKm: 'au' in size ? size.au * AU_KM : (size.mas / 1000) * catalogueDistancePc(system) * AU_KM,
    eccentricity: orbit.eccentricity,
    inclinationDeg: orbit.inclinationDeg,
    nodeDeg: orbit.nodeDeg,
    argPeriastronDeg: omega,
    periastronJd: orbit.periastronJd,
    periodDays: orbit.periodDays,
  };
}

const axesCache = new Map<string, ReturnType<typeof skyAxes>>();

function axesOf(system: MultipleStar): ReturnType<typeof skyAxes> {
  let axes = axesCache.get(system.id);
  if (axes === undefined) {
    const [x, y, z] = system.record as [number, number, number];
    const n = Math.hypot(x, y, z);
    axes = skyAxes({ x: x / n, y: y / n, z: z / n });
    axesCache.set(system.id, axes);
  }
  return axes;
}

type Offset = { position: Vec3; velocity: Vec3 };

function onAxes(axes: ReturnType<typeof skyAxes>, v: { east: number; north: number; away: number }): Vec3 {
  return {
    x: v.east * axes.east.x + v.north * axes.north.x + v.away * axes.away.x,
    y: v.east * axes.east.y + v.north * axes.north.y + v.away * axes.away.y,
    z: v.east * axes.east.z + v.north * axes.north.z + v.away * axes.away.z,
  };
}

function plus(a: Offset, b: Offset, k: number): Offset {
  return {
    position: { x: a.position.x + k * b.position.x, y: a.position.y + k * b.position.y, z: a.position.z + k * b.position.z },
    velocity: { x: a.velocity.x + k * b.velocity.x, y: a.velocity.y + k * b.velocity.y, z: a.velocity.z + k * b.velocity.z },
  };
}

const ZERO: Offset = { position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 } };

/**
 * Each part's place about the system's barycentre at `jd`, km and km/s, scene frame, keyed by
 * its path from the root -- '' the whole, 'p' and 's' its primary and secondary, 'pp' the
 * primary's primary -- and each star's by its key too.
 */
function offsets(system: MultipleStar, jd: number): Map<string, Offset> {
  const axes = axesOf(system);
  const out = new Map<string, Offset>();
  const walk = (part: SystemPart, path: string, at: Offset): void => {
    out.set(path, at);
    if ('star' in part) {
      out.set(part.star.key, at);
      return;
    }
    const sky = skyOrbitState(skyOrbitOf(system, part.orbit, jd), jd);
    const relative: Offset = { position: onAxes(axes, sky.position), velocity: onAxes(axes, sky.velocity) };
    const share = massOf(part.secondary) / massOf(part);
    walk(part.primary, `${path}p`, plus(at, relative, -share));
    walk(part.secondary, `${path}s`, plus(at, relative, 1 - share));
  };
  walk(system.root, '', ZERO);
  return out;
}

const barycentres = new Map<string, (jd: number) => StateVector>();

/** The system's barycentre about the Sun, scene frame, km and km/s: a straight line. */
export function systemBarycentreState(system: MultipleStar, jd: number): StateVector {
  let line = barycentres.get(system.id);
  if (line === undefined) {
    const record = recordArray(system);
    const follows = system.recordFollows;
    if (follows === 'barycentre') {
      line = (t) => starState(record, 0, t);
    } else {
      // The record is that part at 1991.25, moving as it moved then: less its orbit, the
      // barycentre. Only its motion across the sky is taken off -- the catalogue's radial
      // velocity is the system's.
      const epoch = follows.epochYear === undefined ? HIPPARCOS_EPOCH_JD : julianEpochJd(follows.epochYear);
      const atEpoch = starState(record, 0, epoch);
      const at = offsets(system, epoch);
      // Its light's centre: the part itself, or within a pair, toward the fainter by its share.
      const light = follows.secondaryLight;
      const part =
        light === undefined
          ? at.get(follows.part)!
          : plus(at.get(`${follows.part}p`)!, plus(at.get(`${follows.part}s`)!, at.get(`${follows.part}p`)!, -1), light);
      const away = axesOf(system).away;
      const along = part.velocity.x * away.x + part.velocity.y * away.y + part.velocity.z * away.z;
      const position = {
        x: atEpoch.position.x - part.position.x,
        y: atEpoch.position.y - part.position.y,
        z: atEpoch.position.z - part.position.z,
      };
      const velocity = {
        x: atEpoch.velocity.x - (part.velocity.x - along * away.x),
        y: atEpoch.velocity.y - (part.velocity.y - along * away.y),
        z: atEpoch.velocity.z - (part.velocity.z - along * away.z),
      };
      line = (t) => {
        const seconds = (t - epoch) * 86_400;
        return {
          position: { x: position.x + velocity.x * seconds, y: position.y + velocity.y * seconds, z: position.z + velocity.z * seconds },
          velocity,
        };
      };
    }
    barycentres.set(system.id, line);
  }
  return line(jd);
}

/** A star of the system about the Sun at `jd`, scene frame, km and km/s. */
export function memberState(system: MultipleStar, key: string, jd: number): StateVector {
  const bary = systemBarycentreState(system, jd);
  const at = offsets(system, jd).get(key)!;
  return plus(bary, at, 1);
}

/** The system's stars, in the tree's order: its first the one its catalogue record is. */
export function membersOf(system: MultipleStar): MemberStar[] {
  const stars: MemberStar[] = [];
  const walk = (part: SystemPart): void => {
    if ('star' in part) stars.push(part.star);
    else {
      walk(part.primary);
      walk(part.secondary);
    }
  };
  walk(system.root);
  return stars;
}

/** How near a record must be to a system's, pc: float32 of a hundred parsecs, and no closer star. */
const MATCH_PC = 1e-4;

/** The system a catalogue record is, by its J2000 position in parsecs, or null. */
export function matchMultipleStar(positionPcAtJ2000: Vec3): MultipleStar | null {
  for (const system of MULTIPLE_STARS) {
    const [x, y, z] = system.record as [number, number, number];
    if (
      Math.abs(positionPcAtJ2000.x - x) < MATCH_PC &&
      Math.abs(positionPcAtJ2000.y - y) < MATCH_PC &&
      Math.abs(positionPcAtJ2000.z - z) < MATCH_PC
    ) {
      return system;
    }
  }
  return null;
}

/** The Sun's absolute V magnitude. */
const SUN_ABSOLUTE_V = 4.81;

/**
 * A star's absolute V magnitude and B-V, for its point on the sky: its light from its size and its
 * temperature's surface brightness (blackbody.ts), as its disc is lit -- the catalogue's record has
 * only the system's light, all its stars together.
 */
export function memberPhotometry(system: MultipleStar, star: MemberStar): { absoluteV: number; bv: number } {
  const radiusSun = memberRadiusKm(system, star) / SOLAR_RADIUS_KM;
  const light = radiusSun * radiusSun * surfaceLuminanceRelativeToSun(star.temperatureK);
  return { absoluteV: SUN_ABSOLUTE_V - 2.5 * Math.log10(light), bv: temperatureToColorIndex(star.temperatureK) };
}

/**
 * The star names with each system's stars as other names of its catalogue star: "Procyon B",
 * "Castor Ba" find Procyon and Castor, whose other stars are bodies only once the system is.
 */
export function withMemberNames(index: StarNameIndex): StarNameIndex {
  const byName = new Map(MULTIPLE_STARS.map((system) => [system.name, system] as const));
  return {
    ...index,
    designation: index.designation.map((text, k) => {
      const system = byName.get(index.names.display[k]!);
      return system === undefined
        ? text
        : normalizeName([text, ...membersOf(system).map((star) => star.name)].join(' '));
    }),
  };
}

/**
 * The unit direction from the Sun to a companion star's body (companionBodyId), its system's:
 * so worlds about it are laid out against it (planetarySystems.ts towardStar). Null for any other id.
 */
export function companionDirection(id: string): Vec3 | null {
  for (const system of MULTIPLE_STARS) {
    if (!membersOf(system).some((star) => companionBodyId(system, star) === id)) continue;
    const [x, y, z] = system.record as [number, number, number];
    const length = Math.hypot(x, y, z);
    return { x: x / length, y: y / length, z: z / length };
  }
  return null;
}

/** A companion's body id by its system's id and its key ("36-oph", "B"); null where there is none such. */
export function companionBodyIdOf(systemId: string, key: string): string | null {
  const system = MULTIPLE_STARS.find((candidate) => candidate.id === systemId);
  const [first, ...others] = system === undefined ? [] : membersOf(system);
  if (system === undefined || first === undefined || first.key === key) return null;
  const star = others.find((other) => other.key === key);
  return star === undefined ? null : companionBodyId(system, star);
}

/** The body id of a star of a system other than its catalogue star's. */
export function companionBodyId(system: MultipleStar, star: MemberStar): string {
  return `multiple-${system.id}-${star.key.toLowerCase()}`;
}

