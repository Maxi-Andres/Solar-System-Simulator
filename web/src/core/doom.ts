import type { CanonSource, FictionShipRecord, FictionValue, FictionWork } from './fiction.ts';

/**
 * Doom's Mars (Phase F), as id Software's Doom Eternal (2020) puts it: the BFG-10000, the orbital
 * defence cannon on Phobos the Slayer fires at Mars to open a way to its core.
 *
 * **What is the work's and what is not.**
 * - **The game itself:** its seventh mission, "Mars Core", sets the cannon on Phobos and has it
 *   fired at Mars.
 * - **Shown unverified:** that it stands in Stickney, on a UAC mining and relay outpost -- known only
 *   as DoomWiki gives it, from the game.
 * - **Invented:** its size, which way it faces, and where in Stickney. Each is said so in its panel.
 *
 * Types only from fiction.ts, which gathers these records: no import cycle.
 */

const DOOM_ETERNAL: FictionWork = { title: 'Doom Eternal', creator: 'id Software', year: 2020, medium: 'game' };

const MARS_CORE: CanonSource = {
  short: 'Doom Eternal, “Mars Core”',
  full: 'id Software, Doom Eternal (2020), its seventh mission, “Mars Core”',
};
const DOOMWIKI: CanonSource = {
  short: 'DoomWiki',
  full: 'DoomWiki, “BFG-10000 (Doom Eternal)” and “Mars Core”, from the game: no codex text quoted',
  unverified: true,
};

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

/** Stickney's centre, degrees, planetocentric, east positive (USGS Gazetteer of Planetary Nomenclature, feature 5707). */
const STICKNEY = { latitudeDeg: 1, longitudeDeg: -49 } as const;

/** The BFG-10000's length, metres: the game gives none. */
export const BFG_10000_LENGTH_M = 1_500;

const BFG_10000: FictionShipRecord = {
  id: 'bfg-10000',
  name: 'BFG-10000',
  aliases: ['BFG 10000', 'BFG10K', 'Phobos cannon', 'Mars Core'],
  work: DOOM_ETERNAL,
  kind: 'ship',
  anchorLine: 'On Phobos, in the crater Stickney, its barrel toward Mars',
  position: 'canon',
  look: { kind: 'ship', design: 'bfg-10000' },
  lengthM: invented(
    BFG_10000_LENGTH_M,
    'Canon silent: drawn 1.5 km from breech to muzzle, a sixth of Stickney’s 9 km, about as large as the game shows it in the crater.',
  ),
  placement: {
    kind: 'surface',
    body: 'phobos',
    latitudeDeg: invented(STICKNEY.latitudeDeg, 'In Stickney, as DoomWiki has it from the game; at the crater’s centre (USGS).'),
    longitudeDeg: invented(STICKNEY.longitudeDeg, 'Stickney’s centre (USGS), 49° west of the point that always faces Mars.'),
    headingDeg: invented(90, 'Canon silent: its barrel east, toward the face of Phobos that always looks at Mars, the world it is fired at.'),
  },
  facts: [
    { label: 'On', value: { value: 'Phobos', source: MARS_CORE } },
    { label: 'Fired at', value: { value: 'Mars, to open a way to its core', source: MARS_CORE } },
    { label: 'Where', value: { value: 'Stickney crater', source: DOOMWIKI } },
    { label: 'Built on', value: { value: 'a UAC mining and relay outpost', source: DOOMWIKI } },
    { label: 'Its power', value: { value: 'a BFG-9000 at its heart, which the Slayer takes', source: MARS_CORE } },
  ],
  realityCheck:
    'Stickney is real, 9 km across on a moon 27 km long. Phobos keeps one face to Mars, so a gun there would always have Mars in the same part of its sky; from Stickney, 49° round from that face, Mars stands about 40° above the eastern horizon, 42° across. Phobos orbits only 6,000 km above Mars, and is slowly falling toward it.',
};

export const DOOM_SHIPS: readonly FictionShipRecord[] = [BFG_10000];
