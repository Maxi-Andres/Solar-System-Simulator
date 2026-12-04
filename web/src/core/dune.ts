import type { CanonSource, FictionAnchorStar, FictionRecord, FictionValue, FictionWork } from './fiction.ts';
import { idSeed, seededRandom } from './seeded.ts';

/**
 * Arrakis (Phase F), Dune, "third planet of Canopus" by the novel's own glossary, and its two moons
 * -- the first, larger, with a fist on its face, the second with the desert mouse, Muad'Dib; and the
 * two Great Houses' worlds the glossary also puts about real stars: Caladan, the Atreides', "third
 * planet of Delta Pavonis", and Giedi Prime, the Harkonnens', "the planet of Ophiuchi B (36)".
 *
 * **The star is real and does not fit.** Canopus (HIP 30438) is a bright giant 310 light years away,
 * some 10,700 times the Sun's light, about ten times its mass and only some 30 million years old --
 * too young for a world to have grown its own life, too bright for one near it. A world it warmed as
 * the Sun warms Earth would go round it at about 100 AU, once in three centuries. Herbert gives no
 * figure for its size, its day, its year or its moons'; all are invented here, each with why. The
 * Dune Encyclopedia's figures (1984) are not used: its own franchise has since set it aside.
 *
 * **Caladan's and Giedi Prime's stars are real and fit.** δ Pavonis (HIP 99240) is a G8 subgiant
 * 19.9 light years away, a little heavier and brighter than the Sun; 36 Ophiuchi B (HD 155885) a K1
 * dwarf 19.4 light years away, a third as bright, on a 470-year orbit with A (multipleStars.ts) --
 * both among the nearby stars thought able to keep a temperate planet. Neither world's size, day,
 * year or moons is in Herbert, and Giedi Prime has no number among its star's planets: all invented
 * here, each with why -- the worlds where their stars give the light the novel's character asks.
 *
 * Types only from fiction.ts, which gathers these records: no import cycle.
 */

export const DUNE: FictionWork = {
  title: 'Dune',
  creator: 'Frank Herbert',
  year: 1965,
  medium: 'novel',
};

/** The novel's appendix, "Terminology of the Imperium". */
const GLOSSARY: CanonSource = {
  short: 'Dune, 1965, glossary',
  full: 'Frank Herbert, Dune (1965), appendix “Terminology of the Imperium”',
};
const NOVEL: CanonSource = {
  short: 'Dune, 1965',
  full: 'Frank Herbert, Dune (1965), and its appendix “The Ecology of Dune”',
};

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

/** Canopus by its Hipparcos number, as the names index lists it. */
export const CANOPUS = 'HIP 30438';

/** The real star Arrakis is placed by: made a body with the Fiction layer (fiction.ts FICTION_ANCHOR_STARS). */
export const CANOPUS_ANCHOR: FictionAnchorStar = {
  designation: CANOPUS,
  // 9.81 +- 1.82, from VLTI interferometry and its spectral energy distribution against evolutionary models.
  massSun: 9.81,
  massReference: 'Domiciano de Souza et al. 2021, A&A 654, A19',
  companions: [],
};

const AU = 149_597_870.7;

/** δ Pavonis by its Hipparcos number, as the names index lists it. */
export const DELTA_PAVONIS = 'HIP 99240';

export const DELTA_PAVONIS_ANCHOR: FictionAnchorStar = {
  designation: DELTA_PAVONIS,
  // 1.07 +- 0.01, from isochrones (Carvalho-Silva et al. 2025).
  massSun: 1.07,
  massReference: 'Carvalho-Silva et al. 2025, ApJL 983, L31',
  companions: [],
};

/** 36 Ophiuchi, the pair's catalogue point (multipleStars.ts): A's name, B's light. */
export const OPHIUCHI_36 = 'HIP 84405';

export const OPHIUCHI_36_ANCHOR: FictionAnchorStar = {
  designation: OPHIUCHI_36,
  // A's, 0.803 (Giovinazzi et al., as Jankowski et al. 2026 table 1 gives it); B's is its own body's.
  massSun: 0.803,
  massReference: 'Jankowski et al. 2026, ApJ 1012, 272',
  companions: ['36 Oph C'],
};

/** The plane of Canopus's fictional worlds, which nobody gives: seeded. */
function canopusPlane(): Pick<FictionRecord['orbit'], 'inclinationDeg' | 'nodeDeg'> {
  const random = seededRandom(idSeed('canopus-plane'));
  return {
    inclinationDeg: invented(30 + 40 * random(), 'Canon silent: seeded.'),
    nodeDeg: invented(360 * random(), 'Canon silent: seeded.'),
  };
}
const CANOPUS_PLANE = canopusPlane();

