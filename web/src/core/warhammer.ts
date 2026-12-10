import type { CanonSource, FictionShipRecord, FictionValue, FictionWork } from './fiction.ts';

/**
 * Warhammer 40,000's ships in the Solar System (Phase F), as Games Workshop's setting puts them: the
 * Imperial Fists' battle barge and strike cruiser over Terra, which their chapter keeps; the Grey
 * Knights' Baleful Edict over Titan, where their fortress is; and at Mars, the Mechanicus's forge
 * world, a Mechanicus warship and an Imperial Navy frigate by the Ring of Iron, its yards.
 *
 * **What is the work's and what is not.**
 * - **Shown unverified:** what is known only as the Lexicanum, the setting's fan encyclopedia, gives it
 *   in search results -- a battle barge's length, the Ring of Iron about Mars's equator -- its
 *   footnotes not read.
 * - **Invented:** every orbit, and the lengths the books do not give. Each is said so in its panel.
 * - **The shapes:** players' shared models (models-source/warhammer/SOURCE.md), each used once but
 *   the barge's, which the Fists and the Grey Knights share -- not Games Workshop's own release.
 *   Painted here as the setting's art paints them.
 *
 * Types only from fiction.ts, which gathers these records: no import cycle.
 */

const WARHAMMER_40K: FictionWork = { title: 'Warhammer 40,000', creator: 'Games Workshop', year: 1987, medium: 'game' };

const LEXICANUM_BARGE: CanonSource = {
  short: 'Lexicanum, Battle Barge',
  full: 'Lexicanum, “Battle Barge”, as search results quote it',
  unverified: true,
};
const LEXICANUM_FISTS: CanonSource = {
  short: 'Lexicanum, Imperial Fists',
  full: 'Lexicanum, “Imperial Fists” and “Sol System”, as search results quote them',
  unverified: true,
};
const LEXICANUM_MARS: CanonSource = {
  short: 'Lexicanum, Mars',
  full: 'Lexicanum, “Mars”, as search results quote it',
  unverified: true,
};
const LEXICANUM_GREY_KNIGHTS: CanonSource = {
  short: 'Lexicanum, Grey Knights',
  full: 'Lexicanum, “Grey Knights”, “Baleful Edict” and “Titan”, as search results quote them',
  unverified: true,
};
const BFG: CanonSource = {
  short: 'Battlefleet Gothic, 1999',
  full: 'Games Workshop, Battlefleet Gothic (1999), the tabletop game of the setting’s fleets, its ship classes',
};

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

/** Where on a circle of `radiusKm`, `km` along it from the first ship: degrees. */
function along(km: number, radiusKm: number): number {
  return (km / radiusKm) * (180 / Math.PI);
}

// --- Over Terra ----------------------------------------------------------------------------------

/** The Imperial Fists' fleet's circle about Earth, km from its centre: nobody gives one. */
const TERRA_ORBIT_KM = 100_000;

const BATTLE_BARGE: FictionShipRecord = {
  id: 'imperial-fists-battle-barge',
  name: 'Imperial Fists battle barge',
  aliases: ['battle barge', 'Space Marine battle barge', 'Astartes battle barge'],
  work: WARHAMMER_40K,
  kind: 'ship',
  anchorLine: 'Over Terra, where the Imperial Fists keep watch',
  position: 'invented',
  look: { kind: 'ship', design: 'battle-barge' },
  lengthM: { value: 10_000, source: LEXICANUM_BARGE, basis: '“five to seven and a half miles”: about the middle' },
  station: {
    about: 'earth',
    real: true,
    mode: 'orbit',
    radiusKm: invented(TERRA_ORBIT_KM, 'Canon silent: a quarter of the way to the Moon, far above the planet’s own orbital defences.'),
    phaseDeg: invented(0, 'Canon silent.'),
  },
  facts: [
    { label: 'Is', value: { value: 'the largest warship of the Space Marines', source: LEXICANUM_BARGE } },
    { label: 'Carries', value: { value: 'up to three companies of Space Marines', source: LEXICANUM_BARGE } },
    { label: 'Chapter', value: { value: 'the Imperial Fists, Terra’s defenders', source: LEXICANUM_FISTS } },
    { label: 'Class, in the game', value: { value: 'battleship', source: BFG } },
  ],
  realityCheck:
    'Ten kilometres of ship is ninety times the ISS, the largest thing ever put in orbit (109 m); its mass, if built as a warship is, would be some billions of tonnes — more than everything humanity has launched into space, many million times over.',
};

const STRIKE_CRUISER: FictionShipRecord = {
  id: 'imperial-fists-strike-cruiser',
  name: 'Imperial Fists strike cruiser',
  aliases: ['strike cruiser', 'Space Marine strike cruiser', 'Astartes strike cruiser'],
  work: WARHAMMER_40K,
  kind: 'ship',
  anchorLine: 'Over Terra, beside the battle barge',
  position: 'invented',
  look: { kind: 'ship', design: 'strike-cruiser' },
  lengthM: invented(4_000, 'Canon silent here: about the size fan sources give it, two-fifths of the battle barge’s length, as the game’s models stand.'),
  station: {
    about: 'earth',
    real: true,
    mode: 'orbit',
    radiusKm: invented(TERRA_ORBIT_KM, 'On the battle barge’s circle.'),
    phaseDeg: invented(along(30, TERRA_ORBIT_KM), 'Canon silent: 30 km ahead of the battle barge, so each can be found.'),
  },
  facts: [
    { label: 'Is', value: { value: 'the Space Marines’ fast cruiser, for raids and boarding', source: LEXICANUM_BARGE } },
    { label: 'Chapter', value: { value: 'the Imperial Fists', source: LEXICANUM_FISTS } },
    { label: 'Class, in the game', value: { value: 'cruiser', source: BFG } },
  ],
  realityCheck: 'Four kilometres long: the largest ship ever built at sea, the Seawise Giant, was 458 m.',
};

