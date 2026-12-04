import type { CanonSource, FictionShipRecord, FictionValue, FictionWork } from './fiction.ts';

/**
 * Arthur C. Clarke's artefacts in the Solar System (Phase F): 2001's TMA-1 on the Moon, the monolith
 * 2010 puts between Jupiter and Io, and Rama on its way through -- and Discovery, the ship 2001 sends
 * to Jupiter, adrift beside that monolith where 2010 finds it.
 *
 * **What is the work's and what is not.** The 1968 film's dialogue, read in a transcript, places TMA-1
 * "near the crater Tycho", 40 ft down, four million years buried. The novels -- 2001's slab of
 * 11 × 5 × 1¼ ft "in the exact ratio 1 to 4 to 9", 2010's "Big Brother" two kilometres long at the
 * Jupiter–Io L1 point, Rama's 50 by 20 km cylinder on a hyperbola through the inner Solar System --
 * are quoted at second hand, and shown unverified until read in print. Everything else -- the spot
 * within Tycho, the way the slabs face, Rama's orbit beyond its closest approach and speed -- is
 * invented or worked out here, and said so.
 *
 * Types only from fiction.ts, which gathers these records: no import cycle.
 */

export const SPACE_ODYSSEY_2001: FictionWork = {
  title: '2001: A Space Odyssey',
  creator: 'Stanley Kubrick & Arthur C. Clarke',
  year: 1968,
  medium: 'film',
};
export const ODYSSEY_TWO: FictionWork = {
  title: '2010: Odyssey Two',
  creator: 'Arthur C. Clarke',
  year: 1982,
  medium: 'novel',
};
export const RENDEZVOUS_WITH_RAMA: FictionWork = {
  title: 'Rendezvous with Rama',
  creator: 'Arthur C. Clarke',
  year: 1973,
  medium: 'novel',
};

/** The film's dialogue, read in a transcript (Floyd's briefing at Clavius, his recorded message to Discovery). */
const FILM_2001: CanonSource = {
  short: '2001, 1968',
  full: '2001: A Space Odyssey (Stanley Kubrick, 1968), dialogue',
};
const NOVEL_2001: CanonSource = {
  short: '2001 novel, 1968',
  full: 'Arthur C. Clarke, 2001: A Space Odyssey (1968), the TMA-1 briefing (ch. 30–31), as secondary sources quote it',
  unverified: true,
};
const NOVEL_2010: CanonSource = {
  short: '2010 novel, 1982',
  full: 'Arthur C. Clarke, 2010: Odyssey Two (1982), as secondary sources give it',
  unverified: true,
};
const NOVEL_RAMA: CanonSource = {
  short: 'Rendezvous with Rama, 1973',
  full: 'Arthur C. Clarke, Rendezvous with Rama (1973), ch. 1–4 and 44–45, as secondary sources quote them',
  unverified: true,
};

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

/** TMA-1's height, metres: the novel's 11 ft. */
export const TMA_1_HEIGHT_M = 3.3528;

/** Tycho's centre, degrees, planetocentric, east positive (USGS Gazetteer of Planetary Nomenclature, feature 6163). */
const TYCHO = { latitudeDeg: -43.31, longitudeDeg: -11.36 } as const;

const TMA_1: FictionShipRecord = {
  id: 'tma-1',
  name: 'TMA-1',
  aliases: ['Tycho Magnetic Anomaly One', 'Tycho monolith', 'monolith', 'Sentinel'],
  work: SPACE_ODYSSEY_2001,
  kind: 'ship',
  anchorLine: 'In the crater Tycho on the Moon, as in the film',
  position: 'canon',
  look: { kind: 'monolith' },
  lengthM: { value: TMA_1_HEIGHT_M, source: NOVEL_2001, basis: '11 ft' },
  placement: {
    kind: 'surface',
    body: 'moon',
    // About 5 km north of the central peak, on the crater's floor.
    latitudeDeg: invented(
      TYCHO.latitudeDeg + 0.16,
      'The film says “near the crater Tycho”; drawn on its floor, 5 km north of its central peak.',
    ),
    longitudeDeg: invented(TYCHO.longitudeDeg, 'The film says “near the crater Tycho”; Tycho’s own longitude (USGS).'),
    headingDeg: invented(0, 'Canon silent: its broad face to the north.'),
  },
  facts: [
    {
      label: 'Buried',
      value: { value: '40 ft below the surface', source: FILM_2001 },
      note: 'the novel: about 15 m',
    },
    {
      label: 'Age',
      value: { value: 'about 4 million years', source: FILM_2001 },
      note: 'the novel: 3 million',
    },
    {
      label: 'Proportions',
      value: { value: '1 : 4 : 9', source: NOVEL_2001 },
      note: 'its 1¼ × 5 × 11 ft is really 1 : 4 : 8.8',
    },
    {
      label: 'Signal toward',
      value: { value: 'Jupiter', source: FILM_2001 },
      note: 'the novel: Japetus, a moon of Saturn',
    },
  ],
  realityCheck:
    'Tycho is real, 85 km across and about 108 million years old. The Moon has no global magnetic field, only weak patches in its crust, so a strong buried anomaly would stand out as the film’s does.',
};

/** Big Brother's longest edge, metres: 2010's two kilometres. */
export const BIG_BROTHER_HEIGHT_M = 2_000;