const ARRAKIS: FictionRecord = {
  id: 'arrakis',
  name: 'Arrakis',
  aliases: ['Dune', 'Rakis', 'Canopus III'],
  work: DUNE,
  kind: 'planet',
  anchor: { kind: 'star', designation: CANOPUS },
  anchorLine: 'Orbits the real Canopus, its third planet',
  position: 'canon',
  look: { kind: 'world', palette: 'desert', seed: 1965 },
  radiusKm: invented(6_371, 'Canon silent: about Earth’s, as people walk it as on Earth.'),
  massEarth: invented(1, 'Canon silent: Earth’s, at Earth’s size.'),
  orbit: {
    // Canopus's 10,700 Suns' light (Domiciano de Souza et al. 2021) is Earth's sunlight at sqrt(10,700) = 103 AU.
    semiMajorAxisKm: invented(
      95 * AU,
      'Canon silent: where Canopus gives a little more than Earth’s sunlight, as a desert would want — 95 AU; its year then some three centuries long.',
    ),
    eccentricity: invented(0.02, 'Canon silent.'),
    ...CANOPUS_PLANE,
  },
  facts: [
    {
      label: 'Star',
      value: { value: 'Canopus, its third planet', source: GLOSSARY },
    },
    { label: 'Moons', value: { value: 'two', source: GLOSSARY } },
    { label: 'Open water', value: { value: 'none', source: NOVEL } },
    { label: 'Day', value: { silent: true } },
    { label: 'Year', value: { silent: true } },
  ],
  realityCheck:
    'Canopus is real, the second brightest star in Earth’s night, a giant 310 light years away and some 30 million years old: no planet is known about it, and it is far too young for life to have grown on one.',
};

/** Arrakis's moons: the glossary's first and second, the first larger. Sizes and orbits all invented. */
const FIRST_MOON: FictionRecord = {
  id: 'arrakis-first-moon',
  name: 'First Moon',
  aliases: ['Arrakis I', 'first moon of Arrakis', 'Krelln'],
  work: DUNE,
  kind: 'moon',
  anchor: { kind: 'fiction', id: 'arrakis' },
  anchorLine: 'The larger moon of Arrakis, about the real Canopus',
  position: 'canon',
  look: {
    kind: 'world',
    palette: 'barren',
    seed: 1966,
    tint: [0.78, 0.74, 0.68],
  },
  radiusKm: invented(1_200, 'Canon silent: the larger, “first to rise in the night”; a third of the Moon’s size.'),
  massEarth: invented(((4 / 3) * Math.PI * 1.2e6 ** 3 * 3_000) / 5.972e24, 'Of rock, 3 g/cm³, at its invented size.'),
  orbit: {
    semiMajorAxisKm: invented(280_000, 'Canon silent: nearer than the Moon is to Earth.'),
    eccentricity: invented(0.01, 'Canon silent.'),
    ...CANOPUS_PLANE,
  },
  facts: [
    {
      label: 'On its face',
      value: { value: 'a human fist', source: GLOSSARY },
    },
  ],
  realityCheck: 'Canopus is real; no planet, so no moon, is known about it.',
};

const SECOND_MOON: FictionRecord = {
  id: 'arrakis-second-moon',
  name: 'Second Moon',
  aliases: ['Arrakis II', 'second moon of Arrakis', 'Arvon', 'Muad’Dib moon'],
  work: DUNE,
  kind: 'moon',
  anchor: { kind: 'fiction', id: 'arrakis' },
  anchorLine: 'The smaller moon of Arrakis, about the real Canopus',
  position: 'canon',
  look: {
    kind: 'world',
    palette: 'barren',
    seed: 1967,
    tint: [0.7, 0.66, 0.62],
  },
  radiusKm: invented(700, 'Canon silent: the smaller of the two.'),
  massEarth: invented(((4 / 3) * Math.PI * 7e5 ** 3 * 3_000) / 5.972e24, 'Of rock, 3 g/cm³, at its invented size.'),
  orbit: {
    semiMajorAxisKm: invented(520_000, 'Canon silent: beyond the first.'),
    eccentricity: invented(0.02, 'Canon silent.'),
    ...CANOPUS_PLANE,
  },
  facts: [
    {
      label: 'On its face',
      value: { value: 'the kangaroo mouse, Muad’Dib', source: GLOSSARY },
    },
  ],
  realityCheck: 'Canopus is real; no planet, so no moon, is known about it.',
};

/** A plane nobody gives, seeded by its name. */
function seededPlane(key: string): Pick<FictionRecord['orbit'], 'inclinationDeg' | 'nodeDeg'> {
  const random = seededRandom(idSeed(key));
  return {
    inclinationDeg: invented(30 + 40 * random(), 'Canon silent: seeded.'),
    nodeDeg: invented(360 * random(), 'Canon silent: seeded.'),
  };
}