// --- At Mars -------------------------------------------------------------------------------------

/** Mars's areostationary radius, km: where a ship keeps over one place on the equator. */
const RING_OF_IRON_KM = 20_428;

const OMNISSIAH: FictionShipRecord = {
  id: 'pride-of-the-omnissiah',
  name: 'Pride of the Omnissiah',
  aliases: ['Adeptus Mechanicus ship', 'Mechanicus ship', 'Omnissiah'],
  work: WARHAMMER_40K,
  kind: 'ship',
  anchorLine: 'At Mars, the Mechanicus’s forge world, by the Ring of Iron’s yards',
  position: 'invented',
  look: { kind: 'ship', design: 'omnissiah' },
  lengthM: invented(6_000, 'Canon silent: a ship of a player’s own design, given about a battleship’s length.'),
  station: {
    about: 'mars',
    real: true,
    mode: 'orbit',
    radiusKm: invented(
      RING_OF_IRON_KM,
      'The Ring of Iron, Mars’s shipyards, goes round the planet’s equator: drawn at its areostationary radius, its height not given.',
    ),
    phaseDeg: invented(0, 'Canon silent.'),
  },
  facts: [
    { label: 'Is', value: invented('a warship of the Adeptus Mechanicus, its name its modeller’s', 'A player’s own design, not one from the books.') },
    { label: 'Mars', value: { value: 'the Mechanicus’s forge world, the first of them', source: LEXICANUM_MARS } },
    { label: 'The Ring of Iron', value: { value: 'Mars’s orbital shipyards, the largest man-made structure in the galaxy', source: LEXICANUM_MARS } },
  ],
  realityCheck: 'Mars has no shipyard; the largest things ever put about it are a few orbiters a few metres across.',
};

const FIRESTORM: FictionShipRecord = {
  id: 'firestorm-frigate',
  name: 'Firestorm-class frigate',
  aliases: ['Firestorm', 'Firestorm frigate'],
  work: WARHAMMER_40K,
  kind: 'ship',
  anchorLine: 'At Mars, behind the Mechanicus’s ship',
  position: 'invented',
  look: { kind: 'ship', design: 'firestorm' },
  lengthM: invented(1_500, 'Canon silent here: about the size fan sources give the Imperial Navy’s escorts.'),
  station: {
    about: 'mars',
    real: true,
    mode: 'orbit',
    radiusKm: invented(RING_OF_IRON_KM, 'On the Mechanicus ship’s circle.'),
    phaseDeg: invented(along(-15, RING_OF_IRON_KM), 'Canon silent: 15 km behind the Mechanicus’s ship, so each can be found.'),
  },
  facts: [
    { label: 'Is', value: { value: 'an escort, a frigate with a lance in its prow', source: BFG } },
    { label: 'Built at', value: { value: 'the Ring of Iron', source: LEXICANUM_MARS } },
  ],
  realityCheck: 'A kilometre and a half: three times the largest ship ever built at sea.',
};

// --- At Titan -----------------------------------------------------------------------------------

/** Where the Baleful Edict keeps above Titan, km from its centre: nobody gives one. */
const TITAN_ORBIT_KM = 10_000;

const BALEFUL_EDICT: FictionShipRecord = {
  id: 'baleful-edict',
  name: 'Baleful Edict',
  aliases: ['Grey Knights battle barge', 'Grey Knights'],
  work: WARHAMMER_40K,
  kind: 'ship',
  anchorLine: 'Over Titan, where the Grey Knights keep their fortress',
  position: 'invented',
  look: { kind: 'ship', design: 'baleful-edict' },
  lengthM: invented(10_000, 'Canon silent here: as the Imperial Fists’ battle barge.'),
  station: {
    about: 'titan',
    real: true,
    mode: 'orbit',
    radiusKm: invented(TITAN_ORBIT_KM, 'Canon silent: four of Titan’s radii from its centre.'),
    phaseDeg: invented(0, 'Canon silent.'),
  },
  facts: [
    { label: 'Is', value: { value: 'the Grey Knights’ battle barge, their flagship', source: LEXICANUM_GREY_KNIGHTS } },
    { label: 'Chapter', value: { value: 'the Grey Knights, the Imperium’s daemon hunters', source: LEXICANUM_GREY_KNIGHTS } },
    { label: 'Their fortress', value: { value: 'on Titan, Saturn’s largest moon', source: LEXICANUM_GREY_KNIGHTS } },
    { label: 'Class, in the game', value: { value: 'battleship', source: BFG } },
  ],
  realityCheck: 'Titan has had one visitor, Huygens (2005), 2.7 m across, which landed and spoke for 72 minutes; Dragonfly is to follow in the 2030s.',
};

export const WARHAMMER_SHIPS: readonly FictionShipRecord[] = [
  BATTLE_BARGE,
  STRIKE_CRUISER,
  OMNISSIAH,
  FIRESTORM,
  BALEFUL_EDICT,
];
