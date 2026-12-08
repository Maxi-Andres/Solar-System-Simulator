import type { CanonSource, FictionRecord, FictionShipRecord, FictionStarRecord, FictionValue, FictionWork } from './fiction.ts';

/**
 * Interstellar's wormhole (Phase F), "out near Saturn", as the film puts it -- its size and its look
 * from the production's own physics: Kip Thorne, the film's scientific adviser and executive
 * producer, published the wormhole's geometry with the visual-effects team who drew it (James, von
 * Tunzelmann, Franklin & Thorne 2015, read here). Where it is about Saturn the film does not say:
 * invented and said so.
 *
 * And the Endurance with its two kinds of craft, the Ranger and the Lander, just short of it: the
 * moment before the film takes them through. They ride docked to it in the film; drawn here apart,
 * a few hundred metres off along the same orbit, so each can be found and seen.
 *
 * Types only from fiction.ts, which gathers these records: no import cycle.
 */

export const INTERSTELLAR: FictionWork = {
  title: 'Interstellar',
  creator: 'Christopher Nolan',
  year: 2014,
  medium: 'film',
};

const AJP_2015: CanonSource = {
  short: 'James et al. 2015, Am. J. Phys.',
  full: 'O. James, E. von Tunzelmann, P. Franklin & K. S. Thorne, “Visualizing Interstellar’s Wormhole”, Am. J. Phys. 83, 486 (2015): Nolan’s choices for the film',
};
const FILM: CanonSource = {
  short: 'Interstellar, 2014',
  full: 'Interstellar (Christopher Nolan, 2014), dialogue, as quoted on IMDb',
  unverified: true,
};

/** The production's miniatures, as fxguide reported them (New Deal Studios, under Ian Hunter). */
const FXGUIDE: CanonSource = {
  short: 'fxguide, 2014',
  full: 'fxguide, “Interstellar” (2014): the production’s miniatures, built by New Deal Studios',
  unverified: true,
};
/** The largest Ranger built, 14 m (46 ft), as Mat Irvine gives it. */
const RANGER_SIZE: CanonSource = {
  short: 'Mat Irvine, via Scale Model News, 2015',
  full: 'Mat Irvine on the film’s Ranger models, as Scale Model News (19 September 2015) quotes him',
  unverified: true,
};

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

/** The wormhole's circle about Saturn, km. */
const WORMHOLE_ORBIT_KM = 800_000;

/** A phase on the wormhole's circle `km` along it from the wormhole, degrees: behind it, negative. */
const along = (km: number): number => (km / WORMHOLE_ORBIT_KM) * (180 / Math.PI);

/** The wormhole's diameter, metres: twice its throat's 1 km radius. */
export const WORMHOLE_DIAMETER_M = 2_000;

const WORMHOLE: FictionShipRecord = {
  id: 'interstellar-wormhole',
  name: 'The wormhole',
  aliases: ['Interstellar wormhole', 'Saturn wormhole', 'wormhole near Saturn'],
  work: INTERSTELLAR,
  kind: 'ship',
  anchorLine: 'Near Saturn, as in the film',
  position: 'canon',
  look: { kind: 'wormhole' },
  lengthM: {
    value: WORMHOLE_DIAMETER_M,
    source: AJP_2015,
    basis: 'throat radius 1 km',
  },
  station: {
    about: 'saturn',
    real: true,
    mode: 'orbit',
    radiusKm: invented(
      WORMHOLE_ORBIT_KM,
      'The film says only “near Saturn”: between Rhea’s and Titan’s orbits, clear of the rings and the big moons.',
    ),
    phaseDeg: invented(0, 'Canon silent.'),
  },
  facts: [
    {
      label: 'Length of its throat',
      value: { value: '10 m', source: AJP_2015 },
    },
    { label: 'Lensing width', value: { value: '50 m', source: AJP_2015 } },
    {
      label: 'Gravity',
      value: { value: 'about Earth’s or less', source: AJP_2015 },
    },
    {
      label: 'Appeared',
      value: { value: '48 years before the film', source: FILM },
    },
    { label: 'Leads to', value: { value: 'Gargantua’s galaxy', source: FILM } },
  ],
  realityCheck:
    'Wormholes are solutions of general relativity, but one held open needs matter of negative energy, which no known physics provides in quantity; none has been seen.',
};

/** The Endurance's diameter, metres: the 14 ft miniature at 1:15. */
export const ENDURANCE_DIAMETER_M = 64;

