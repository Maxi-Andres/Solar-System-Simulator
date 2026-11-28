import type { CanonSource, FictionAnchorStar, FictionRecord, FictionShipRecord, FictionValue, FictionWork } from './fiction.ts';
import { idSeed, seededRandom } from './seeded.ts';

/**
 * Alien (Phase F): LV-426, the planetoid the Nostromo's crew is woken for, and the Nostromo over it
 * -- placed where the film places it, "just short of Zeta II Reticuli", by the real star.
 *
 * **The star is real.** ζ² Reticuli (HIP 15371, HD 20807) is a G1 dwarf 39 light years away, ζ¹
 * Reticuli 3,700 AU from it; both are in the 3D catalogue (Gaia DR3) but in no names index, so they
 * are found by their Hipparcos numbers (fictionBodies.ts ensureUnnamedAnchorStar). Their masses and
 * radii are measured: Harada, Dressing, Kane & Ardestani 2024, ApJS 272, 30, table 4.
 *
 * **What the film gives and what the licensed books add.** The 1979 film: the star, LV-426's size
 * ("a planetoid, 1,200 kilometres") and its two-hour day, its air, and the Nostromo's registration,
 * crew and cargo. The licensed books (shown unverified, as the fan wiki cites them): the ringed gas
 * giant Calpamos LV-426 goes round, its gravity, the Nostromo's dimensions. Everything else -- the
 * giant's size and orbit, LV-426's distance from it -- is invented and said so.
 *
 * Types only from fiction.ts, which gathers these records: no import cycle.
 */

export const ALIEN: FictionWork = { title: 'Alien', creator: 'Ridley Scott', year: 1979, medium: 'film' };

/** Read in the original: the film's dialogue and opening text (the AFI Catalog's transcription). */
const ALIEN_FILM: CanonSource = {
  short: 'Alien, 1979',
  full: 'Alien (Ridley Scott, 1979), dialogue and opening text',
};
function licensed(short: string, full: string): CanonSource {
  return { short, full: `${full}, as the Xenopedia wiki cites it`, unverified: true };
}
const WY_REPORT = licensed('Weyland-Yutani Report, 2014', 'S. D. Perry, Alien: The Weyland-Yutani Report (Insight Editions, 2014)');
const COLONIAL_MARINES = licensed(
  'Colonial Marines Technical Manual',
  'Lee Brimmicombe-Wood, Aliens: Colonial Marines Technical Manual (1995; Titan, 2012), p. 137',
);
const RIVER_OF_PAIN = licensed('River of Pain, 2014', 'Christopher Golden, Alien: River of Pain (Titan, 2014), p. 13');
const BOOK_OF_ALIEN = licensed('The Book of Alien, 1979', 'Paul Scanlon & Michael Gross, The Book of Alien (1979): the production’s 800 ft tug');

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

/** ζ² Reticuli, Hipparcos number and designations. */
export const ZETA2_RET = 'HIP 15371';

/** The real stars LV-426 is placed by: made bodies with the Fiction layer (fiction.ts FICTION_ANCHOR_STARS). */
export const ZETA_RETICULI_ANCHOR: FictionAnchorStar = {
  designation: ZETA2_RET,
  // Isochrone mass, 0.91 +- 0.05 (Harada et al. 2024, table 4).
  massSun: 0.91,
  massReference: 'Harada et al. 2024, ApJS 272, 30',
  companions: [],
  unnamed: {
    hip: 15371,
    display: 'ζ² Reticuli',
    designations: [ZETA2_RET, 'zeta2 Ret', 'HD 20807', 'Zeta II Reticuli'],
    spectralType: 'G1 V',
    radiusSun: 0.98,
  },
  unnamedCompanions: [
    {
      hip: 15330,
      display: 'ζ¹ Reticuli',
      designations: ['HIP 15330', 'zeta1 Ret', 'HD 20766'],
      spectralType: 'G2 IV',
      massSun: 0.89,
      radiusSun: 0.92,
    },
  ],
};

const AU = 149_597_870.7;

/** The plane of ζ² Reticuli's fictional worlds, which nobody gives: seeded. */
function zetaPlane(): Pick<FictionRecord['orbit'], 'inclinationDeg' | 'nodeDeg'> {
  const random = seededRandom(idSeed('zeta-reticuli-plane'));
  return {
    inclinationDeg: invented(30 + 40 * random(), 'Canon silent: seeded.'),
    nodeDeg: invented(360 * random(), 'Canon silent: seeded.'),
  };
}
const ZETA_PLANE = zetaPlane();

const LV_426_RADIUS_KM = 600;
const CALPAMOS_RADIUS_KM = 58_000;

