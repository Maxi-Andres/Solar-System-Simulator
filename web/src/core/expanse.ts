import type { CanonSource, FictionRecord, FictionShipRecord, FictionValue, FictionWork } from './fiction.ts';
import { idSeed, seededRandom } from './seeded.ts';

/**
 * The Expanse's Solar System (Phase F), as James S. A. Corey's novels and the series made from them
 * put it: Ceres Station, the real Ceres hollowed and spun; and the Ring, the gate the protomolecule
 * builds out of Venus and stops beyond Uranus.
 *
 * **What is the work's and what is not.** The novels' own wording was read only as readers' ebook
 * highlights reproduce it (Goodreads): quoted at second hand, so shown unverified until read in print,
 * as Clarke's are (clarke.ts). Their other numbers -- Ceres's six million people, the Ring's thousand
 * kilometres and two AU beyond Uranus's orbit, the slow zone's -- come from plot summaries and fan
 * wikis that do not cite a page, and are shown unverified too. Syfy's own pages for the series are
 * read at the source. The Ring's direction from the Sun is invented, seeded from its id; and Ceres
 * is drawn as it is, not spun to the novel's gravity: said so in its panel.
 *
 * Types only from fiction.ts, which gathers these records: no import cycle.
 */

const LEVIATHAN_WAKES: FictionWork = { title: 'Leviathan Wakes', creator: 'James S. A. Corey', year: 2011, medium: 'novel', series: 'The Expanse' };
const ABADDONS_GATE: FictionWork = { title: 'Abaddon’s Gate', creator: 'James S. A. Corey', year: 2013, medium: 'novel', series: 'The Expanse' };

/** The novel's own words, as readers' ebook highlights reproduce them. */
const LW_QUOTED: CanonSource = {
  short: 'Leviathan Wakes, ch. 2',
  full: 'James S. A. Corey, Leviathan Wakes (Orbit, 2011), chapter 2 (Miller), its wording as readers’ ebook highlights on Goodreads reproduce it',
  unverified: true,
};
const LW_SECONDARY: CanonSource = {
  short: 'Leviathan Wakes, 2011',
  full: 'James S. A. Corey, Leviathan Wakes (Orbit, 2011), as plot summaries and fan wikis give it, no page cited',
  unverified: true,
};
const AG_QUOTED: CanonSource = {
  short: 'Abaddon’s Gate, 2013',
  full: 'James S. A. Corey, Abaddon’s Gate (Orbit, 2013), its wording as readers’ ebook highlights on Goodreads reproduce it',
  unverified: true,
};
const AG_SECONDARY: CanonSource = {
  short: 'Abaddon’s Gate, 2013',
  full: 'James S. A. Corey, Abaddon’s Gate (Orbit, 2013), as Wikipedia’s plot summary and fan wikis give it, no page cited',
  unverified: true,
};
const CALIBANS_WAR_SECONDARY: CanonSource = {
  short: 'Caliban’s War, 2012',
  full: 'James S. A. Corey, Caliban’s War (Orbit, 2012), its epilogue, as plot summaries give it',
  unverified: true,
};
const CIBOLA_BURN_SECONDARY: CanonSource = {
  short: 'Cibola Burn, 2014',
  full: 'James S. A. Corey, Cibola Burn (Orbit, 2014) and the later novels, as fan wikis give it, no page cited',
  unverified: true,
};
const SYFY_SCIENCE_S1E2: CanonSource = {
  short: 'Syfy, S1E2',
  full: 'Syfy, “The Science of The Expanse”, season 1 episode 2 (syfy.com)',
};

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

// --- Ceres Station -------------------------------------------------------------------------------

/** Ceres's mean radius, km (Park et al. 2019, from Dawn): where 0.3 g of spin is worked out at. */
const CERES_RADIUS_KM = 470;
const G_M_S2 = 9.806_65;
/** The turn that gives 0.3 g at that radius, minutes: ω²r = 0.3 g. */
export const CERES_SPUN_TURN_MIN = (2 * Math.PI) / Math.sqrt((0.3 * G_M_S2) / (CERES_RADIUS_KM * 1000)) / 60;

/**
 * Ceres Station: the real Ceres, hollowed and spun -- an overlay, its orbit, size, spin and surface
 * the real body's, drawn as it is (FictionLook 'real'); the fiction adds its name, its panel and its
 * page.
 */
