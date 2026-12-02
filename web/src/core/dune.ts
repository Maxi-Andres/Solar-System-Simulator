import type { CanonSource, FictionAnchorStar, FictionRecord, FictionValue, FictionWork } from './fiction.ts';
import { idSeed, seededRandom } from './seeded.ts';

/**
 * Arrakis (Phase F), Dune, "third planet of Canopus" by the novel's own glossary, and its two moons
 * -- the first, larger, with a fist on its face, the second with the desert mouse, Muad'Dib.
 *
 * **The star is real and does not fit.** Canopus (HIP 30438) is a bright giant 310 light years away,
 * some 10,700 times the Sun's light, about ten times its mass and only some 30 million years old --
 * too young for a world to have grown its own life, too bright for one near it. A world it warmed as
 * the Sun warms Earth would go round it at about 100 AU, once in three centuries. Herbert gives no
 * figure for its size, its day, its year or its moons'; all are invented here, each with why. The
 * Dune Encyclopedia's figures (1984) are not used: its own franchise has since set it aside.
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

export const DUNE_WORLDS: readonly FictionRecord[] = [ARRAKIS, FIRST_MOON, SECOND_MOON];