const CALPAMOS: FictionRecord = {
  id: 'calpamos',
  name: 'Calpamos',
  aliases: ['Zeta II Reticuli IV'],
  work: ALIEN,
  kind: 'planet',
  anchor: { kind: 'star', designation: ZETA2_RET },
  anchorLine: 'Orbits the real ζ² Reticuli',
  position: 'canon',
  look: { kind: 'world', palette: 'banded-giant', seed: 426, tint: [0.72, 0.62, 0.48], rings: { inner: 1.3, outer: 2.3 } },
  radiusKm: invented(CALPAMOS_RADIUS_KM, 'Canon silent: Saturn’s size, a ringed giant.'),
  massEarth: invented(95.2, 'Canon silent: Saturn’s mass, for a giant its size.'),
  orbit: {
    semiMajorAxisKm: invented(5.2 * AU, 'Canon silent: as far as Jupiter from the Sun; ζ² Reticuli is as bright as the Sun, and LV-426 is “deep cold”.'),
    eccentricity: invented(0.03, 'Canon silent.'),
    ...ZETA_PLANE,
  },
  facts: [
    { label: 'Rings', value: { value: 'yes', source: WY_REPORT } },
    { label: 'Name', value: { value: 'Calpamos', source: RIVER_OF_PAIN } },
    { label: 'Moons', value: { value: 'three, LV-426 and LV-223 among them', source: RIVER_OF_PAIN } },
  ],
  realityCheck:
    'ζ² Reticuli is real, a Sun-like G1 dwarf 39 light years away with ζ¹ Reticuli 3,700 AU off; no planet is known about either (Harada et al. 2024).',
};

const LV_426: FictionRecord = {
  id: 'lv-426',
  name: 'LV-426',
  aliases: ['Acheron', 'LV 426'],
  work: ALIEN,
  kind: 'moon',
  anchor: { kind: 'fiction', id: 'calpamos' },
  anchorLine: 'A moon of Calpamos, about the real ζ² Reticuli',
  position: 'canon',
  // Dark, cold lava rock (the film); its storms not drawn.
  look: { kind: 'world', palette: 'barren', seed: 4260, tint: [0.24, 0.23, 0.22] },
  radiusKm: { value: LV_426_RADIUS_KM, source: ALIEN_FILM, basis: '“1,200 kilometres” across' },
  // Rock at 3 g/cm3: 0.05 g at the surface, a seventeenth of the 0.86 g the licensed manual gives.
  massEarth: invented(
    ((4 / 3) * Math.PI * (LV_426_RADIUS_KM * 1e3) ** 3 * 3_000) / 5.972e24,
    'Of rock, 3 g/cm³, at the film’s 1,200 km: the licensed books’ 0.86 g would need a density of some 50 g/cm³.',
  ),
  orbit: {
    semiMajorAxisKm: invented(900_000, 'Canon silent: outside Calpamos’ rings, so the giant spans about 7° of its sky.'),
    eccentricity: invented(0, 'Canon silent.'),
    ...ZETA_PLANE,
  },
  facts: [
    { label: 'Day', value: { value: 'about two hours', source: ALIEN_FILM } },
    { label: 'Air', value: { value: 'nitrogen, carbon dioxide, methane', source: ALIEN_FILM }, note: '“almost primordial”' },
    {
      label: 'Gravity',
      value: { value: 0.86, source: COLONIAL_MARINES },
      unit: 'g',
      note: 'impossible at 1,200 km: rock gives 0.05 g',
    },
    { label: 'Surface', value: { value: 'lava rock, deep cold', source: ALIEN_FILM } },
  ],
  realityCheck:
    'ζ² Reticuli is real, 39 light years away; a body 1,200 km across holds an air only if very cold, as LV-426 is said to be. ' +
    'Its gravity would be some 0.05 g, not the 0.86 g the books give.',
};

/** The Nostromo's length, metres: the production's 800 ft (model scaled to it, looks/texturedShip.ts). */
export const NOSTROMO_LENGTH_M = 243.84;

const NOSTROMO: FictionShipRecord = {
  id: 'nostromo',
  name: 'Nostromo',
  aliases: ['USCSS Nostromo', 'commercial towing vehicle Nostromo'],
  work: ALIEN,
  kind: 'ship',
  anchorLine: 'In equatorial orbit of LV-426, as in the film',
  position: 'canon',
  look: { kind: 'ship', design: 'nostromo' },
  lengthM: { value: NOSTROMO_LENGTH_M, source: BOOK_OF_ALIEN, basis: '800 ft' },
  station: {
    about: 'lv-426',
    mode: 'orbit',
    // "Approaching orbital apogee ... Equatorial orbit nailed."
    radiusKm: invented(LV_426_RADIUS_KM + 300, 'The film says only an equatorial orbit; 300 km up, low over a world this small.'),
    phaseDeg: invented(0, 'Canon silent.'),
  },
  facts: [
    { label: 'Registration', value: { value: '180924609', source: ALIEN_FILM } },
    { label: 'Crew', value: { value: 'seven', source: ALIEN_FILM } },
    { label: 'Cargo', value: { value: 'a refinery, 20 million tons of ore', source: ALIEN_FILM }, note: 'the refinery not drawn' },
    { label: 'To Earth', value: { value: 'ten months', source: ALIEN_FILM } },
    { label: 'Length, licensed', value: { value: '334 m', source: WY_REPORT } },
  ],
  realityCheck: 'ζ² Reticuli is real and 39 light years away: at the film’s pace, ten months to Earth would mean some fifty times the speed of light.',
};

export const ALIEN_WORLDS: readonly FictionRecord[] = [CALPAMOS, LV_426];
export const ALIEN_SHIPS: readonly FictionShipRecord[] = [NOSTROMO];
