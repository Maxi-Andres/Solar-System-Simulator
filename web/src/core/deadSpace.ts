import type { CanonSource, FictionAnchorStar, FictionRecord, FictionShipRecord, FictionValue, FictionWork } from './fiction.ts';

/**
 * Dead Space 3's Tau Volantis (Phase F), as Visceral Games' game (2013) puts it: the frozen world of
 * the real HR 8799, and the Brethren Moon that goes round it, a moon that is a Necromorph.
 *
 * **What is the work's and what is not.**
 * - **Read at the source:** EA's own page for the game, which calls Tau Volantis an icy planet.
 * - **The game itself:** the moon above Tau Volantis that wakes at its end, a Brethren Moon.
 * - **Shown unverified:** the star and the size -- HR 8799, three-quarters of Earth across -- from
 *   Prima's official guide to the game, known only as search results quote it.
 * - **Invented:** every orbit, and the moon's size. Each is said so in its panel.
 *
 * Types only from fiction.ts, which gathers these records: no import cycle.
 */

const DEAD_SPACE_3: FictionWork = { title: 'Dead Space 3', creator: 'Visceral Games', year: 2013, medium: 'game' };

const EA_DS3: CanonSource = {
  short: 'EA, Dead Space 3 page',
  full: 'Electronic Arts, Dead Space 3, its page on ea.com (ea.com/games/dead-space/dead-space-3)',
};
const DS3_GAME: CanonSource = {
  short: 'Dead Space 3, 2013',
  full: 'Visceral Games, Dead Space 3 (2013), its story',
};
const PRIMA_GUIDE: CanonSource = {
  short: 'Prima, Dead Space 3 guide',
  full: 'Prima Games, Dead Space 3 official eGuide, “Dead Space Lore”, as search results quote it',
  unverified: true,
};

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

const AU_KM = 149_597_870.7;
const EARTH_RADIUS_KM = 6_371;

/** HR 8799 by its Hipparcos number: not in the names index, so named here. */
export const HR_8799 = 'HIP 114189';

/** The real star Tau Volantis is placed by: made a body with the Fiction layer (fiction.ts FICTION_ANCHOR_STARS). */
export const HR_8799_ANCHOR: FictionAnchorStar = {
  designation: HR_8799,
  // 1.516 (+0.038 -0.024), if it is still contracting toward the main sequence, 33 Myr old (CHARA interferometry).
  massSun: 1.516,
  massReference: 'Baines et al. 2012, ApJ 761, 57',
  companions: [],
  unnamed: {
    hip: 114189,
    display: 'HR 8799',
    designations: [HR_8799, 'HR 8799', 'HD 218396', 'V342 Peg'],
    spectralType: 'A5 V',
    radiusSun: 1.44,
  },
};

/** HR 8799's light, suns (Baines et al. 2012): where its world gets a quarter of Earth's sunlight. */
const HR_8799_LUMINOSITY_SUN = 5.05;
const TAU_VOLANTIS_LIGHT = 0.25;
const TAU_VOLANTIS_ORBIT_KM = Math.sqrt(HR_8799_LUMINOSITY_SUN / TAU_VOLANTIS_LIGHT) * AU_KM;
const TAU_VOLANTIS_RADIUS_KM = 0.75 * EARTH_RADIUS_KM;

/** The plane of the real planets of HR 8799, about as their orbits are fitted, seen nearly face on from Earth: the canon gives none. */
const HR_8799_PLANE = {
  inclinationDeg: invented(26, 'Canon silent: about the plane of HR 8799’s four real planets, seen nearly face on.'),
  nodeDeg: invented(62, 'Canon silent: about the plane of HR 8799’s four real planets.'),
} as const;

const TAU_VOLANTIS: FictionRecord = {
  id: 'tau-volantis',
  name: 'Tau Volantis',
  aliases: [],
  work: DEAD_SPACE_3,
  kind: 'planet',
  anchor: { kind: 'star', designation: HR_8799 },
  anchorLine: 'Orbits the real HR 8799, as Prima’s guide to the game puts it',
  position: 'canon',
  look: { kind: 'world', palette: 'icy', seed: 2013, clouds: 0.55 },
  radiusKm: { value: TAU_VOLANTIS_RADIUS_KM, source: PRIMA_GUIDE, basis: 'three-quarters of Earth across' },
  massEarth: invented(0.75 ** 3, 'Canon silent: of Earth’s density, at its size.'),
  orbit: {
    semiMajorAxisKm: invented(
      TAU_VOLANTIS_ORBIT_KM,
      'Canon silent: 4.5 AU, where HR 8799’s five suns of light give a quarter of Earth’s sunlight -- cold enough for its ice, inside the star’s real belt of dust and its four giant planets.',
    ),
    eccentricity: invented(0.02, 'Canon silent.'),
    ...HR_8799_PLANE,
  },
  facts: [
    { label: 'Is', value: { value: 'an icy planet', source: EA_DS3 } },
    { label: 'Star', value: { value: 'HR 8799', source: PRIMA_GUIDE } },
    { label: 'Size', value: { value: 'three-quarters of Earth across', source: PRIMA_GUIDE } },
    { label: 'Its moon', value: { value: 'a Brethren Moon, held frozen', source: DS3_GAME } },
  ],
  realityCheck:
    'HR 8799 is real, a young white star about 130 light years away in Pegasus, one of the first stars whose planets were photographed (2008): four giants, five to ten times Jupiter’s mass, 15 to 70 AU out, with a belt of dust inside them and another beyond. No rocky planet is known there, frozen or otherwise.',
};

/** The Brethren Moon's length, tentacles and all, metres: the game gives none. */
export const BRETHREN_MOON_LENGTH_M = 5_000_000;

const BRETHREN_MOON: FictionShipRecord = {
  id: 'brethren-moon',
  name: 'Brethren Moon',
  aliases: ['the Brethren Moon', 'Tau Volantis’s moon', 'Necromorph moon'],
  work: DEAD_SPACE_3,
  kind: 'ship',
  anchorLine: 'Round Tau Volantis, awake, as at the end of Dead Space 3',
  position: 'canon',
  look: { kind: 'ship', design: 'brethren-moon' },
  lengthM: invented(
    BRETHREN_MOON_LENGTH_M,
    'Canon silent: 5,000 km from its head to its tentacles’ ends, its head about the Moon’s size, as large as it looks over Tau Volantis in the game.',
  ),
  station: {
    about: 'tau-volantis',
    mode: 'orbit',
    radiusKm: invented(60_000, 'Canon silent: near enough to fill much of Tau Volantis’s sky, as when it rises in the game.'),
    phaseDeg: invented(0, 'Canon silent.'),
    aim: 'tau-volantis',
  },
  facts: [
    { label: 'Is', value: { value: 'a moon that is a Necromorph', source: DS3_GAME } },
    { label: 'Round', value: { value: 'Tau Volantis', source: DS3_GAME } },
    { label: 'Held', value: { value: 'still, by the alien machine on Tau Volantis, until the game’s end', source: DS3_GAME } },
  ],
  realityCheck:
    'No moon is alive. The largest living things known are a few kilometres across, fungal and seagrass colonies; a body the Moon’s size is held round by its own gravity and is rock and ice all through.',
};

export const DEAD_SPACE_WORLDS: readonly FictionRecord[] = [TAU_VOLANTIS];
export const DEAD_SPACE_SHIPS: readonly FictionShipRecord[] = [BRETHREN_MOON];
