import { fictionEntry } from '../../core/fiction.ts';

/**
 * Which fictional things have an "about" page, without the pages (abouts.ts, read only by the
 * description page's own chunk): the panel only needs to know whether to offer one, and under
 * what name. Apart from the real descriptions (../ids.ts, ../index.ts) on purpose: fiction is
 * never mixed with data, there either.
 */

/**
 * The pages there are: one for each of Avatar's two worlds, one shared by the rest of Polyphemus'
 * family; Adrian's, the Hail Mary's, and one for both Petrova lines; Erid's, the Blip-A's and
 * Vulcan's.
 */
export type FictionAboutKey =
  | 'pandora'
  | 'polyphemus'
  | 'polyphemus-family'
  | 'adrian'
  | 'hail-mary'
  | 'petrova'
  | 'erid'
  | 'blip-a'
  | 'vulcan'
  | 'death-star'
  | 'death-star-ii'
  | 'yavin'
  | 'endor'
  | 'tatooine'
  | 'alderaan'
  | 'hoth'
  | 'dagobah'
  | 'bespin'
  | 'coruscant'
  | 'naboo'
  | 'mustafar'
  | 'kashyyyk'
  | 'millennium-falcon'
  | 'lv-426'
  | 'lv-223'
  | 'nostromo'
  | 'enterprise-kelvin'
  | 'tma-1'
  | 'big-brother'
  | 'rama'
  | 'interstellar-wormhole'
  | 'endurance'
  | 'discovery'
  | 'trisolaris'
  | 'arrakis'
  | 'caladan'
  | 'giedi-prime'
  | 'installation-04'
  | 'reach'
  | 'gargantua'
  | 'talos-i'
  | 'pytheas'
  | 'charon-relay'
  | 'themis'
  | 'gundam-sides'
  | 'solomon'
  | 'a-baoa-qu'
  | 'gundam-mobile-suits'
  | 'bfg-10000'
  | 'tau-volantis'
  | 'imperial-fists-battle-barge'
  | 'pride-of-the-omnissiah';
// The Expanse, left out for now (core/fiction.ts): | 'ceres-station' | 'the-ring'

/** The records with a page of their own, by the same name. */
const OWN_PAGES: ReadonlySet<string> = new Set([
  'pandora',
  'polyphemus',
  'adrian',
  'hail-mary',
  'erid',
  'blip-a',
  'vulcan',
  'death-star',
  'death-star-ii',
  'tatooine',
  'alderaan',
  'hoth',
  'dagobah',
  'bespin',
  'coruscant',
  'naboo',
  'mustafar',
  'kashyyyk',
  'millennium-falcon',
  'lv-426',
  'lv-223',
  'nostromo',
  'enterprise-kelvin',
  'tma-1',
  'big-brother',
  'rama',
  'interstellar-wormhole',
  'endurance',
  'discovery',
  'trisolaris',
  'arrakis',
  'caladan',
  'giedi-prime',
  'installation-04',
  'reach',
  'gargantua',
  // The Expanse, left out for now: 'ceres-station', 'the-ring',
  'talos-i',
  'pytheas',
  'charon-relay',
  'themis',
  'solomon',
  'a-baoa-qu',
  'bfg-10000',
  'tau-volantis',
  'imperial-fists-battle-barge',
  'pride-of-the-omnissiah',
]);