/** Where the Endurance waits on the wormhole's circle: this far behind it, km. */
const ENDURANCE_BEHIND_KM = 10;

/** Where on the wormhole's circle, `km` behind the wormhole: invented, the same why for all three. */
function behind(km: number, why: string): FictionValue {
  return invented(along(-km), why);
}

const ENDURANCE: FictionShipRecord = {
  id: 'endurance',
  name: 'Endurance',
  aliases: ['the Endurance', 'Endurance (Interstellar)'],
  work: INTERSTELLAR,
  kind: 'ship',
  anchorLine: 'Near Saturn, just short of the wormhole, as in the film',
  position: 'canon',
  look: { kind: 'ship', design: 'endurance' },
  lengthM: { value: ENDURANCE_DIAMETER_M, source: FXGUIDE, basis: 'a 14 ft miniature at 1:15' },
  station: {
    about: 'saturn',
    real: true,
    mode: 'orbit',
    radiusKm: invented(WORMHOLE_ORBIT_KM, 'On the wormhole’s own circle about Saturn.'),
    phaseDeg: behind(
      ENDURANCE_BEHIND_KM,
      'The film takes it to the wormhole after two years’ flight: drawn 10 km short of it on the same circle, its bow toward it — the 2 km mouth eleven degrees across ahead.',
    ),
  },
  facts: [
    { label: 'Modules', value: { value: 'twelve, in a ring', source: FILM } },
    { label: 'Crew', value: { value: 'Cooper, Brand, Romilly, Doyle; TARS and CASE', source: FILM } },
    { label: 'To Saturn', value: { value: 'two years', source: FILM } },
    { label: 'Carries', value: { value: 'two Rangers and a Lander', source: FILM } },
  ],
  realityCheck:
    'A ring 64 m across spun for gravity is real engineering, studied since the 1950s; nothing that size has flown. Saturn is reached in about seven years by the routes real probes take, Cassini’s among them.',
};

const RANGER: FictionShipRecord = {
  id: 'interstellar-ranger',
  name: 'Ranger',
  aliases: ['Ranger 1', 'Ranger 2', 'Interstellar Ranger'],
  work: INTERSTELLAR,
  kind: 'ship',
  anchorLine: 'Near Saturn, beside the Endurance, as in the film',
  position: 'canon',
  look: { kind: 'ship', design: 'ranger' },
  lengthM: { value: 14, source: RANGER_SIZE, basis: '46 ft, the largest Ranger built' },
  station: {
    about: 'saturn',
    real: true,
    mode: 'orbit',
    radiusKm: invented(WORMHOLE_ORBIT_KM, 'On the wormhole’s own circle about Saturn, with the Endurance.'),
    phaseDeg: behind(
      ENDURANCE_BEHIND_KM - 0.3,
      'In the film it rides docked to the Endurance: drawn apart, 300 m ahead of it, so it can be found and seen.',
    ),
  },
  facts: [
    { label: 'Role', value: { value: 'the Endurance’s shuttle, to a planet and back', source: FILM } },
    { label: 'Carried', value: { value: 'two', source: FILM } },
  ],
  realityCheck:
    'A craft that flies down to a planet and back up to orbit on its own, with no rocket stages, has not been built; every crewed ship so far has needed a launcher to leave Earth.',
};

const LANDER: FictionShipRecord = {
  id: 'interstellar-lander',
  name: 'Lander',
  aliases: ['Interstellar Lander', 'Endurance lander'],
  work: INTERSTELLAR,
  kind: 'ship',
  anchorLine: 'Near Saturn, beside the Endurance, as in the film',
  position: 'canon',
  look: { kind: 'ship', design: 'lander' },
  lengthM: invented(
    20,
    'Canon silent: no length is published for it that we found. Drawn 20 m, larger than the 14 m Ranger, as the film shows it.',
  ),
  station: {
    about: 'saturn',
    real: true,
    mode: 'orbit',
    radiusKm: invented(WORMHOLE_ORBIT_KM, 'On the wormhole’s own circle about Saturn, with the Endurance.'),
    phaseDeg: behind(
      ENDURANCE_BEHIND_KM + 0.3,
      'In the film it rides docked to the Endurance: drawn apart, 300 m behind it, so it can be found and seen.',
    ),
  },
  facts: [{ label: 'Role', value: { value: 'the heavy craft, to set the crew and cargo down', source: FILM } }],
  realityCheck: 'Nothing like it has been built; the heaviest landers flown, Apollo’s, set two people down on the Moon.',
};