const CALADAN: FictionRecord = {
  id: 'caladan',
  name: 'Caladan',
  aliases: ['Delta Pavonis III', 'δ Pavonis III', 'Dan'],
  work: DUNE,
  kind: 'planet',
  anchor: { kind: 'star', designation: DELTA_PAVONIS },
  anchorLine: 'Orbits the real δ Pavonis, its third planet',
  position: 'canon',
  look: { kind: 'world', palette: 'temperate', seed: 1065, clouds: 0.55 },
  radiusKm: invented(6_371, 'Canon silent: Earth’s, a world people live on as on Earth.'),
  massEarth: invented(1, 'Canon silent: Earth’s, at Earth’s size.'),
  orbit: {
    // δ Pavonis's 1.24 Suns' light (Rains et al. 2020) is Earth's sunlight at sqrt(1.24) = 1.11 AU.
    semiMajorAxisKm: invented(
      1.11 * AU,
      'Canon silent: where δ Pavonis gives Earth’s sunlight, for a world of seas the novel calls a paradise — 1.11 AU; its year then 1.14 of ours.',
    ),
    eccentricity: invented(0.02, 'Canon silent.'),
    ...seededPlane('delta-pavonis-plane'),
  },
  facts: [
    { label: 'Star', value: { value: 'δ Pavonis, its third planet', source: GLOSSARY } },
    { label: 'Called', value: { value: '“a paradise world for our form of life”', source: NOVEL } },
    { label: 'Export', value: { value: 'pundi rice', source: GLOSSARY } },
    { label: 'Moons', value: { silent: true } },
    { label: 'Day', value: { silent: true } },
    { label: 'Year', value: { silent: true } },
  ],
  realityCheck:
    'δ Pavonis is real, a Sun-like star 19.9 light years away, a little older and richer in metals than the Sun; no planet is known about it.',
};

/** Giedi Prime's later name, in Heretics of Dune, read only as summaries give it. */
const HERETICS: CanonSource = {
  short: 'Heretics of Dune, 1984',
  full: 'Frank Herbert, Heretics of Dune (1984), as summaries give it',
  unverified: true,
};

const GIEDI_PRIME: FictionRecord = {
  id: 'giedi-prime',
  name: 'Giedi Prime',
  aliases: ['Gammu', 'Ophiuchi B (36)'],
  work: DUNE,
  kind: 'planet',
  anchor: { kind: 'starMember', system: '36-oph', key: 'B' },
  anchorLine: 'Orbits the real 36 Ophiuchi B',
  position: 'canon',
  look: { kind: 'world', palette: 'industrial', seed: 10191, clouds: 0.35 },
  radiusKm: invented(6_371, 'Canon silent: Earth’s, a world people live on as on Earth.'),
  massEarth: invented(1, 'Canon silent: Earth’s, at Earth’s size.'),
  orbit: {
    // B's 0.328 Suns' light (Hardegree-Ullman et al. 2023) is Earth's sunlight at 0.57 AU. Much
    // farther is not kept: A comes within 6.5 AU at periastron, e 0.916 (Holman & Wiegert 1999).
    semiMajorAxisKm: invented(
      0.55 * AU,
      'Canon silent: where 36 Oph B gives about Earth’s sunlight — the novel calls the world median-viable, not harsh — and inside the 0.6 AU or so that A’s pass at periastron leaves stable: 0.55 AU, a year of 0.44 of ours.',
    ),
    eccentricity: invented(0.03, 'Canon silent.'),
    ...seededPlane('36-ophiuchi-b-plane'),
  },
  facts: [
    { label: 'Star', value: { value: 'Ophiuchi B (36)', source: GLOSSARY }, note: 'no number among its planets' },
    {
      label: 'Viability',
      value: { value: 'median-viable, a low active-photosynthesis range', source: GLOSSARY },
    },
    { label: 'Later name', value: { value: 'Gammu', source: HERETICS } },
    { label: 'Moons', value: { silent: true } },
    { label: 'Day', value: { silent: true } },
    { label: 'Year', value: { silent: true } },
  ],
  realityCheck:
    '36 Ophiuchi is real, three orange dwarfs 19.4 light years away: A and B on a 470-year orbit that brings them within 6.5 AU, C 4,400 AU off. No planet is known about any of them; a temperate one about B would be kept.',
};

export const DUNE_WORLDS: readonly FictionRecord[] = [ARRAKIS, FIRST_MOON, SECOND_MOON, CALADAN, GIEDI_PRIME];
