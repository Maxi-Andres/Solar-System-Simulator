import type { CanonSource, FictionShipRecord, FictionValue, FictionWork } from './fiction.ts';

/**
 * Star Trek's Enterprise as the 2009 film rebuilt it (the "Kelvin timeline"), in Earth orbit in 2258,
 * where the film launches it and assembles the fleet. Not at Vulcan, though the prime-timeline Vulcan
 * is drawn (fiction.ts VULCAN): in this ship's own timeline Vulcan is destroyed in 2258; Earth's
 * history is the same in both.
 *
 * Types only from fiction.ts, which gathers these records: no import cycle.
 */

export const STAR_TREK_KELVIN: FictionWork = {
  title: 'Star Trek (Kelvin timeline)',
  creator: 'J. J. Abrams',
  year: 2009,
  medium: 'film',
};

const STAR_TREK_2009: CanonSource = {
  short: 'Star Trek, 2009',
  full: 'Star Trek (J. J. Abrams, 2009), dialogue',
};
const ART_OF_THE_FILM: CanonSource = {
  short: 'Art of the Film, 2009; Blu-ray',
  full:
    'Mark Cotta Vaz, Star Trek: The Art of the Film (Titan, 2009), p. 160, and the 2009 Blu-ray’s “Starships” featurette, ' +
    'as Memory Alpha cites them; the films give no length',
  unverified: true,
};
const EXPERIENCE_THE_ENTERPRISE: CanonSource = {
  short: 'Experience the Enterprise (official tour)',
  full: '“Experience the Enterprise” (the official touring exhibit) and the Blu-ray’s Starfleet Vessel Simulator, as Memory Alpha cites them',
  unverified: true,
};

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

/** Its length, metres (the model scaled to it, looks/texturedShip.ts). */
export const ENTERPRISE_KELVIN_LENGTH_M = 725.35;

const ENTERPRISE_KELVIN: FictionShipRecord = {
  id: 'enterprise-kelvin',
  name: 'USS Enterprise',
  aliases: ['Enterprise', 'NCC-1701', 'USS Enterprise (Kelvin)', 'Kelvin Enterprise'],
  work: STAR_TREK_KELVIN,
  kind: 'ship',
  anchorLine: 'In Earth orbit, 2258, as in the film',
  position: 'canon',
  look: { kind: 'ship', design: 'enterprise-kelvin' },
  lengthM: { value: ENTERPRISE_KELVIN_LENGTH_M, source: ART_OF_THE_FILM },
  station: {
    about: 'earth',
    real: true,
    mode: 'orbit',
    radiusKm: invented(6_371 + 1_000, 'Canon silent: 1,000 km up, above the busiest orbits; the film shows the fleet over Earth with no height.'),
    phaseDeg: invented(0, 'Canon silent.'),
    // Always in sunlight along the terminator, so it is never seen as a black shape over the night side.
    dawnDusk: true,
  },
  facts: [
    { label: 'Registry', value: { value: 'NCC-1701', source: STAR_TREK_2009 } },
    { label: 'Launched', value: { value: '2258, maiden voyage', source: STAR_TREK_2009 } },
    { label: 'Built', value: { value: 'Riverside shipyard, Iowa', source: STAR_TREK_2009 } },
    { label: 'Captain', value: { value: 'Pike, then Kirk', source: STAR_TREK_2009 } },
    { label: 'Crew', value: { value: 'about 1,100', source: EXPERIENCE_THE_ENTERPRISE } },
  ],
  realityCheck:
    'Nothing near its size has flown: the ISS, the largest thing in orbit, is 109 m across; this is 725 m. Its own timeline’s Vulcan is gone; ' +
    'the Vulcan drawn by 40 Eridani A is the original series’.',
};

export const STAR_TREK_KELVIN_SHIPS: readonly FictionShipRecord[] = [ENTERPRISE_KELVIN];