export const INTERSTELLAR_SHIPS: readonly FictionShipRecord[] = [WORMHOLE, ENDURANCE, RANGER, LANDER];

// --- Gargantua and its worlds ------------------------------------------------------------------

/**
 * Thorne's book on the film's science, the chapter on Gargantua, read as space.com's excerpt
 * prints it: unverified until read in print.
 */
const THORNE_BOOK: CanonSource = {
  short: 'Thorne, The Science of Interstellar, 2014',
  full: 'Kip S. Thorne, The Science of Interstellar (W. W. Norton, 2014), ch. 6, as space.com’s excerpt prints it',
  unverified: true,
};
/** The paper on how the film's black hole was drawn, read as its summaries give it. */
const CQG_2015: CanonSource = {
  short: 'James et al. 2015, Class. Quantum Grav.',
  full:
    'O. James, E. von Tunzelmann, P. Franklin & K. S. Thorne, “Gravitational lensing by spinning black holes in ' +
    'astrophysics, and in the movie Interstellar”, Class. Quantum Grav. 32, 065001 (2015), as its summaries give it',
  unverified: true,
};

/**
 * The catalogue's record of the galaxy Gargantua is put at the centre of (Laniakea galaxies.bin,
 * copied): the film names no galaxy, only that the wormhole leads to another. Thorne likens
 * Gargantua's 100 million Suns to the black hole at the centre of Andromeda, so a real spiral of
 * Andromeda's type and size, its distance measured, picked by a seed -- as Star Wars' galaxy is.
 */
export const INTERSTELLAR_GALAXY = {
  pgc: 54637,
  name: 'ESO 328-41',
  /** Scene frame (heliocentric, ecliptic J2000), parsecs, at its comoving distance; the record's float32 values. */
  positionPc: { x: -32_407_264, y: -50_759_580, z: -21_353_186 },
  /** Of the major axis, degrees east of north (HyperLEDA). */
  positionAngleDeg: 1.16,
  /** 0 face-on (HyperLEDA): edge-on. */
  inclinationDeg: 90,
  /** De Vaucouleurs type: Sb, Andromeda's. */
  tType: 3.1,
  /** D25, light years: from its half-light radius, as Star Wars' galaxy's. */
  diameterLy: 166_666,
  /** Its own Cosmicflows-4 distance: Tully-Fisher. */
  distanceMethod: 'Tully-Fisher (Cosmicflows-4)',
  redshift: 0.01608,
} as const;

/** The pick's rule, for the test and the About: an Sab to Sbc spiral of Andromeda's D25, 152,000 light years. */
export const INTERSTELLAR_GALAXY_RULE = {
  seedId: 'interstellar-galaxy',
  tMin: 2,
  tMax: 4,
  diameterLy: 152_000,
  tolerance: 0.1,
  halfLightPerR25: 0.493,
  candidates: 206,
} as const;

/** Gargantua's mass, Suns (Thorne), and its horizon as drawn: a non-spinning hole's, km. */
const GARGANTUA_MASS_SUN = 1e8;
export const GARGANTUA_RS_KM = (2 * 1.32712440018e11 * GARGANTUA_MASS_SUN) / 299_792.458 ** 2;
const AU = 149_597_870.7;

/**
 * Its disc, horizons: from a little outside the innermost stable orbit of a hole that does not spin
 * (3), leaving Miller's world in the clear just inside it, out to as wide as the film shows it.
 */
const DISC_INNER_RS = 3.6;
const DISC_OUTER_RS = 12;

