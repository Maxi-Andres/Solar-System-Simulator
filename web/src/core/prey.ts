import type { CanonSource, FictionShipRecord, FictionValue, FictionWork } from './fiction.ts';

/**
 * Prey's Moon (Phase F), as Arkane Studios' game (2017) and its Mooncrash (2018) put it: Talos I,
 * TranStar's station near the Moon, grown round the old US–Soviet Kletka; and Pytheas, TranStar's
 * base in a crater at a lunar pole.
 *
 * **What is the work's and what is not.**
 * - **Read at the source:** the publisher's own pages, Steam's and bethesda.net's. They give Talos I
 *   orbiting the Moon, its 720 metres (the infographic), its blueprint, and its owner.
 * - **The game's own text, read in the press's screenshots** (IGN's): the lobby exhibit's history and
 *   the in-game book that sets Pytheas in a crater at the lunar pole.
 * - **Shown unverified:** the loading screens and TranScribes, known only as the Prey wiki transcribes
 *   them.
 * - **Invented:** which Lagrange point Talos I sits at (a TranScribe names "the LaGrange point" and no
 *   number), and which pole and crater Pytheas is in. Each is said so in its panel.
 *
 * Types only from fiction.ts, which gathers these records: no import cycle.
 */

const PREY: FictionWork = { title: 'Prey', creator: 'Arkane Studios', year: 2017, medium: 'game' };
const MOONCRASH: FictionWork = { title: 'Prey: Mooncrash', creator: 'Arkane Studios', year: 2018, medium: 'game' };

const STEAM_PREY: CanonSource = {
  short: 'Prey, Steam page',
  full: 'Bethesda Softworks, Prey (2017), its Steam store page (app 480490), the publisher’s description',
};
const BETHESDA_TOUR: CanonSource = {
  short: 'Bethesda, 2017',
  full: 'bethesda.net, “Prey – Guided Tour of Talos I” (Gary Steinman, 19 April 2017): its infographic and its blueprint',
};
const BETHESDA_TRANSTAR: CanonSource = {
  short: 'Bethesda, 2016',
  full: 'bethesda.net, “Prey – The History of TranStar” (18 October 2016)',
};
const BETHESDA_NEO_DECO: CanonSource = {
  short: 'Bethesda, 2016',
  full: 'bethesda.net, “Talos I & the Neo-Deco Future” (8 September 2016)',
};
const LOBBY_EXHIBIT: CanonSource = {
  short: 'Prey, lobby exhibit',
  full: 'Prey (2017), the TranStar exhibit in Talos I’s lobby, as IGN’s screenshots show it (“These 11 Images Reveal More About Prey’s Alternate History”, 4 May 2017)',
};
const LOADING_SCREENS: CanonSource = {
  short: 'Prey, loading screens',
  full: 'Prey (2017), its loading screens and TranScribes, as the Prey wiki (Fandom) transcribes them, no page cited',
  unverified: true,
};
const PIONEERS_BOOK: CanonSource = {
  short: 'Mooncrash, in-game book',
  full: 'Prey: Mooncrash (2018), the in-game book “Pioneers of Space Industry” (Thaylen Cross), chapter 11, as IGN’s screenshots show it',
};
const STEAM_MOONCRASH: CanonSource = {
  short: 'Mooncrash, Steam page',
  full: 'Bethesda Softworks, Prey: Mooncrash (2018), its Steam store page (app 865670)',
};

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

// --- Talos I ---------------------------------------------------------------------------------------

/** Talos I's length, metres: Bethesda's infographic, beside the ISS's 109. */
export const TALOS_I_LENGTH_M = 720;

