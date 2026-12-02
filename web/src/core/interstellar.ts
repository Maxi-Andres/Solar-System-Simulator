import type { CanonSource, FictionShipRecord, FictionValue, FictionWork } from './fiction.ts';

/**
 * Interstellar's wormhole (Phase F), "out near Saturn", as the film puts it -- its size and its look
 * from the production's own physics: Kip Thorne, the film's scientific adviser and executive
 * producer, published the wormhole's geometry with the visual-effects team who drew it (James, von
 * Tunzelmann, Franklin & Thorne 2015, read here). Where it is about Saturn the film does not say:
 * invented and said so.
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

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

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
      800_000,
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

export const INTERSTELLAR_SHIPS: readonly FictionShipRecord[] = [WORMHOLE];