const GARGANTUA: FictionStarRecord = {
  id: 'gargantua',
  name: 'Gargantua',
  aliases: ['Gargantua black hole', 'Interstellar black hole'],
  work: INTERSTELLAR,
  kind: 'star',
  anchorLine: 'A black hole in another galaxy, at the centre of the real ESO 328-41: invented',
  position: 'invented',
  galaxyCentre: {
    name: INTERSTELLAR_GALAXY.name,
    pgc: INTERSTELLAR_GALAXY.pgc,
    positionPc: INTERSTELLAR_GALAXY.positionPc,
    why:
      'The film names no galaxy. Thorne likens Gargantua to the black hole at the centre of Andromeda, so at the centre of a ' +
      'real spiral of Andromeda’s type and size, 152,000 light years across give or take a tenth, its distance measured ' +
      '(Tully–Fisher), picked from the catalogue by a seed: 208 million light years away.',
  },
  temperatureK: { value: 4_500, source: CQG_2015, basis: 'its disc’s' },
  radiusSun: invented(
    Math.round(GARGANTUA_RS_KM / 695_700),
    'Drawn as a black hole that does not spin: its Schwarzschild radius, 295 million km for 100 million Suns. Thorne’s ' +
      'Gargantua spins almost as fast as a hole can, which halves its horizon, to his billion kilometres round.',
  ),
  massSun: { value: GARGANTUA_MASS_SUN, source: THORNE_BOOK },
  blackHole: {
    discInnerRs: invented(
      DISC_INNER_RS,
      'Canon silent: a little outside the innermost stable orbit of a hole that does not spin, three horizons out, so Miller’s world, just inside its edge, sees it edge-on across its sky as the film shows it, not as a floor under it.',
    ),
    discOuterRs: invented(DISC_OUTER_RS, 'Canon silent: about as wide as the film’s images show it against its shadow.'),
    planeOf: 'miller',
  },
  facts: [
    { label: 'Horizon', value: { value: 'about a billion km round', source: THORNE_BOOK } },
    { label: 'Spin', value: { value: 'within one part in 100 trillion of the most a hole can have', source: THORNE_BOOK } },
    { label: 'Spin in the film’s images', value: { value: '0.6 of the most', source: CQG_2015 } },
    { label: 'Disc', value: { value: 'thin, “anemic”, about the Sun’s surface temperature', source: CQG_2015 } },
    {
      label: 'Doppler shift',
      value: { value: 'left out, Nolan’s choice: the disc’s near side would be far brighter and bluer', source: CQG_2015 },
    },
    {
      label: 'Drawn',
      value: invented(
        'not spinning, its light bent as general relativity bends it, without Doppler shift, as in the film',
        'A hole that does not spin is what this app’s lensing knows; the disc and the shadow are traced ray by ray through its curved space.',
      ),
    },
  ],
  realityCheck:
    'Black holes of 100 million Suns are real, at the centres of galaxies — Andromeda’s has some 140 million. The film’s images are among the most exact ever made of one; the first real image, of M87*, came in 2019.',
};

/** The plane of Gargantua's disc and worlds: its galaxy's own, as the catalogue gives it. */
const GARGANTUA_PLANE = {
  inclinationDeg: invented(INTERSTELLAR_GALAXY.inclinationDeg, 'Canon silent: in its galaxy’s plane, as the catalogue gives it — edge-on from here.'),
  nodeDeg: invented(INTERSTELLAR_GALAXY.positionAngleDeg, 'Canon silent: in its galaxy’s plane, as the catalogue gives it.'),
} as const;

/**
 * The disc's light, Suns: 4,500 K over both faces from 3.6 to 12 horizons, 295 million km each --
 * 4.4 million of them. Where it gives Earth's sunlight, sqrt(4.36 million) = 2,090 AU, is Edmunds'
 * world; Mann's, frozen, three times farther, with a ninth of it.
 */
const EDMUNDS_AU = 2_090;
const MANN_AU = 6_270;

const MILLER: FictionRecord = {
  id: 'miller',
  name: 'Miller’s planet',
  aliases: ['Miller', 'Miller planet', 'Millers planet'],
  work: INTERSTELLAR,
  kind: 'planet',
  anchor: { kind: 'fictionStar', id: 'gargantua' },
  anchorLine: 'Orbits Gargantua, nearest of its three worlds, at the centre of the real galaxy ESO 328-41',
  position: 'canon',
  look: { kind: 'world', palette: 'ocean', seed: 6113, clouds: 0.35 },
  radiusKm: invented(6_371, 'Canon silent: Earth’s.'),
  massEarth: invented(
    1,
    'Canon silent as we read it: the 130 % of Earth’s gravity fan sites give, we did not find in the film’s own words.',
  ),
  orbit: {
    semiMajorAxisKm: invented(
      3.1 * GARGANTUA_RS_KM,
      'Close in, as the film puts it: 3.1 horizons out, just outside the innermost stable orbit of the hole as drawn and just inside its disc; its year 13 hours. Thorne’s orbit, about his near-maximally spinning hole, hugs the horizon far closer than any orbit about this one can.',
    ),
    eccentricity: invented(0, 'Canon silent: circular, as a world so close would be.'),
    ...GARGANTUA_PLANE,
  },
  facts: [
    { label: 'Time', value: { value: 'one hour there is seven years on Earth', source: FILM } },
    { label: 'Ocean', value: { value: 'shallow, knee-deep, over all of it', source: FILM } },
    { label: 'Waves', value: { value: 'as tall as mountains, raised by Gargantua’s tides', source: FILM } },
    { label: 'Its scout', value: { value: 'Laura Miller, of the Lazarus missions', source: FILM } },
    { label: 'Day', value: { silent: true } },
  ],
  realityCheck:
    'About a hole that does not spin, as drawn here, no stable orbit slows time by more than 1.41 times: this one by 1.39. The film’s 61,000 needs Gargantua spinning within one part in 100 trillion of the most a hole can (Thorne).',
};