const TALOS_I: FictionShipRecord = {
  id: 'talos-i',
  name: 'Talos I',
  aliases: ['Talos 1', 'Talos One', 'Kletka', 'TranStar station'],
  work: PREY,
  kind: 'ship',
  anchorLine: 'Near the Moon, at the Earth–Moon L1 point: the game says only that it orbits the Moon',
  position: 'invented',
  look: { kind: 'ship', design: 'talos-i' },
  lengthM: { value: TALOS_I_LENGTH_M, source: BETHESDA_TOUR, basis: 'the infographic’s “720 meters”' },
  placement: {
    kind: 'lagrange',
    planet: 'earth',
    moon: 'moon',
    point: 1,
    aheadKm: invented(
      -15_000,
      'Gundam’s Side 5 is drawn at the L1 point itself: Talos I 15,000 km behind it along the Moon’s motion, so each can be found.',
    ),
  },
  facts: [
    { label: 'Orbits', value: { value: 'the Moon', source: STEAM_PREY } },
    {
      label: 'At',
      value: invented(
        'the Earth–Moon L1 point',
        'A TranScribe has it drift at “the LaGrange point”, naming none. L1 is chosen: Earth shows through its lobby’s windows, as the publisher’s pictures show it, and from L2 the Moon would hide it.',
      ),
    },
    { label: 'Owner', value: { value: 'the TranStar Corporation', source: BETHESDA_TRANSTAR } },
    { label: 'Blueprint', value: { value: '921 × 505 × 326 m', source: BETHESDA_TOUR }, note: 'its sheet also says “DO NOT SCALE”: drawn at the infographic’s 720 m' },
    { label: 'Grew from', value: { value: 'Kletka, a US–Soviet station of 1963', source: LOBBY_EXHIBIT } },
    { label: 'Its core', value: { value: 'Kletka’s unit, 23 m across and 40 m long', source: BETHESDA_TOUR } },
    { label: 'In full use', value: { value: '2030', source: LOBBY_EXHIBIT } },
    { label: 'The game', value: { value: 'March 2032', source: BETHESDA_NEO_DECO }, note: 'the story’s own dates run to 2035' },
    { label: 'Crew', value: { value: 'hundreds', source: LOADING_SCREENS } },
  ],
  realityCheck:
    'The largest thing built in space is the ISS, 109 m across; Talos I would be nearly seven times longer. The Earth–Moon L1 point is real but unstable: a station there drifts off within weeks unless it fires its engines, as spacecraft in halo orbits about such points do.',
};

// --- Pytheas ---------------------------------------------------------------------------------------

/** Shackleton crater's centre (USGS Gazetteer of Planetary Nomenclature): mostly in permanent shadow. */
const SHACKLETON_LAT = -89.67;
const SHACKLETON_LON = 129.78;

const PYTHEAS: FictionShipRecord = {
  id: 'pytheas',
  name: 'Pytheas',
  aliases: ['Pytheas Labs', 'Pytheas moon base', 'MoonWorks', 'Mooncrash'],
  work: MOONCRASH,
  kind: 'ship',
  anchorLine: 'In a crater at the Moon’s pole, as Mooncrash puts it: here Shackleton, at the south pole',
  position: 'invented',
  look: { kind: 'pyramid' },
  lengthM: invented(40, 'Canon silent: Pytheas Labs drawn 40 m high, a building of the base, as the game shows it.'),
  placement: {
    kind: 'surface',
    body: 'moon',
    latitudeDeg: invented(SHACKLETON_LAT, 'The game says “a crater on the Lunar pole”, naming neither: Shackleton’s centre, at the south pole, in permanent shadow.'),
    longitudeDeg: invented(SHACKLETON_LON, 'Shackleton crater’s centre (USGS).'),
    headingDeg: invented(0, 'Canon silent: a face to the north.'),
  },
  facts: [
    { label: 'Where', value: { value: 'deep in a crater at the lunar pole', source: PIONEERS_BOOK } },
    { label: 'Mines', value: { value: 'helium-3, hydrogen and platinum', source: PIONEERS_BOOK } },
    { label: 'Is', value: { value: 'a secret TranStar moon base', source: STEAM_MOONCRASH } },
  ],
  realityCheck:
    'Shackleton is real, 21 km across and 4.2 km deep, its floor in permanent shadow, where ice is thought to lie; NASA’s Artemis plans its landings near the south pole for that ice. Helium-3 is in the Moon’s soil, a few parts per billion, brought by the solar wind.',
};

export const PREY_SHIPS: readonly FictionShipRecord[] = [TALOS_I, PYTHEAS];