const BIG_BROTHER: FictionShipRecord = {
  id: 'big-brother',
  name: 'Big Brother',
  aliases: ['TMA-2', 'Jupiter monolith', 'the monolith at Jupiter'],
  work: ODYSSEY_TWO,
  kind: 'ship',
  anchorLine: 'At the Jupiter–Io L1 point, as in 2010',
  position: 'canon',
  look: { kind: 'monolith' },
  lengthM: {
    value: BIG_BROTHER_HEIGHT_M,
    source: NOVEL_2010,
    basis: 'two kilometres',
  },
  placement: { kind: 'lagrange', planet: 'jupiter', moon: 'io', point: 1 },
  facts: [
    { label: 'Place', value: { value: 'Jupiter–Io L1', source: NOVEL_2010 } },
    { label: 'Proportions', value: { value: '1 : 4 : 9', source: NOVEL_2010 } },
    {
      label: 'In the 2001 novel',
      value: { value: 'on Japetus, Saturn’s moon', source: NOVEL_2001 },
    },
  ],
  realityCheck:
    'L1 is real and unstable: anything there drifts off in days unless it keeps station. Io’s L1 lies 10,500 km inside its orbit, deep in Jupiter’s radiation belts.',
};

/** Rama's size, metres: 50 km long, 20 km across. */
export const RAMA_LENGTH_M = 50_000;
export const RAMA_LENGTH_OVER_DIAMETER = 2.5;

const RAMA: FictionShipRecord = {
  id: 'rama',
  name: 'Rama',
  aliases: ['31/439', 'Rama I'],
  work: RENDEZVOUS_WITH_RAMA,
  kind: 'ship',
  anchorLine: 'On a hyperbola through the Solar System, 2131',
  position: 'canon',
  look: { kind: 'cylinder', lengthOverDiameter: RAMA_LENGTH_OVER_DIAMETER },
  lengthM: { value: RAMA_LENGTH_M, source: NOVEL_RAMA, basis: '50 km' },
  placement: {
    kind: 'conic',
    perihelionAu: {
      value: 0.1337,
      source: NOVEL_RAMA,
      basis: '“within twenty million kilometres” of the Sun',
    },
    // v∞ 20.8 km/s: 100,060 km/h at Jupiter's distance, where it was found, and 117 km/s at perihelion.
    eccentricity: invented(
      1.065,
      'Worked out from the novel: “more than 100,000 km/h” while still outside Jupiter’s orbit, with its twenty million kilometres at perihelion, gives 1.065 at least.',
    ),
    // Its outbound asymptote toward the Large Magellanic Cloud (RA 5h 23.6m, Dec −69.8°), in the
    // plane through it least inclined to the ecliptic: the cloud is 85° south of the ecliptic.
    inclinationDeg: invented(
      85.35,
      'Canon silent: its way out aimed at the Large Magellanic Cloud, where the novel sends it, in the least inclined plane that does so.',
    ),
    nodeDeg: invented(42.51, 'Canon silent: with the inclination, its way out toward the Large Magellanic Cloud.'),
    periArgDeg: invented(110.12, 'Canon silent: with the inclination, its way out toward the Large Magellanic Cloud.'),
    perihelionJd: invented(2_499_572.5, 'The novel’s year, 2131 (its designation, 31/439); its day unstated: 1 July.'),
  },
  facts: [
    { label: 'Diameter', value: { value: '20 km', source: NOVEL_RAMA } },
    {
      label: 'Mass',
      value: { value: 'at least 10 trillion tons', source: NOVEL_RAMA },
    },
    {
      label: 'Spin',
      value: { value: 'once in 4 minutes', source: NOVEL_RAMA },
    },
    {
      label: 'Found',
      value: { value: 'outside Jupiter’s orbit, 2131', source: NOVEL_RAMA },
    },
    {
      label: 'Bound for',
      value: { value: 'the Large Magellanic Cloud', source: NOVEL_RAMA },
      note: 'it leaves under its own drive: not this hyperbola',
    },
  ],
  realityCheck:
    'Interstellar visitors are real: ʻOumuamua (2017), Borisov (2019) and 3I/ATLAS (2025) all came through on hyperbolas — the largest a few kilometres, not fifty.',
};

/** Discovery's length, metres: the 2001 novel's "almost 400 feet". */
export const DISCOVERY_LENGTH_M = 121.92;

const DISCOVERY: FictionShipRecord = {
  id: 'discovery',
  name: 'Discovery',
  aliases: ['Discovery One', 'USSC Discovery One', 'XD-1', 'Discovery 1'],
  work: SPACE_ODYSSEY_2001,
  kind: 'ship',
  anchorLine: 'Adrift beside Big Brother at the Jupiter–Io L1 point, as in 2010',
  position: 'canon',
  look: { kind: 'ship', design: 'discovery' },
  lengthM: { value: DISCOVERY_LENGTH_M, source: NOVEL_2001, basis: '“almost 400 feet”' },
  placement: {
    kind: 'lagrange',
    planet: 'jupiter',
    moon: 'io',
    point: 1,
    aheadKm: invented(
      10,
      'Canon silent on the distance: 2010 has it adrift by the monolith; 10 km ahead of it along Io’s motion, Big Brother behind it in view.',
    ),
  },
  facts: [
    { label: 'Sphere', value: { value: '40 ft across', source: NOVEL_2001 } },
    { label: 'Crew', value: { value: 'Bowman, Poole, three asleep; HAL 9000', source: FILM_2001 } },
    { label: 'In 2010', value: { value: 'adrift by Big Brother, between Jupiter and Io', source: NOVEL_2010 } },
    { label: 'Length in 2010 (film)', value: { silent: true }, note: '800 ft is often quoted from it, unsourced: not used' },
  ],
  realityCheck:
    'Nothing like it has flown to Jupiter with people aboard; the robotic Galileo, Juno and Europa Clipper took six years or so each. Left near Io, it would sit in Jupiter’s radiation belts, which kill electronics in weeks.',
};

export const CLARKE_SHIPS: readonly FictionShipRecord[] = [TMA_1, BIG_BROTHER, DISCOVERY, RAMA];