const CERES_STATION: FictionRecord = {
  id: 'ceres-station',
  name: 'Ceres Station',
  aliases: [],
  work: LEVIATHAN_WAKES,
  kind: 'planet',
  anchor: { kind: 'overlay', body: 'ceres' },
  anchorLine: 'The real Ceres, hollowed and spun',
  position: 'canon',
  look: { kind: 'real' },
  radiusKm: { silent: true },
  massEarth: { silent: true },
  orbit: {
    semiMajorAxisKm: { silent: true },
    eccentricity: { silent: true },
    inclinationDeg: { silent: true },
    nodeDeg: { silent: true },
  },
  facts: [
    { label: 'Gravity', value: { value: 0.3, source: LW_QUOTED }, unit: 'g', note: 'by its spin; Ceres’s own is 0.03 g' },
    { label: 'Spun up by', value: { value: 'Tycho Manufacturing, over half a generation', source: LW_QUOTED } },
    { label: 'Spun by', value: { value: 'engines at its poles', source: SYFY_SCIENCE_S1E2 }, note: 'the series' },
    {
      label: 'Turns once in',
      value: invented(
        `${Math.round(CERES_SPUN_TURN_MIN)} min`,
        'Worked out: the turn that gives 0.3 g at its surface, 470 km out; the canon gives none. Drawn at its real 9.07 h.',
      ),
    },
    { label: 'People', value: { value: 'some 6 million, and a million passing', source: LW_SECONDARY } },
    { label: 'Day', value: { value: '24 h of light, kept by the station', source: LW_QUOTED } },
  ],
  realityCheck:
    'Ceres is real: 939 km across, a third of the Belt’s mass, rich in ice. Turned once in 42 minutes it would fly apart -- anything quicker than about 2¼ hours throws its own rock off -- so the station would have to hold it together.',
};

export const EXPANSE_OVERLAYS: readonly FictionRecord[] = [CERES_STATION];

// --- The Ring ------------------------------------------------------------------------------------

/** The Ring's diameter, metres: a thousand kilometres. */
export const RING_GATE_DIAMETER_M = 1_000_000;
/** Uranus's mean distance from the Sun, AU (JPL's approximate elements): the Ring is two beyond. */
const URANUS_AU = 19.19;
/** Its band, along its axis and from inner face to outer, over its diameter: the drawing's. */
const RING_GATE_WIDTH = 0.015;
const RING_GATE_DEPTH = 0.012;

/** Its ecliptic longitude, seeded from its id: the canon says only how far out it stopped. */
const RING_LONGITUDE_DEG = Math.round(seededRandom(idSeed('the-ring'))() * 3600) / 10;

const THE_RING: FictionShipRecord = {
  id: 'the-ring',
  name: 'The Ring',
  aliases: ['Ring gate', 'Sol gate', 'Sol ring', 'the gate', 'slow zone'],
  work: ABADDONS_GATE,
  kind: 'ship',
  anchorLine: 'Beyond Uranus’s orbit, held still, as Abaddon’s Gate places it',
  position: 'canon',
  look: { kind: 'gate', widthOverDiameter: RING_GATE_WIDTH, depthOverDiameter: RING_GATE_DEPTH },
  lengthM: { value: RING_GATE_DIAMETER_M, source: AG_SECONDARY, basis: 'a thousand kilometres across' },
  placement: {
    kind: 'fixed',
    distanceAu: { value: URANUS_AU + 2, source: AG_SECONDARY, basis: 'two AU beyond Uranus’s orbit' },
    longitudeDeg: invented(RING_LONGITUDE_DEG, 'Canon silent on which way: seeded from its id.'),
    latitudeDeg: invented(0, 'Canon silent: in the ecliptic, the plane of Venus, out of which it flew.'),
  },
  facts: [
    { label: 'Is', value: { value: 'an artificially sustained Einstein–Rosen bridge', source: AG_QUOTED } },
    { label: 'Built', value: { value: 'by the protomolecule, out of Venus', source: CALIBANS_WAR_SECONDARY } },
    {
      label: 'Band',
      value: invented(
        `${Math.round(RING_GATE_WIDTH * 1000)} km wide, ${Math.round(RING_GATE_DEPTH * 1000)} km deep`,
        'Canon silent: drawn as a thin grey hoop, after the series.',
      ),
    },
    { label: 'Beyond it', value: { value: 'the slow zone, starless, about 1,000,000 km across', source: AG_SECONDARY } },
    { label: 'Speed limit', value: { value: '600 m/s, later a pitched ball’s', source: AG_SECONDARY } },
    { label: 'At the centre', value: { value: 'a station, a sphere about 5 km across', source: AG_SECONDARY } },
    { label: 'Gates', value: { value: '1,373, to other stars', source: CIBOLA_BURN_SECONDARY } },
  ],
  realityCheck:
    'Einstein–Rosen bridges are solutions of general relativity, but none stays open without matter of negative energy, which nobody has found. Held still 21 AU out, anything else would fall into the Sun in about 17 years.',
};

export const EXPANSE_SHIPS: readonly FictionShipRecord[] = [THE_RING];