const MANN: FictionRecord = {
  id: 'mann',
  name: 'Mann’s planet',
  aliases: ['Mann', 'Mann planet', 'Manns planet'],
  work: INTERSTELLAR,
  kind: 'planet',
  anchor: { kind: 'fictionStar', id: 'gargantua' },
  anchorLine: 'Orbits Gargantua, at the centre of the real galaxy ESO 328-41',
  position: 'canon',
  look: { kind: 'world', palette: 'icy', seed: 2014, tint: [0.78, 0.84, 0.9] },
  radiusKm: invented(6_371, 'Canon silent: Earth’s.'),
  massEarth: invented(1, 'Canon silent: Earth’s, at Earth’s size.'),
  orbit: {
    semiMajorAxisKm: invented(
      MANN_AU * AU,
      'Canon silent: 6,270 AU, where the disc’s light is a ninth of Earth’s sunlight — a world of ice, as the film shows it. Its year is 50 of ours.',
    ),
    eccentricity: invented(0.05, 'Canon silent.'),
    ...GARGANTUA_PLANE,
    meanAnomalyDeg: invented(140, 'Canon silent.'),
  },
  facts: [
    { label: 'Surface', value: { value: 'ice, under frozen clouds', source: FILM } },
    { label: 'Its scout', value: { value: 'Dr. Mann, who lied of it to be rescued', source: FILM } },
  ],
  realityCheck:
    'No planet is known about a black hole; the only planets found about dead stars go round pulsars. One this far from a hole’s disc would be lit and frozen much as the film shows.',
};

const EDMUNDS: FictionRecord = {
  id: 'edmunds',
  name: 'Edmunds’ planet',
  aliases: ['Edmunds', 'Edmunds planet', 'Edmund’s planet'],
  work: INTERSTELLAR,
  kind: 'planet',
  anchor: { kind: 'fictionStar', id: 'gargantua' },
  anchorLine: 'Orbits Gargantua, farthest of its three worlds, at the centre of the real galaxy ESO 328-41',
  position: 'canon',
  look: { kind: 'world', palette: 'desert', seed: 2067, tint: [0.62, 0.5, 0.4], clouds: 0.15 },
  radiusKm: invented(6_371, 'Canon silent: Earth’s.'),
  massEarth: invented(1, 'Canon silent: Earth’s, at Earth’s size.'),
  orbit: {
    semiMajorAxisKm: invented(
      EDMUNDS_AU * AU,
      'Canon silent: 2,090 AU, where the disc’s light, 4.4 million Suns’, is Earth’s sunlight — the world the film ends on is one people can breathe on. Its year is 9.6 of ours.',
    ),
    eccentricity: invented(0.02, 'Canon silent.'),
    ...GARGANTUA_PLANE,
    meanAnomalyDeg: invented(250, 'Canon silent.'),
  },
  facts: [
    { label: 'Surface', value: { value: 'rock and sand, its air breathable', source: FILM } },
    { label: 'Its scout', value: { value: 'Wolf Edmunds, who did not live to see it', source: FILM } },
    { label: 'Ends', value: { value: 'Brand’s camp, the first of the colony', source: FILM } },
  ],
  realityCheck:
    'A world can be kept warm by a black hole’s disc; one this far out would go round at 2 % of the speed of light. But the discs about real holes this big are mostly far hotter, shining in ultraviolet and X-rays; the film’s is as cool as the Sun’s surface.',
};

export const INTERSTELLAR_STARS: readonly FictionStarRecord[] = [GARGANTUA];
export const INTERSTELLAR_WORLDS: readonly FictionRecord[] = [MILLER, MANN, EDMUNDS];
