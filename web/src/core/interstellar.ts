import type { CanonSource, FictionShipRecord, FictionValue, FictionWork } from './fiction.ts';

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