/** Systems with one page for the star and its worlds: Star Wars', Halo's; and ships that share one. */
const SYSTEM_PAGES: Readonly<Record<string, FictionAboutKey>> = {
  'yavin-star': 'yavin',
  'yavin-prime': 'yavin',
  'yavin-4': 'yavin',
  'endor-i': 'endor',
  'endor-ii': 'endor',
  endor: 'endor',
  'forest-moon-of-endor': 'endor',
  'tatoo-i': 'tatooine',
  'tatoo-ii': 'tatooine',
  'alderaan-sun': 'alderaan',
  'hoth-star': 'hoth',
  'bespin-sun': 'bespin',
  darlo: 'dagobah',
  'coruscant-prime': 'coruscant',
  'naboo-star': 'naboo',
  priate: 'mustafar',
  'kashyyyk-star': 'kashyyyk',
  calpamos: 'lv-426',
  'arrakis-first-moon': 'arrakis',
  'arrakis-second-moon': 'arrakis',
  'interstellar-ranger': 'endurance',
  'interstellar-lander': 'endurance',
  soell: 'installation-04',
  threshold: 'installation-04',
  basis: 'installation-04',
  turul: 'reach',
  csodaszarvas: 'reach',
  'brethren-moon': 'tau-volantis',
  'imperial-fists-strike-cruiser': 'imperial-fists-battle-barge',
  'firestorm-frigate': 'pride-of-the-omnissiah',
  miller: 'gargantua',
  mann: 'gargantua',
  edmunds: 'gargantua',
  'gundam-side-1': 'gundam-sides',
  'gundam-side-2': 'gundam-sides',
  'gundam-side-3': 'gundam-sides',
  'gundam-side-4': 'gundam-sides',
  'gundam-side-5': 'gundam-sides',
  'gundam-side-6': 'gundam-sides',
  'gundam-side-7': 'gundam-sides',
  'rx-78-2-gundam': 'gundam-mobile-suits',
  'zaku-ii': 'gundam-mobile-suits',
};

/** What each page is called on the way into it ("Read about …"). */
export const FICTION_ABOUT_NAMES: Readonly<Record<FictionAboutKey, string>> = {
  pandora: 'Pandora',
  polyphemus: 'Polyphemus',
  'polyphemus-family': 'Polyphemus’ moons',
  adrian: 'Adrian',
  'hail-mary': 'Hail Mary',
  petrova: 'Petrova line',
  erid: 'Erid',
  'blip-a': 'Blip-A',
  vulcan: 'Vulcan',
  'death-star': 'Death Star',
  'death-star-ii': 'Death Star II',
  yavin: 'Yavin system',
  endor: 'Endor system',
  tatooine: 'Tatooine',
  alderaan: 'Alderaan',
  hoth: 'Hoth',
  dagobah: 'Dagobah',
  bespin: 'Bespin',
  coruscant: 'Coruscant',
  naboo: 'Naboo',
  mustafar: 'Mustafar',
  kashyyyk: 'Kashyyyk',
  'millennium-falcon': 'the Millennium Falcon',
  'lv-426': 'LV-426',
  'lv-223': 'LV-223',
  nostromo: 'Nostromo',
  'enterprise-kelvin': 'USS Enterprise',
  'tma-1': 'TMA-1',
  'big-brother': 'Big Brother',
  rama: 'Rama',
  'interstellar-wormhole': 'the wormhole',
  endurance: 'the Endurance',
  discovery: 'Discovery',
  trisolaris: 'Trisolaris',
  arrakis: 'Arrakis',
  caladan: 'Caladan',
  'giedi-prime': 'Giedi Prime',
  'installation-04': 'Installation 04',
  reach: 'Reach',
  gargantua: 'Gargantua',
  // The Expanse, left out for now: 'ceres-station': 'Ceres Station', 'the-ring': 'the Ring',
  'talos-i': 'Talos I',
  pytheas: 'Pytheas',
  'charon-relay': 'the Charon Relay',
  themis: 'Themis',
  'gundam-sides': 'the Sides',
  solomon: 'Solomon',
  'a-baoa-qu': 'A Baoa Qu',
  'gundam-mobile-suits': 'the Gundam and the Zaku',
  'bfg-10000': 'the BFG-10000',
  'tau-volantis': 'Tau Volantis',
  'imperial-fists-battle-barge': 'the Space Marines in the Solar System',
  'pride-of-the-omnissiah': 'Mars, the Mechanicus’s forge world',
};

/**
 * The page a fictional record is read about on: its own, or, for Polyphemus' other moons and its
 * Trojans, the one they share; null for a record with none yet.
 */
export function fictionAboutKey(recordId: string): FictionAboutKey | null {
  if (OWN_PAGES.has(recordId)) return recordId as FictionAboutKey;
  const system = SYSTEM_PAGES[recordId];
  if (system !== undefined) return system;
  const entry = fictionEntry(recordId);
  if (entry === null || entry.kind === 'ship' || entry.kind === 'star') return null;
  if (entry.kind === 'line') return 'petrova';
  const anchor = entry.anchor;
  const of = anchor.kind === 'fiction' ? anchor.id : anchor.kind === 'lagrange' ? anchor.of : null;
  return of === 'polyphemus' ? 'polyphemus-family' : null;
}
