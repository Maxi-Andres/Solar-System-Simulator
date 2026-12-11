import type { BodyId } from '@sss/tools/types';

import type { FictionLook, WorldPalette } from './fictionLook.ts';
import { normalizeName } from './normalizeName.ts';
import { idSeed, seededRandom } from './seeded.ts';
import { ALIEN_SHIPS, ALIEN_WORLDS, ZETA_RETICULI_ANCHOR } from './alien.ts';
import { CLARKE_SHIPS } from './clarke.ts';
import { CANOPUS_ANCHOR, DELTA_PAVONIS_ANCHOR, DUNE_WORLDS, OPHIUCHI_36_ANCHOR } from './dune.ts';
// The Expanse (expanse.ts: Ceres Station, the Ring) is left out for now (Maxi, 2026-12-07): its
// records, pages and photos are kept, unregistered -- put these back to show them.
// import { EXPANSE_OVERLAYS, EXPANSE_SHIPS } from './expanse.ts';
import { HALO_SHIPS, HALO_STARS, HALO_WORLDS } from './halo.ts';
import { INTERSTELLAR_SHIPS, INTERSTELLAR_STARS, INTERSTELLAR_WORLDS } from './interstellar.ts';
import { ARCTURUS_ANCHOR, MASS_EFFECT_OVERLAYS, MASS_EFFECT_WORLDS } from './massEffect.ts';
import { PREY_SHIPS } from './prey.ts';
import { DOOM_SHIPS } from './doom.ts';
import { DEAD_SPACE_SHIPS, DEAD_SPACE_WORLDS, HR_8799_ANCHOR } from './deadSpace.ts';
import { WARHAMMER_SHIPS } from './warhammer.ts';
import { GUNDAM_SHIPS } from './gundam.ts';
import { STAR_TREK_KELVIN_SHIPS } from './starTrekKelvin.ts';
import { THREE_BODY_WORLDS } from './threeBody.ts';
import { STAR_WARS_GALAXY, STAR_WARS_STARS, STAR_WARS_STATIONS, STAR_WARS_WORLDS } from './starWars.ts';

/**
 * Fiction (Phase F): worlds and things from novels and films, placed where their canon puts
 * them among the real ones -- Pandora about a gas giant of the real α Centauri A.
 *
 * **Fiction is never mixed with data.** Everything here is its own layer, off by default
 * (state/store.ts); its own colour and marker, which nothing real uses; a FICTION tag on its
 * label, its search result and its panel; its own section of the About, apart from the
 * sources. No fictional body is in a real catalogue's list, count or statistics: the
 * planetary systems (planetarySystems.ts), Alpha Centauri A's planets (alphaCenAPlanets.ts)
 * and the Exoplanet Archive never see one. They are bodies in the store only, so the frame
 * tree, the labels and the camera take them as they take any other.
 *
 * **Every number says where it is from** (FictionValue): the canon, with its source; or
 * invented here, with why -- a stand-in while the canon is still being read, or a value the
 * canon never gives and a sphere still needs. A value the work leaves out and nothing needs
 * is "canon silent". Filling in what the research finds is a change to the records below and
 * nothing else.
 *
 * Kept free of three.js and of the store, as the other data modules are: the scene places
 * these (fictionBodies.ts) and draws them (scene/fiction/).
 */

/** The colour of everything fictional: marker, orbit line, label tag. Nothing real is magenta. */
export const FICTION_COLOR = '#ff5fd2';

/** The Fiction layer among the visible kinds (App.tsx LAYER_KINDS, floatingOrigin.ts isShown). */
export const FICTION_LAYER = 'fiction';

/**
 * Why a stand-in is there: the research into the canon's numbers is not in yet. A record that
 * uses one marks it TODO(fiction-research), to be replaced by the canon's value or by an
 * invention the canon leaves room for. None does now.
 */
export const PENDING_RESEARCH = 'Stand-in until the canon is read.';

/** Invented for good, not pending: the canon is read, and silent on it. */
export function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

/** A stand-in pending the research: drawn, and shown as such. */
export function standIn<T>(value: T, why: string = PENDING_RESEARCH): FictionValue<T> {
  return { value, invented: true, why, pending: true };
}

/**
 * Where a canon value is from: short for the panel, in full for the record and its tooltip.
 * `unverified` for a source only known at second hand -- a licensed game's in-game text, as a
 * fan wiki quotes it -- shown as such wherever the value is.
 */
export interface CanonSource {
  readonly short: string;
  readonly full: string;
  readonly unverified?: true;
}

/**
 * One number of a fictional thing, and where it is from:
 * - from the canon, with its source -- and, where the canon gives a comparison rather than a
 *   figure ("comparable in size to Neptune"), the `basis` the figure is read from;
 * - invented here, with why (`pending` while the canon is still being read);
 * - canon silent: the work does not give it, and nothing needs it drawn.
 */
export type FictionValue<T = number> =
  | { readonly value: T; readonly source: CanonSource; readonly basis?: string }
  | { readonly value: T; readonly invented: true; readonly why: string; readonly pending?: true }
  | { readonly silent: true };



/** The value to draw with, or null where the canon is silent and nothing was invented. */
export function valueOf<T>(value: FictionValue<T>): T | null {
  return 'silent' in value ? null : value.value;
}

/**
 * How a value is shown beside it: its source, short, or which kind of invention it is; and the
 * longer line for its tooltip -- the full source, or why it was invented.
 */
export function valueNote(value: FictionValue<unknown>): {
  readonly text: string;
  readonly kind: 'canon' | 'unverified' | 'standIn' | 'invented' | 'silent';
  readonly detail: string;
} {
  if ('silent' in value) return { text: 'canon silent', kind: 'silent', detail: 'The work does not give it.' };
  if ('source' in value) {
    const text = value.basis === undefined ? value.source.short : `${value.basis} · ${value.source.short}`;
    return value.source.unverified === true
      ? { text: `${text} · unverified`, kind: 'unverified', detail: `${value.source.full} (unverified)` }
      : { text, kind: 'canon', detail: value.source.full };
  }
  return value.pending === true
    ? { text: 'stand-in · research pending', kind: 'standIn', detail: value.why }
    : { text: 'invented · canon silent', kind: 'invented', detail: value.why };
}

/** The work a fictional thing is from. */
export interface FictionWork {
  readonly title: string;
  readonly creator: string;
  readonly year: number;
  readonly medium: 'film' | 'novel' | 'series' | 'book' | 'game';
  /** The series of works it is one of, where its title does not say so: "The Expanse". */
  readonly series?: string;
}

/**
 * The real thing a fictional one is placed by, or another fictional one it belongs to. Each kind
 * is resolved to a body by fictionBodies.ts (resolveAnchor); a new kind of anchor -- a catalogue
 * star made a body (starBodies.ts), a Solar System body, a Lagrange point -- is a case there.
 */
export type FictionAnchor =
  /** One of Alpha Centauri's stars, bodies from the start (alphaCenBodies.ts). */
  | { readonly kind: 'alphaCen'; readonly member: 'A' | 'B' }
  /** Another fictional object, by its id: a moon's planet. */
  | { readonly kind: 'fiction'; readonly id: string }
  /**
   * A Lagrange point of another fictional object about its star (lagrange.ts): a Trojan, on
   * that object's orbit 60 degrees ahead (L4) or behind (L5).
   */
  | { readonly kind: 'lagrange'; readonly of: string; readonly point: 4 | 5 }
  /**
   * A catalogue star, by a designation it carries ("HIP 19849"): made a body, pinned, once the
   * Fiction layer is on (fictionBodies.ts ensureFictionStars) -- 40 Eridani A, which is no body
   * from the start as Alpha Centauri's stars are. FICTION_ANCHOR_STARS lists each, with its mass.
   */
  | { readonly kind: 'star'; readonly designation: string }
  /**
   * A star of a multiple other than the one its catalogue point is (multipleStars.ts), by the
   * system's id and its key: 36 Ophiuchi B, Giedi Prime's, a body on its orbit about A once the
   * system is one -- its catalogue star listed among FICTION_ANCHOR_STARS so it is.
   */
  | { readonly kind: 'starMember'; readonly system: string; readonly key: string }
  /**
   * A real body the fiction says is this world -- Adrian is τ Ceti e -- drawn over it rather than
   * beside it (FICTION_OVERLAYS): with the Fiction layer on, the body's label, look and panel add
   * the fiction; off, nothing of the body changes. No body of its own, and the real data untouched.
   */
  | { readonly kind: 'overlay'; readonly body: BodyId }
  /**
   * A star of the fiction's own (FictionStarRecord), by its id: Yavin's sun, in a galaxy the canon
   * never relates to ours -- placed by starWars.ts, made a body with the Fiction layer.
   */
  | { readonly kind: 'fictionStar'; readonly id: string };

/**
 * Where a fictional thing goes round its anchor: the elements exoplanets.ts draws a real planet
 * by, on the sky's axes at its star (inclination and node as a visual binary's), periastron at
 * J2000 -- the convention there for a phase nobody measured.
 */
export interface FictionOrbit {
  readonly semiMajorAxisKm: FictionValue;
  readonly eccentricity: FictionValue;
  readonly inclinationDeg: FictionValue;
  readonly nodeDeg: FictionValue;
  /** Absent: from Kepler's third law, with the two masses (fictionBodies.ts). */
  readonly periodDays?: FictionValue;
  /** Where along the orbit at J2000, degrees of mean anomaly; absent, at periastron. */
  readonly meanAnomalyDeg?: FictionValue;
  /**
   * Drawn at the distance the period gives about the star's measured mass, not at the record's
   * own: where the canon gives both and they imply another mass for a real star (Erid's 0.224 AU
   * and 42.245 days, 0.84 suns against 40 Eridani A's 0.78). The orbit line, redrawn from the
   * state with the star's mass (SolarSystem.tsx), then runs through the planet. The panel says so.
   */
  readonly drawnFromPeriod?: true;
}

/** A fact the panel lists besides size and orbit: a day's length, a gravity, an air. */
export interface FictionFact {
  readonly label: string;
  readonly value: FictionValue<number | string>;
  readonly unit?: string;
  /** A line under it: where the canon disagrees with itself, say. */
  readonly note?: string;
}

/** What every fictional thing has, a world, a ship or a line. */
export interface FictionBase {
  /** Unique among all of fiction's entries; a body's id is fictionBodyId(id). */
  readonly id: string;
  readonly name: string;
  /** Other names it is found by. */
  readonly aliases: readonly string[];
  readonly work: FictionWork;
  /** The anchor, said in a line: "Orbits the real α Centauri A". */
  readonly anchorLine: string;
  /** See FictionRecord. */
  readonly position: 'canon' | 'invented';
  readonly facts: readonly FictionFact[];
  /** One line: what is real about the anchor, and what is not. */
  readonly realityCheck: string;
}

export interface FictionRecord extends FictionBase {
  /**
   * What a world is in its system, as the scene draws it: a planet about a star, a moon about a
   * planet, a Trojan at a planet's L4 or L5 (its orbit then the planet's).
   */
  readonly kind: 'planet' | 'moon' | 'trojan';
  readonly anchor: FictionAnchor;
  /** The anchor, said in a line: "Orbits the real α Centauri A". */
  readonly anchorLine: string;
  /**
   * 'canon' where the work places it (by its anchor); 'invented' where it gives no place and
   * one is made up here, seeded from its id (inventedOrbit) -- fixed between sessions, and the
   * label and panel say so. No record uses it yet.
   */
  readonly position: 'canon' | 'invented';
  readonly look: FictionLook;
  readonly radiusKm: FictionValue;
  readonly massEarth: FictionValue;
  readonly orbit: FictionOrbit;
  readonly facts: readonly FictionFact[];
  /** One line: what is real about the anchor, and what is not. */
  readonly realityCheck: string;
}

/**
 * A star of the fiction's own: one the canon names and no catalogue has -- because its galaxy is
 * not ours (starWars.ts), or because the canon never says where in ours it is (Halo's Soell). Made
 * a body with the Fiction layer -- a star like any other, its disc of its radius in its
 * temperature's colour -- at its square of the canon's map, laid on a real galaxy, or near the real
 * star the canon puts it near.
 */
export interface FictionStarRecord extends FictionBase {
  readonly kind: 'star';
  /** Its square on the canon's map of its galaxy ("P-6"): in a galaxy not ours. */
  readonly mapSquare?: FictionValue<string>;
  /**
   * In ours, near a real star (a catalogue star made a body, by a designation it carries): held
   * that far from it, in a direction seeded from its id (fictionBodies.ts fictionStarPositionKm).
   */
  readonly near?: { readonly designation: string; readonly name: string; readonly distanceLy: FictionValue };
  readonly temperatureK: FictionValue;
  readonly radiusSun: FictionValue;
  readonly massSun: FictionValue;
  /**
   * Where in its square, light years east and north of its middle: for a system that shares its
   * square with another (Hoth and Bespin), so the two are not one point.
   */
  readonly withinSquare?: { readonly eastLy: FictionValue; readonly northLy: FictionValue };
  /** A companion: held this far from the star it is with, its own slow orbit not drawn. */
  readonly companionOf?: { readonly id: string; readonly separationAu: FictionValue };
  /**
   * In another galaxy, at its centre: a real one of Laniakea's catalogue, picked by a rule and a seed
   * (interstellar.ts, Gargantua's), held there -- its position the record's own, parsecs, scene frame.
   */
  readonly galaxyCentre?: {
    readonly name: string;
    readonly pgc: number;
    readonly positionPc: { readonly x: number; readonly y: number; readonly z: number };
    readonly why: string;
  };
  /**
   * A black hole, not a star (Interstellar's Gargantua): a body of kind 'black-hole' of its mass
   * (blackHoles.ts), drawn as its shadow with its accretion disc about it (scene/AccretionDisc.tsx),
   * from `innerRs` to `outerRs` horizons out -- Schwarzschild radii -- in the plane of the orbit of
   * the world `planeOf`. Its temperatureK is then its disc's, its radiusSun its horizon's.
   */
  readonly blackHole?: {
    readonly discInnerRs: FictionValue;
    readonly discOuterRs: FictionValue;
    readonly planeOf: string;
  };
}

const AVATAR: FictionWork = { title: 'Avatar', creator: 'James Cameron', year: 2009, medium: 'film' };

/**
 * Avatar's sources. The films give no numbers: they are the official companion book's, its one
 * table; Pandorapedia, the official site, for what the book does not say. Baxter's is a licensed
 * commentary, not canon of its own: used only for Pandora's place among the moons. Fan wikis'
 * figures (Polyphemus at 1.2 AU, Jupiter-sized; Pandora's air by the percent) are not used.
 */
const CONFIDENTIAL_REPORT: CanonSource = {
  short: 'Confidential Report, 2009',
  full:
    'Maria Wilhelm & Dirk Mathison, Avatar: A Confidential Report on the Biological and Social History of Pandora ' +
    '(HarperCollins/It Books, 2009), ch. 1, Pandora fact table',
};
const PANDORAPEDIA_PANDORA: CanonSource = {
  short: 'Pandorapedia',
  full: 'Pandorapedia, “Pandora”, avatar.com/pandorapedia/pandora',
};
const PANDORAPEDIA_POLYPHEMUS: CanonSource = {
  short: 'Pandorapedia',
  full: 'Pandorapedia, “Polyphemus”, avatar.com/pandorapedia/polyphemus',
};
const MOONS_OF_POLYPHEMUS: CanonSource = {
  short: 'Pandorapedia; Baxter, 2012',
  full:
    'Pandorapedia, “Polyphemus”, avatar.com/pandorapedia/polyphemus (fourteen moons); Stephen Baxter, ' +
    'The Science of Avatar (Orion, 2012), c. p. 89 (Pandora the fifth)',
};
const FILM_OPENING: CanonSource = {
  short: 'Avatar, 2009',
  full: 'Avatar (James Cameron, 2009), opening scene: Jake told the length of the trip on waking from cryosleep',
};

/**
 * The plane of Alpha Centauri A's fictional worlds: the plane of A and B's own orbit about each
 * other (alphaCentauri.ts AB_ORBIT, Kervella et al. 2016), on the sky. A world far inside the
 * pair's orbit in its plane is the configuration that stays stable longest; the canon gives none.
 */
const AB_PLANE = {
  inclinationDeg: invented(79.32, 'Canon silent: in A and B’s own orbital plane.'),
  nodeDeg: invented(205.064, 'Canon silent: in A and B’s own orbital plane.'),
} as const;

/** Neptune's equatorial radius, km, and mass, Earths (IAU 2015; JPL). */
const NEPTUNE_RADIUS_KM = 24_622;
const NEPTUNE_MASS_EARTH = 17.15;

/**
 * Polyphemus' orbit about A, which its Trojans share. A's luminosity is 1.5 Suns', so Earth's
 * sunlight falls at 1.23 AU.
 */
const POLYPHEMUS_ORBIT: FictionOrbit = {
  semiMajorAxisKm: invented(
    1.23 * 149_597_870.7,
    'Where α Cen A gives Earth’s sunlight; the canon says only comparable to Earth’s distance.',
  ),
  eccentricity: invented(0, 'Canon silent.'),
  ...AB_PLANE,
};

const POLYPHEMUS: FictionRecord = {
  id: 'polyphemus',
  name: 'Polyphemus',
  aliases: ['Naranawm'],
  work: AVATAR,
  kind: 'planet',
  anchor: { kind: 'alphaCen', member: 'A' },
  anchorLine: 'Orbits the real α Centauri A',
  position: 'canon',
  // Blue and cyan bands, and the storm its Na'vi name ("great eye") is for; no rings, as the
  // films show none.
  look: { kind: 'world', palette: 'banded-giant', seed: 1, tint: [0.32, 0.55, 0.85] },
  // No figure in the canon: "comparable in size to Neptune", read as Neptune's radius.
  radiusKm: { value: NEPTUNE_RADIUS_KM, source: PANDORAPEDIA_POLYPHEMUS, basis: 'as Neptune' },
  massEarth: invented(NEPTUNE_MASS_EARTH, 'Canon gives none; taken from its Neptune-like size.'),
  orbit: POLYPHEMUS_ORBIT,
  facts: [
    { label: 'Moons', value: { value: '14, Pandora the 5th', source: MOONS_OF_POLYPHEMUS } },
    { label: 'Na’vi name', value: { value: 'Naranawm, “great eye”', source: PANDORAPEDIA_POLYPHEMUS } },
  ],
  realityCheck:
    'A giant at about 1.2 AU from α Cen A is allowed; JWST saw a candidate Saturn-mass planet there in 2024, ' +
    'not yet confirmed (Beichman et al. 2025).',
};

const PANDORA: FictionRecord = {
  id: 'pandora',
  name: 'Pandora',
  aliases: ['Polyphemus V'],
  work: AVATAR,
  kind: 'moon',
  anchor: { kind: 'fiction', id: 'polyphemus' },
  anchorLine: 'Orbits Polyphemus, about the real α Centauri A',
  position: 'canon',
  look: { kind: 'world', palette: 'jungle-moon', seed: 2, clouds: 0.45 },
  // The table's diameter, 11,447 km.
  radiusKm: { value: 11_447 / 2, source: CONFIDENTIAL_REPORT },
  massEarth: { value: 0.72, source: CONFIDENTIAL_REPORT },
  orbit: {
    // Polyphemus 49,244 km across at 270,000 km: 10.4 degrees.
    semiMajorAxisKm: invented(
      270_000,
      'Chosen so Polyphemus spans about 10° of Pandora’s sky, as in the films; the canon gives no distance.',
    ),
    eccentricity: invented(0, 'Canon silent.'),
    ...AB_PLANE,
  },
  facts: [
    // As printed: its own diameter and mass give 0.72 / (11,447 / 12,742)^2 = 0.89 g.
    {
      label: 'Surface gravity',
      value: { value: 0.8, source: CONFIDENTIAL_REPORT },
      unit: 'g',
      note: 'its diameter and mass give 0.89 g',
    },
    { label: 'Air density', value: { value: 1.2, source: CONFIDENTIAL_REPORT }, unit: '× Earth' },
    { label: 'Surface pressure', value: { value: 1.1, source: CONFIDENTIAL_REPORT }, unit: '× Earth' },
    {
      label: 'Of Polyphemus’ moons',
      value: {
        value: '5th of 14',
        source: {
          short: MOONS_OF_POLYPHEMUS.short,
          full: `${PANDORAPEDIA_PANDORA.full} (one of fourteen); Stephen Baxter, The Science of Avatar (Orion, 2012), c. p. 89 (the fifth)`,
        },
      },
    },
    // Not modelled: the sphere does not turn. Said, not drawn.
    { label: 'Day', value: invented('tidally locked, = period', 'Assumed tidally locked; canon silent.') },
    { label: 'Trip from Earth', value: { value: '5 y 9 mo 22 d', source: FILM_OPENING } },
  ],
  realityCheck:
    'α Cen A is real, a G2 star 1.5× as luminous as the Sun; Earth-like light falls about 1.2 AU from it, ' +
    'and stable orbits reach out to about 2.8 AU (Holman & Wiegert 1999).',
};

/**
 * The names of Polyphemus' two innermost moons and of its Trojans, and Pandora's sisters' order
 * beyond what Pandorapedia and Baxter say: only from the licensed game's in-game encyclopedia, as
 * the fan wiki quotes it. Shown, and shown unverified.
 */
const GAME_VIA_WIKI: CanonSource = {
  short: 'Avatar: The Game, 2009',
  full: 'Avatar: The Game (Ubisoft, 2009), in-game Pandorapedia, via james-camerons-avatar.fandom.com',
  unverified: true,
};

/** A mass from an invented radius and a density: an icy moon's 1.5 g/cm³, a rocky one's 2.8. */
function massFromRadius(radiusKm: number, palette: 'icy' | 'barren'): number {
  const density = palette === 'icy' ? 1.5 : 2.8;
  const grams = (4 / 3) * Math.PI * (radiusKm * 1e5) ** 3 * density;
  return grams / 5.9722e27;
}

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th', '13th', '14th'];
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV'];

/**
 * Polyphemus' thirteen other moons (Pandorapedia's fourteen, Pandora the fifth). Canon gives none
 * of their numbers, so every one is invented here, fixed, and said so:
 *
 * - **Orbits** from 68,000 km, outside the Roche limit (some 50,000 to 70,000 km for rock to ice
 *   about a body of Polyphemus' size and mass), to 1,940,000 km, inside half its Hill sphere (4.6
 *   million km at 1.23 AU). The four inside Pandora's 270,000 km, the nine outside; spaced so no
 *   two neighbours' periods are within 1.5% of a first- or second-order resonance (fiction.test.ts).
 * - **Sizes** 50 to 2,600 km in radius. Hades, III, IV, VI and VII large enough to show as discs
 *   in Pandora's sky -- half a degree to three at their closest -- as several moons do in the films.
 * - **Planes**: the inner nine near Polyphemus' equator, taken as Pandora's plane; the outer five
 *   tilted, the last retrograde, as a giant's captured outer moons are.
 * - **Phases** spread round the orbits, so they are not lined up at J2000.
 */
const MOON_TABLE: readonly {
  readonly order: number;
  readonly name?: string;
  readonly aKm: number;
  readonly radiusKm: number;
  readonly e: number;
  /** Tilt to Pandora's plane, degrees; past 90, retrograde. */
  readonly tiltDeg: number;
  readonly phaseDeg: number;
  readonly palette: 'icy' | 'barren';
  readonly tint: readonly [number, number, number];
}[] = [
  { order: 1, name: 'Dante', aKm: 68_000, radiusKm: 420, e: 0.002, tiltDeg: 0.1, phaseDeg: 40, palette: 'barren', tint: [0.8, 0.66, 0.52] },
  { order: 2, name: 'Hades', aKm: 100_000, radiusKm: 1_500, e: 0.004, tiltDeg: 0.3, phaseDeg: 215, palette: 'barren', tint: [0.62, 0.6, 0.6] },
  { order: 3, aKm: 145_000, radiusKm: 1_200, e: 0.003, tiltDeg: 0.4, phaseDeg: 120, palette: 'icy', tint: [0.86, 0.92, 1] },
  { order: 4, aKm: 200_000, radiusKm: 900, e: 0.006, tiltDeg: 0.2, phaseDeg: 300, palette: 'barren', tint: [0.74, 0.7, 0.64] },
  { order: 6, aKm: 370_000, radiusKm: 2_600, e: 0.005, tiltDeg: 0.6, phaseDeg: 75, palette: 'icy', tint: [0.9, 0.93, 1] },
  { order: 7, aKm: 500_000, radiusKm: 1_800, e: 0.01, tiltDeg: 1.1, phaseDeg: 250, palette: 'icy', tint: [0.82, 0.88, 0.95] },
  { order: 8, aKm: 640_000, radiusKm: 700, e: 0.015, tiltDeg: 1.8, phaseDeg: 170, palette: 'barren', tint: [0.7, 0.64, 0.58] },
  { order: 9, aKm: 820_000, radiusKm: 350, e: 0.02, tiltDeg: 2.5, phaseDeg: 15, palette: 'barren', tint: [0.66, 0.66, 0.68] },
  { order: 10, aKm: 1_050_000, radiusKm: 1_100, e: 0.03, tiltDeg: 12, phaseDeg: 330, palette: 'icy', tint: [0.88, 0.9, 0.94] },
  { order: 11, aKm: 1_300_000, radiusKm: 220, e: 0.06, tiltDeg: 23, phaseDeg: 95, palette: 'barren', tint: [0.72, 0.62, 0.55] },
  { order: 12, aKm: 1_490_000, radiusKm: 120, e: 0.09, tiltDeg: 31, phaseDeg: 200, palette: 'icy', tint: [0.8, 0.84, 0.86] },
  { order: 13, aKm: 1_700_000, radiusKm: 80, e: 0.12, tiltDeg: 48, phaseDeg: 285, palette: 'barren', tint: [0.6, 0.57, 0.55] },
  { order: 14, aKm: 1_940_000, radiusKm: 50, e: 0.15, tiltDeg: 155, phaseDeg: 140, palette: 'barren', tint: [0.55, 0.53, 0.52] },
];

/**
 * A moon's plane, as the sky's elements: Pandora's plane (A and B's), tilted by \`tiltDeg\` about its
 * line of nodes -- for a tilt past 90, the same tilt from the reversed plane, the node turned half
 * a circle, so it goes round the other way.
 */
function tiltedPlane(tiltDeg: number): { inclinationDeg: number; nodeDeg: number } {
  const i = valueOf(AB_PLANE.inclinationDeg)!;
  const node = valueOf(AB_PLANE.nodeDeg)!;
  return tiltDeg <= 90 ? { inclinationDeg: i + tiltDeg, nodeDeg: node } : { inclinationDeg: 180 - i + (180 - tiltDeg), nodeDeg: (node + 180) % 360 };
}

const MOON_REALITY = 'No moon is known about any planet of another star; α Centauri A’s own giant is unconfirmed.';

function moonOfPolyphemus(row: (typeof MOON_TABLE)[number]): FictionRecord {
  const numeral = `Polyphemus ${NUMERALS[row.order - 1]}`;
  const plane = tiltedPlane(row.tiltDeg);
  return {
    id: `polyphemus-${row.order}`,
    name: row.name ?? numeral,
    aliases: row.name === undefined ? [] : [numeral],
    work: AVATAR,
    kind: 'moon',
    anchor: { kind: 'fiction', id: 'polyphemus' },
    anchorLine: 'Orbits Polyphemus, about the real α Centauri A',
    position: 'canon',
    look: { kind: 'world', palette: row.palette, seed: 100 + row.order, tint: row.tint },
    radiusKm: invented(
      row.radiusKm,
      row.radiusKm >= 900
        ? 'Canon silent: large enough to show as a disc in Pandora’s sky, as moons do in the films.'
        : 'Canon silent: a small moon.',
    ),
    massEarth: invented(massFromRadius(row.radiusKm, row.palette), `From its invented size, at ${row.palette === 'icy' ? 'an icy' : 'a rocky'} density.`),
    orbit: {
      semiMajorAxisKm: invented(
        row.aKm,
        row.order < 5
          ? 'Canon silent: inside Pandora’s orbit, outside the Roche limit, off resonance with its neighbours.'
          : 'Canon silent: outside Pandora’s orbit, inside half the Hill sphere, off resonance with its neighbours.',
      ),
      eccentricity: invented(row.e, 'Canon silent: small, as a regular moon’s.'),
      inclinationDeg: invented(
        plane.inclinationDeg,
        row.tiltDeg > 90
          ? 'Canon silent: retrograde and tilted, as a captured outer moon is.'
          : row.tiltDeg > 5
            ? 'Canon silent: tilted, as a giant’s outer moons are.'
            : 'Canon silent: near Polyphemus’ equator, taken as Pandora’s plane.',
      ),
      nodeDeg: invented(plane.nodeDeg, 'Canon silent: the line its plane crosses Pandora’s.'),
      meanAnomalyDeg: invented(row.phaseDeg, 'Canon silent: spread round the orbits.'),
    },
    facts: [
      row.name === undefined
        ? { label: 'Name', value: invented(numeral, 'Unnamed in canon: numbered by its order from Polyphemus.') }
        : { label: 'Name', value: { value: row.name, source: GAME_VIA_WIKI } },
      {
        label: 'Of Polyphemus’ moons',
        value:
          row.name === undefined
            ? invented(`${ORDINALS[row.order - 1]} of 14`, 'Of fourteen (Pandorapedia), Pandora the fifth (Baxter); its place invented.')
            : { value: `${ORDINALS[row.order - 1]} of 14`, source: GAME_VIA_WIKI },
      },
    ],
    realityCheck: MOON_REALITY,
  };
}

const MOONS = MOON_TABLE.map(moonOfPolyphemus);

/**
 * Poly-L4 and Poly-L5: bodies the game's encyclopedia places at Polyphemus' L4 and L5 about A, a
 * large one and a small one. Not among the fourteen moons. Placed at the points themselves
 * (lagrange.ts), on Polyphemus' orbit 60 degrees ahead and behind, so they share its orbit; their
 * sizes invented.
 */
function trojan(point: 4 | 5, radiusKm: number, tint: readonly [number, number, number]): FictionRecord {
  return {
    id: `poly-l${point}`,
    name: `Poly-L${point}`,
    aliases: [],
    work: AVATAR,
    kind: 'trojan',
    anchor: { kind: 'lagrange', of: 'polyphemus', point },
    anchorLine: `At Polyphemus’ L${point}, 60° ${point === 4 ? 'ahead' : 'behind'}, about the real α Centauri A`,
    position: 'canon',
    look: { kind: 'world', palette: 'barren', seed: 200 + point, tint },
    radiusKm: invented(radiusKm, point === 4 ? 'Canon says only large.' : 'Canon says only small.'),
    massEarth: invented(massFromRadius(radiusKm, 'barren'), 'From its invented size, at a rocky density.'),
    orbit: POLYPHEMUS_ORBIT,
    facts: [
      { label: 'Name', value: { value: `Poly-L${point}`, source: GAME_VIA_WIKI } },
      { label: 'Place', value: { value: `Polyphemus’ L${point}`, source: GAME_VIA_WIKI } },
    ],
    realityCheck: 'Trojans are real: Jupiter has thousands at its L4 and L5. None is known at another star’s planet.',
  };
}

/** Avatar's worlds about α Centauri A, nearest Polyphemus first. */
const AVATAR_WORLDS: readonly FictionRecord[] = [
  POLYPHEMUS,
  ...MOONS.slice(0, 4),
  PANDORA,
  ...MOONS.slice(4),
  trojan(4, 600, [0.7, 0.64, 0.58]),
  trojan(5, 150, [0.64, 0.62, 0.6]),
];

// --- Project Hail Mary -----------------------------------------------------------------------

const HAIL_MARY_NOVEL: FictionWork = { title: 'Project Hail Mary', creator: 'Andy Weir', year: 2021, medium: 'novel' };

/**
 * Project Hail Mary's sources. The novel's own words, found by full-text search, and nothing a
 * wiki says without one: the figures an AI-written wiki gives for Adrian (3.93 Earth masses,
 * 10,318 km, 1.4 g, 91% CO₂) are not used. What is widely quoted from the novel but was not found
 * in the text checked -- the 1.5 g, the ship's 3 years and 9 months -- is shown, marked so.
 */
const PHM_NOVEL: CanonSource = {
  short: 'Project Hail Mary, 2021',
  full: 'Andy Weir, Project Hail Mary (Ballantine, 2021); passages found by full-text search, Internet Archive item project-hail-mary-andy-weir-2021',
};
const PHM_QUOTED: CanonSource = {
  short: 'Project Hail Mary, as quoted',
  full: 'Andy Weir, Project Hail Mary (2021), as widely quoted; not found in the text checked',
  unverified: true,
};
const PHM_IDENTITY: CanonSource = {
  short: 'Shooting script; NASA',
  full:
    'Project Hail Mary shooting script (Internet Archive item project-hail-mary_202606): Grace’s model labelled “TAU CETI E”; ' +
    'NASA, “The Science Behind Project Hail Mary” (science.nasa.gov, updated May 2026)',
};

/** τ Ceti e's body (planetarySystems.ts): the real candidate Adrian is drawn over. */
export const TAU_CETI_E_ID: BodyId = 'tau-ceti-e';

/**
 * Adrian's mass, invented: the real candidate's minimum mass is 3.93 Earths (Feng et al. 2017), the
 * mass at an unknown tilt anything above it. The canon fixes the orbit's speed, 12.6 km/s, so the
 * mass sets its radius, GM / v². 6.0 puts it at 15,064 km, 3,530 km above the 11,530 km sphere the
 * app draws for τ Ceti e (its radius estimated from that minimum mass, exoplanets.ts) and 2,430 km
 * above the top of the air drawn about it (looks/atmosphereShell.ts, twelve scale heights), so a
 * ship in that orbit is seen clear of the haze; the ground's gravity is then 1.8 g. At 5.0 the orbit
 * was 12,554 km, inside the drawn air (Maxi, 2026-11-23); at the minimum the speed would be below
 * the ground.
 */
const ADRIAN_MASS_EARTH = 6.0;

/**
 * Adrian, the world the Hail Mary is sent to: Tau Ceti e, which the app draws as the real candidate
 * Feng et al. 2017 fitted. An overlay: its orbit, size and every real value stay theirs.
 */
const ADRIAN: FictionRecord = {
  id: 'adrian',
  name: 'Adrian',
  aliases: [],
  work: HAIL_MARY_NOVEL,
  kind: 'planet',
  anchor: { kind: 'overlay', body: TAU_CETI_E_ID },
  anchorLine: 'Drawn over the real candidate τ Ceti e',
  position: 'canon',
  // No tint: the palette's own greens and ambers, after the 2026 film (looks/denseHaze.ts).
  look: { kind: 'world', palette: 'dense-haze', seed: 300 },
  // The real body's, estimated from its mass: nothing here changes it.
  radiusKm: { silent: true },
  massEarth: invented(
    ADRIAN_MASS_EARTH,
    'Canon says only heavier gravity than Earth’s; above the real candidate’s minimum 3.93, chosen so the novel’s 12.6 km/s orbit runs 3,500 km up, clear of the drawn air. 1.8 g at the ground.',
  ),
  // The real candidate's orbit (Feng et al. 2017), not the fiction's: these are not used.
  orbit: {
    semiMajorAxisKm: { silent: true },
    eccentricity: { silent: true },
    inclinationDeg: { silent: true },
    nodeDeg: { silent: true },
  },
  facts: [
    { label: 'Is', value: { value: 'τ Ceti e', source: PHM_IDENTITY } },
    { label: 'Gravity', value: { value: 'more than Earth’s', source: PHM_NOVEL } },
    { label: 'Low orbit', value: { value: 'just over 12', source: PHM_NOVEL }, unit: 'km/s' },
    { label: 'Ship’s orbit', value: { value: 12.6, source: PHM_NOVEL }, unit: 'km/s' },
    { label: 'Air', value: { value: 'CO₂-rich, with methane', source: PHM_NOVEL } },
    { label: 'Day', value: { silent: true } },
  ],
  realityCheck: 'τ Ceti e is a real candidate, 11.9 ly away; recent studies find it likely the star’s own activity, not a planet.',
};

/**
 * The Bond albedo of each look, for the light a world casts on a ship near it (planetshine): a
 * choice, from the real body each is most like -- Venus's 0.76 for a world under thick haze, the
 * Moon's 0.11 for bare rock, Europa's ice, Earth's 0.3 for oceans and cloud, Jupiter's 0.34.
 */
export const PALETTE_ALBEDO: Readonly<Record<WorldPalette, number>> = {
  'jungle-moon': 0.3,
  'banded-giant': 0.34,
  desert: 0.25,
  arid: 0.25,
  'dense-haze': 0.7,
  // Erid's ammonia haze over a dark ground: bright from above as Venus's cloud is, a little less.
  'ammonia-haze': 0.6,
  'storm-rock': 0.15,
  scorched: 0.12,
  temperate: 0.3,
  // Dark ground and sea under a smoky haze.
  industrial: 0.2,
  // Shallow sea and some cloud: Earth's, a little less.
  ocean: 0.25,
  crystal: 0.5,
  barren: 0.12,
  icy: 0.6,
  // A city's dark roofs under some cloud.
  ecumenopolis: 0.15,
};

/** A world's albedo where no fiction is drawn over it: a rocky planet with some air, Earth's. */
export const DEFAULT_ALBEDO = 0.3;

// --- 40 Eridani A: Erid and Vulcan ------------------------------------------------------------

/**
 * The real stars fictional worlds are anchored to by catalogue (FictionAnchor 'star'), made bodies
 * once the Fiction layer is on (fictionBodies.ts ensureFictionStars), with their companions so they
 * are named in those worlds' skies. The mass is the star's measured one, what the worlds' orbits are
 * drawn with -- a real number, cited, not the fiction's.
 */
export interface FictionAnchorStar {
  readonly designation: string;
  readonly massSun: number;
  readonly massReference: string;
  /** Designations of its companions, made bodies with it. */
  readonly companions: readonly string[];
  /**
   * For a star the names index does not list (ζ² Reticuli): found by its Hipparcos number in the
   * 3D catalogue (stars3d.ts indexOfHip), and named here -- its name, its other designations (the
   * anchor's `designation` among them), its spectral type, its radius.
   */
  readonly unnamed?: {
    readonly hip: number;
    readonly display: string;
    readonly designations: readonly string[];
    readonly spectralType: string;
    readonly radiusSun: number | null;
  };
  /** Companions found the same way, by Hipparcos number, with their names. */
  readonly unnamedCompanions?: readonly {
    readonly hip: number;
    readonly display: string;
    readonly designations: readonly string[];
    readonly spectralType: string;
    readonly massSun: number | null;
    readonly radiusSun: number | null;
  }[];
}

/** 40 Eridani A (Keid, HIP 19849), a K0.5 dwarf 5.0 pc away, and its white and red dwarf companions. */
export const FORTY_ERI_A = 'HIP 19849';

export const FICTION_ANCHOR_STARS: readonly FictionAnchorStar[] = [
  {
    designation: FORTY_ERI_A,
    // 0.78 +- 0.08, from the Torres et al. 2010 relations (Ma et al. 2018, Table 2).
    massSun: 0.78,
    massReference: 'Ma et al. 2018, MNRAS 480, 2411',
    companions: ['40 Eri B', '40 Eri C'],
  },
  ZETA_RETICULI_ANCHOR,
  CANOPUS_ANCHOR,
  DELTA_PAVONIS_ANCHOR,
  OPHIUCHI_36_ANCHOR,
  ARCTURUS_ANCHOR,
  HR_8799_ANCHOR,
];

const AU = 149_597_870.7;

/**
 * Erid's sources: the novel's words, and Weir's own Eridian Species Information Document, which he
 * shared himself -- the author's companion material, preferred to nothing, the novel preferred to it.
 */
const ERIDIAN_DOCUMENT: CanonSource = {
  short: 'Weir’s Eridian document',
  full:
    'Andy Weir, Project Hail Mary: Official Eridian Species Information Document (the author’s own companion ' +
    'material, shared by him; Internet Archive item eridianlore)',
};

/**
 * The plane of 40 Eridani A's fictional worlds, the same for both, as a system's planets nearly
 * share one. Neither canon gives it, nor is the star's own spin axis measured to borrow.
 */
const FORTY_ERI_PLANE = {
  inclinationDeg: invented(60, 'Canon silent: chosen so the orbits are seen open from Earth, not edge on; Erid and Vulcan in one plane.'),
  nodeDeg: invented(90, 'Canon silent: with the inclination, one plane for both worlds.'),
} as const;

/**
 * Erid, Rocky's world: the candidate planet 40 Eridani A b as it was claimed in 2018 -- Weir took
 * its mass, period and distance -- made a world by his document. A body of its own, not an overlay:
 * the app does not draw the candidate (the Exoplanet Archive does not list it; Burrows et al. 2024
 * found it the star's activity).
 */
const ERID: FictionRecord = {
  id: 'erid',
  name: 'Erid',
  aliases: [],
  work: HAIL_MARY_NOVEL,
  kind: 'planet',
  anchor: { kind: 'star', designation: FORTY_ERI_A },
  anchorLine: 'Orbits the real 40 Eridani A',
  position: 'canon',
  look: { kind: 'world', palette: 'ammonia-haze', seed: 400 },
  radiusKm: { value: 12_835, source: ERIDIAN_DOCUMENT },
  massEarth: { value: 8.47, source: ERIDIAN_DOCUMENT },
  orbit: {
    semiMajorAxisKm: { value: 0.224 * AU, source: ERIDIAN_DOCUMENT },
    eccentricity: { value: 0.04, source: ERIDIAN_DOCUMENT },
    ...FORTY_ERI_PLANE,
    periodDays: { value: 42.245, source: ERIDIAN_DOCUMENT },
    drawnFromPeriod: true,
  },
  facts: [
    { label: 'Is', value: { value: 'the first planet of 40 Eridani A', source: ERIDIAN_DOCUMENT } },
    {
      label: 'Surface gravity',
      value: { value: 2.09, source: ERIDIAN_DOCUMENT },
      unit: 'g',
      note: 'the novel: 20.48 m/s², the same',
    },
    {
      label: 'Air',
      value: { value: 'ammonia, 28 atm', source: ERIDIAN_DOCUMENT },
      note: 'the novel: 29 atm of ammonia in Rocky’s ship',
    },
    { label: 'Surface', value: { value: 210, source: ERIDIAN_DOCUMENT }, unit: '°C', note: 'the novel: 210 °C in Rocky’s ship' },
    { label: 'Oceans', value: { value: 'liquid water, 202 °C', source: ERIDIAN_DOCUMENT } },
    { label: 'Day', value: { value: 5.1104, source: ERIDIAN_DOCUMENT }, unit: 'h' },
    { label: 'Magnetic field', value: { value: 'about 25 × Earth’s', source: ERIDIAN_DOCUMENT } },
    { label: 'From τ Ceti', value: { value: 10, source: PHM_NOVEL }, unit: 'ly' },
  ],
  realityCheck:
    '40 Eridani A is real, 16.3 ly away; the candidate planet Weir took Erid’s numbers from was the star’s own activity (Burrows et al. 2024).',
};

const STAR_TREK: FictionWork = { title: 'Star Trek', creator: 'Gene Roddenberry', year: 1966, medium: 'series' };

/** Vulcan's sources: the episodes and the one letter that put it at 40 Eridani A. */
const VULCAN_STAR: CanonSource = {
  short: 'Picard, 2020; Sky & Telescope, 1991',
  full:
    'Star Trek: Picard, “Maps and Legends” (2020), on screen; Gene Roddenberry, Sallie Baliunas, Robert Donahue & ' +
    'George Nassiopoulos, “Vulcan’s Sun”, Sky & Telescope 82(1), July 1991',
};
const MAN_TRAP: CanonSource = {
  short: 'Star Trek, 1966',
  full: 'Star Trek, “The Man Trap” (1966): Spock tells Uhura that Vulcan has no moon',
};
const AMOK_TIME: CanonSource = {
  short: 'Star Trek, 1967',
  full: 'Star Trek, “Amok Time” (1967): a hot desert world of thin air',
};
const ENTERPRISE_HOME: CanonSource = {
  short: 'Enterprise, 2004',
  full: 'Star Trek: Enterprise, “Home” (2004): “a little over” 16 light years from Earth',
};
const FRANCHISE_GRAVITY: CanonSource = {
  short: 'the franchise, no figure',
  full:
    'A long-standing assumption of the franchise, with no figure found on screen. The 1.4 g often quoted ' +
    '(Wikipedia, uncited) is fanon and is not used.',
  unverified: true,
};

/**
 * Vulcan: at 40 Eridani A by the 1991 letter and on screen since 2020; nothing else of its size or
 * orbit is canon, so both are invented here, each with why.
 */
const VULCAN: FictionRecord = {
  id: 'vulcan',
  name: 'Vulcan',
  aliases: ['Ni’Var'],
  work: STAR_TREK,
  kind: 'planet',
  anchor: { kind: 'star', designation: FORTY_ERI_A },
  anchorLine: 'Orbits the real 40 Eridani A',
  position: 'canon',
  look: { kind: 'world', palette: 'arid', seed: 500 },
  radiusKm: invented(6_371, 'Canon silent: about Earth’s, as its people and its landscapes suggest.'),
  massEarth: invented(
    1.2,
    'Canon silent: the franchise holds its gravity higher than Earth’s with no figure; 1.2 Earths at Earth’s size gives 1.2 g. The 1.4 g often quoted is fanon, not used.',
  ),
  orbit: {
    // 40 Eri A gives 0.46 Suns' light (Teff 5,072 K, R 0.87 Rsun): Earth's falls at 0.68 AU.
    semiMajorAxisKm: invented(
      0.62 * AU,
      'Canon silent: in 40 Eridani A’s habitable zone, at 1.2 times the light Earth gets — a hot desert, as the series shows — and 0.4 AU outside Erid, which leaves both orbits stable.',
    ),
    eccentricity: invented(0.02, 'Canon silent: near circular, as a temperate world’s would be.'),
    ...FORTY_ERI_PLANE,
  },
  facts: [
    { label: 'Star', value: { value: '40 Eridani A', source: VULCAN_STAR } },
    { label: 'Moons', value: { value: 'none', source: MAN_TRAP } },
    { label: 'Gravity', value: { value: 'higher than Earth’s', source: FRANCHISE_GRAVITY }, note: '1.4 g is fanon: not used' },
    { label: 'Climate', value: { value: 'hot, arid, thin air', source: AMOK_TIME } },
    { label: 'From Earth', value: { value: 'a little over 16', source: ENTERPRISE_HOME }, unit: 'ly' },
    { label: 'Day', value: { silent: true } },
  ],
  realityCheck:
    '40 Eridani A is real, a K dwarf 16.3 ly away, a white dwarf and a red dwarf about it; the planet billed as “Vulcan” in 2018 was the star’s own activity (Burrows et al. 2024).',
};

/** The records: each value the canon's with its source, or invented with why. */
export const FICTION: readonly FictionRecord[] = [
  ...AVATAR_WORLDS,
  ERID,
  VULCAN,
  ...STAR_WARS_WORLDS,
  ...ALIEN_WORLDS,
  ...THREE_BODY_WORLDS,
  ...DUNE_WORLDS,
  ...HALO_WORLDS,
  ...INTERSTELLAR_WORLDS,
  ...MASS_EFFECT_WORLDS,
  ...DEAD_SPACE_WORLDS,
];

/** The fiction's own stars (FictionStarRecord): Star Wars', whose galaxy is not ours; Halo's Soell, in ours. */
export const FICTION_STARS: readonly FictionStarRecord[] = [...STAR_WARS_STARS, ...HALO_STARS, ...INTERSTELLAR_STARS];

/** The worlds drawn over real bodies (FictionAnchor 'overlay'). */
export const FICTION_OVERLAYS: readonly FictionRecord[] = [ADRIAN, ...MASS_EFFECT_OVERLAYS /* , ...EXPANSE_OVERLAYS */];

/** A ship's voyage, at constant proper acceleration, turning over at the midpoint (hailMary.ts). */
export interface FictionVoyage {
  /** From where the body is at launch, to where the destination is at arrival. */
  readonly from: BodyId;
  readonly to: BodyId;
  /** TDB Julian day. */
  readonly launchJd: FictionValue;
  /** Proper acceleration, g (9.80665 m/s²). */
  readonly accelerationG: FictionValue;
  /** The canon's Earth-frame duration, years: shown beside the one worked out. */
  readonly earthYears: FictionValue;
  /** The canon's ship time, years: shown beside the one worked out. */
  readonly shipYears: FictionValue;
  /** Its circular orbit about the destination once there, km/s; the radius from the destination's mass. */
  readonly orbitSpeedKmS: FictionValue;
  /** The destination's mass, Earths, for that radius. */
  readonly destinationMassEarth: FictionValue;
}

/**
 * A ship that waits beside another's orbit (hailMary.ts ParkedShip): in the same circle about the
 * same world, a little ahead -- from a span of years before the other arrives, for good.
 */
export interface FictionParking {
  /** The ship whose orbit it shares, by id: a voyaging one. */
  readonly beside: string;
  /** How far ahead along that orbit, km. */
  readonly aheadKm: FictionValue;
  /** How long it has been there when the other arrives, years. */
  readonly yearsBefore: FictionValue;
}

/**
 * A station about one of the fiction's worlds (the Death Stars): on a circle about its centre, or
 * held still over one place on it -- the second Death Star, kept there by its moon's shield
 * generator's field rather than by an orbit.
 */
export interface FictionStation {
  /** The world, by its record's id -- or, with `real`, a real body's id (the Enterprise over Earth). */
  readonly about: string;
  readonly real?: true;
  readonly mode: 'orbit' | 'hold';
  /** From the world's centre, km. */
  readonly radiusKm: FictionValue;
  /** Where along the circle at J2000, degrees from the aim's direction, for an orbit; for a hold, nothing. */
  readonly phaseDeg?: FictionValue;
  /**
   * A dawn-dusk orbit: its plane kept across the line to its world's star, turning once a year, so it
   * rides the terminator in sunlight and never passes into the night -- the orbit Earth-observing
   * satellites use to the same end (sun-synchronous). Its up is then toward the star.
   */
  readonly dawnDusk?: true;
  /**
   * The world its main weapon is turned to, by its record's id; absent, turned straight out from
   * the world it is held over. The drawing's choice either way, said in the panel.
   */
  readonly aim?: string;
}

/**
 * Where a fictional thing is when it is not on an orbit of its own about a fictional world
 * (fictionPlacement.ts): on the ground of a real body, at a Lagrange point of a real moon, on a
 * conic about the Sun, or held still against it.
 */
export type FictionPlacement =
  | {
      readonly kind: 'surface';
      readonly body: BodyId;
      readonly latitudeDeg: FictionValue;
      readonly longitudeDeg: FictionValue;
      /** Which way its broad face looks, degrees clockwise from north. */
      readonly headingDeg: FictionValue;
    }
  | {
      readonly kind: 'lagrange';
      readonly planet: BodyId;
      readonly moon: BodyId;
      /** L1 and L2 either side of the moon, L3 opposite it, L4 ahead of it on its orbit, L5 behind. */
      readonly point: 1 | 2 | 3 | 4 | 5;
      /** How far from the point along the moon's motion, km: a ship beside what is there (Discovery by Big Brother). */
      readonly aheadKm?: FictionValue;
    }
  | {
      readonly kind: 'conic';
      readonly perihelionAu: FictionValue;
      readonly eccentricity: FictionValue;
      readonly inclinationDeg: FictionValue;
      readonly nodeDeg: FictionValue;
      readonly periArgDeg: FictionValue;
      /** TDB Julian day. */
      readonly perihelionJd: FictionValue;
    }
  | {
      /**
       * Held still against the Sun, on no orbit -- The Expanse's Ring, which the canon has stop
       * beyond Uranus and stay -- at a distance and an ecliptic direction (J2000), its axis to the Sun.
       */
      readonly kind: 'fixed';
      readonly distanceAu: FictionValue;
      readonly longitudeDeg: FictionValue;
      readonly latitudeDeg: FictionValue;
    };

/** What a "ship" may be drawn as: a model, or one of the simple shapes (a monolith, Rama, a wormhole, Halo's ring, The Expanse's gate). */
export type FictionShipLook = Extract<FictionLook, { kind: 'ship' | 'monolith' | 'cylinder' | 'wormhole' | 'ring' | 'gate' | 'pyramid' }>;

/** Whether a look is one of the Death Stars: their weapon, their panel's wording. */
export function isDeathStarLook(look: FictionShipLook): boolean {
  return look.kind === 'ship' && (look.design === 'death-star' || look.design === 'death-star-ii');
}

interface FictionShipBase extends FictionBase {
  readonly kind: 'ship';
  readonly look: FictionShipLook;
  readonly lengthM: FictionValue;
}

/**
 * A fictional ship: a body of its own, drawn as its model (FictionLook 'ship') -- on a voyage
 * (the Hail Mary), or parked beside one's orbit (the Blip-A).
 */
export type FictionShipRecord =
  | (FictionShipBase & { readonly voyage: FictionVoyage; readonly parked?: undefined; readonly station?: undefined; readonly placement?: undefined })
  | (FictionShipBase & { readonly parked: FictionParking; readonly voyage?: undefined; readonly station?: undefined; readonly placement?: undefined })
  | (FictionShipBase & { readonly station: FictionStation; readonly voyage?: undefined; readonly parked?: undefined; readonly placement?: undefined })
  | (FictionShipBase & {
      readonly placement: FictionPlacement;
      readonly voyage?: undefined;
      readonly parked?: undefined;
      readonly station?: undefined;
    });

/** The world a ship goes round in the end: its voyage's destination, or the one its companion's voyage ends at. */
export function shipWorld(ship: FictionShipRecord): BodyId | null {
  if (ship.voyage !== undefined) return ship.voyage.to;
  if (ship.station !== undefined) return ship.station.real === true ? ship.station.about : fictionBodyId(ship.station.about);
  // A placed thing is lit by the Sun, as the Solar System's bodies it is placed by are.
  if (ship.placement !== undefined) return ship.placement.kind === 'surface' ? ship.placement.body : ship.placement.kind === 'lagrange' ? ship.placement.planet : null;
  const beside = FICTION_SHIPS.find((other) => other.id === ship.parked.beside);
  return beside?.voyage?.to ?? null;
}

/** 1 January 2026, 0 h TDB. */
const JAN_2026_JD = 2_461_041.5;

const HAIL_MARY: FictionShipRecord = {
  id: 'hail-mary',
  name: 'Hail Mary',
  aliases: ['Project Hail Mary'],
  work: HAIL_MARY_NOVEL,
  kind: 'ship',
  anchorLine: 'From Earth to the real τ Ceti, then about τ Ceti e',
  position: 'canon',
  look: { kind: 'ship', design: 'hail-mary' },
  // Grace says the centrifuge's radius grew from 20 m, half the ship's length, to 75 m. The 47 m
  // an AI-written wiki gives is wrong by the novel's own numbers.
  lengthM: { value: 40, source: PHM_NOVEL, basis: 'twice its 20 m half-length' },
  voyage: {
    from: 'earth',
    to: TAU_CETI_E_ID,
    launchJd: invented(
      JAN_2026_JD,
      'Canon silent: 1 January 2026, so the ship is under way now and leaves from where the exact ephemerides place Earth (2016–2036).',
    ),
    accelerationG: { value: 1.5, source: PHM_QUOTED },
    earthYears: { value: 13, source: PHM_NOVEL },
    shipYears: { value: 3.75, source: PHM_QUOTED },
    orbitSpeedKmS: { value: 12.6, source: PHM_NOVEL },
    destinationMassEarth: ADRIAN.massEarth,
  },
  facts: [
    { label: 'Crew', value: { value: 'three', source: PHM_NOVEL } },
    { label: 'Fuel', value: { value: 'Astrophage', source: PHM_NOVEL } },
  ],
  realityCheck: 'The relativity is real: at 1.5 g, 11.9 ly take 13.1 years on Earth and 3.9 aboard. No such drive exists.',
};

/**
 * The Blip-A, Rocky's ship. The novel: it has been at τ Ceti 46 years when the Hail Mary arrives,
 * in orbit "maybe a few hundred meters away"; both later go to Adrian. Its trip from Erid is canon
 * silent and not drawn: it is there from 46 years before the Hail Mary's arrival, and not before.
 */
const BLIP_A: FictionShipRecord = {
  id: 'blip-a',
  name: 'Blip-A',
  aliases: ['Rocky’s ship'],
  work: HAIL_MARY_NOVEL,
  kind: 'ship',
  anchorLine: 'Beside the Hail Mary’s orbit, about the real τ Ceti e',
  position: 'canon',
  look: { kind: 'ship', design: 'blip-a' },
  // The model's tip to tip (scene/fiction/looks/blipA.ts BLIP_A_LENGTH_M; hailMary.test.ts).
  lengthM: invented(
    400,
    'Scaled from the 2026 film’s stills against the Hail Mary’s 40 m: about ten Hail Marys. The novel gives no length.',
  ),
  parked: {
    // Its needles run along the orbit, the 200 m aft reach toward the Hail Mary, whose centrifuge
    // reaches 75 m from its centre: 400 m centre to centre leaves some 125 m between them.
    beside: 'hail-mary',
    aheadKm: invented(
      0.4,
      'The novel: “maybe a few hundred meters away” when the Hail Mary arrives; 400 m, centre to centre, keeps the film-sized ship clear of the Hail Mary.',
    ),
    yearsBefore: { value: 46, source: PHM_NOVEL },
  },
  facts: [
    { label: 'Crew', value: { value: 'Rocky, the last of its crew', source: PHM_NOVEL } },
    { label: 'Hull', value: { value: 'xenonite', source: PHM_NOVEL } },
    { label: 'From', value: { value: 'Erid, 40 Eridani A', source: PHM_NOVEL } },
  ],
  realityCheck: 'No such ship exists; τ Ceti is real, 11.9 ly away, and τ Ceti e only a candidate planet.',
};

/** The ships, voyaging ones first: a parked one is placed by its companion's orbit. */
export const FICTION_SHIPS: readonly FictionShipRecord[] = [
  HAIL_MARY,
  BLIP_A,
  ...STAR_WARS_STATIONS,
  ...ALIEN_SHIPS,
  ...STAR_TREK_KELVIN_SHIPS,
  ...CLARKE_SHIPS,
  ...INTERSTELLAR_SHIPS,
  ...HALO_SHIPS,
  // ...EXPANSE_SHIPS,
  ...PREY_SHIPS,
  ...GUNDAM_SHIPS,
  ...DOOM_SHIPS,
  ...DEAD_SPACE_SHIPS,
  ...WARHAMMER_SHIPS,
];

/**
 * A line of something fictional from a star to one of its planets: the Petrova lines, Astrophage
 * glowing in the infrared on their way between a star and the planet they breed at.
 */
export interface FictionLineRecord extends FictionBase {
  readonly kind: 'line';
  /** The planet; the line runs from its star (the Sun for a planet of the Sun's). */
  readonly planet: BodyId;
  /** Linear RGB, 0..1: what it is drawn in. */
  readonly colour: readonly [number, number, number];
}

/** The novel's dark red, faint: Astrophage glow in the infrared, at the wavelength of CO₂'s absorption. */
const PETROVA_RED = [0.22, 0.02, 0.015] as const;

export const FICTION_LINES: readonly FictionLineRecord[] = [
  {
    id: 'petrova-sun',
    name: 'Petrova line',
    aliases: ['Petrova line (Sun–Venus)'],
    work: HAIL_MARY_NOVEL,
    kind: 'line',
    planet: 'venus',
    colour: PETROVA_RED,
    anchorLine: 'From the real Sun to the real Venus',
    position: 'canon',
    facts: [{ label: 'Seen', value: { value: 'in the infrared', source: PHM_NOVEL } }],
    realityCheck: 'Nothing glows between the Sun and Venus; the Sun’s output is measured and steady to a tenth of a percent.',
  },
  {
    id: 'petrova-tau-ceti',
    name: 'Petrova line',
    aliases: ['Petrova line (τ Ceti–Adrian)'],
    work: HAIL_MARY_NOVEL,
    kind: 'line',
    planet: TAU_CETI_E_ID,
    colour: PETROVA_RED,
    anchorLine: 'From the real τ Ceti to τ Ceti e, drawn as Adrian',
    position: 'canon',
    facts: [{ label: 'Seen', value: { value: 'in the infrared', source: PHM_NOVEL } }],
    realityCheck: 'τ Ceti is real, 11.9 ly away; τ Ceti e is only a candidate planet.',
  },
];

/** Every fictional thing: the worlds, the overlays, the ships, the lines. */
export type FictionEntry = FictionRecord | FictionShipRecord | FictionLineRecord | FictionStarRecord;

export const FICTION_ENTRIES: readonly FictionEntry[] = [
  ...FICTION,
  ...FICTION_OVERLAYS,
  ...FICTION_SHIPS,
  ...FICTION_LINES,
  ...FICTION_STARS,
];

const ENTRY_BY_ID = new Map(FICTION_ENTRIES.map((entry) => [entry.id, entry] as const));

/** Any fictional entry by its id; null for none. */
export function fictionEntry(id: string): FictionEntry | null {
  return ENTRY_BY_ID.get(id) ?? null;
}

/** Every number an entry carries, its facts' among them: for the About's sources and the tests. */
export function valuesOfEntry(entry: FictionEntry): FictionValue<unknown>[] {
  const facts = entry.facts.map((fact) => fact.value);
  if (entry.kind === 'line') return facts;
  if (entry.kind === 'star') {
    return [
      entry.temperatureK,
      entry.radiusSun,
      entry.massSun,
      ...(entry.mapSquare === undefined ? [] : [entry.mapSquare]),
      ...(entry.withinSquare === undefined ? [] : [entry.withinSquare.eastLy, entry.withinSquare.northLy]),
      ...(entry.near === undefined ? [] : [entry.near.distanceLy]),
      ...(entry.companionOf === undefined ? [] : [entry.companionOf.separationAu]),
      ...(entry.blackHole === undefined ? [] : [entry.blackHole.discInnerRs, entry.blackHole.discOuterRs]),
      ...facts,
    ];
  }
  if (entry.kind === 'ship') {
    const { voyage, station, placement } = entry;
    if (placement !== undefined) {
      const p = placement;
      const own =
        p.kind === 'surface'
          ? [p.latitudeDeg, p.longitudeDeg, p.headingDeg]
          : p.kind === 'conic'
            ? [p.perihelionAu, p.eccentricity, p.inclinationDeg, p.nodeDeg, p.periArgDeg, p.perihelionJd]
            : p.kind === 'fixed'
              ? [p.distanceAu, p.longitudeDeg, p.latitudeDeg]
              : p.aheadKm === undefined
                ? []
                : [p.aheadKm];
      return [entry.lengthM, ...own, ...facts];
    }
    if (station !== undefined) {
      return [entry.lengthM, station.radiusKm, ...(station.phaseDeg === undefined ? [] : [station.phaseDeg]), ...facts];
    }
    if (voyage === undefined) return [entry.lengthM, entry.parked.aheadKm, entry.parked.yearsBefore, ...facts];
    return [
      entry.lengthM,
      voyage.launchJd,
      voyage.accelerationG,
      voyage.earthYears,
      voyage.shipYears,
      voyage.orbitSpeedKmS,
      voyage.destinationMassEarth,
      ...facts,
    ];
  }
  const { orbit } = entry;
  return [
    entry.radiusKm,
    entry.massEarth,
    orbit.semiMajorAxisKm,
    orbit.eccentricity,
    orbit.inclinationDeg,
    orbit.nodeDeg,
    ...(orbit.periodDays === undefined ? [] : [orbit.periodDays]),
    ...(orbit.meanAnomalyDeg === undefined ? [] : [orbit.meanAnomalyDeg]),
    ...facts,
  ];
}

/** The overlay drawn over a real body, by the body's id; null for every other body. */
export function overlayOf(id: BodyId): FictionRecord | null {
  return FICTION_OVERLAYS.find((record) => record.anchor.kind === 'overlay' && record.anchor.body === id) ?? null;
}

const SHIP_BY_BODY = new Map<BodyId, FictionShipRecord>(FICTION_SHIPS.map((ship) => [`fiction-${ship.id}`, ship]));

/** The ship a body is, or null. */
export function fictionShipOf(id: BodyId): FictionShipRecord | null {
  return SHIP_BY_BODY.get(id) ?? null;
}

/** The body a fictional entry is found at: its own, or the real body it is drawn over or along. */
export function fictionTargetId(entry: FictionEntry): BodyId {
  if (entry.kind === 'line') return entry.planet;
  if (entry.kind !== 'ship' && entry.kind !== 'star' && entry.anchor.kind === 'overlay') return entry.anchor.body;
  return fictionBodyId(entry.id);
}

/**
 * The id a fictional entry's "about" is read by (the store's readAbout): its own page, apart from
 * the real descriptions' ids, so a page can be opened about the Petrova line while the focus is
 * Venus or about Adrian while it is τ Ceti e.
 */
export function fictionReadingId(id: string): string {
  return `fiction:${id}`;
}

/** The entry a reading id is for, or null for a real description's. */
export function fictionOfReading(reading: string): FictionEntry | null {
  return reading.startsWith('fiction:') ? fictionEntry(reading.slice('fiction:'.length)) : null;
}


const BY_ID = new Map(FICTION.map((record) => [record.id, record] as const));

/** Each record's body in the store. */
export function fictionBodyId(id: string): BodyId {
  return `fiction-${id}`;
}

const BY_BODY = new Map(FICTION.map((record) => [fictionBodyId(record.id), record] as const));

export function fictionRecord(id: string): FictionRecord | null {
  return BY_ID.get(id) ?? null;
}

/** The record a body is, or null for every real one. */
export function fictionOf(id: BodyId): FictionRecord | null {
  return BY_BODY.get(id) ?? null;
}

const STAR_BY_BODY = new Map(FICTION_STARS.map((star) => [fictionBodyId(star.id), star] as const));

/** The fiction's own star a body is, or null. */
export function fictionStarOf(id: BodyId): FictionStarRecord | null {
  return STAR_BY_BODY.get(id) ?? null;
}

export function isFictionBody(id: BodyId): boolean {
  return BY_BODY.has(id) || SHIP_BY_BODY.has(id) || STAR_BY_BODY.has(id);
}

/** The entry a fictional body is -- a world, a ship or a star -- or null for every real one. */
export function fictionEntryOfBody(id: BodyId): FictionRecord | FictionShipRecord | FictionStarRecord | null {
  return BY_BODY.get(id) ?? SHIP_BY_BODY.get(id) ?? STAR_BY_BODY.get(id) ?? null;
}

/** The world's look, for a fictional body drawn as a sphere; null for any other body. */
export function fictionWorldLook(id: BodyId): Extract<FictionLook, { kind: 'world' }> | null {
  const look = BY_BODY.get(id)?.look;
  return look?.kind === 'world' ? look : null;
}

/**
 * The real anchor a fictional thing hangs from in the end: its own, or its planet's -- Pandora's
 * is Polyphemus's, Alpha Centauri A. Null for a chain of fictional anchors that never reaches a
 * real one, which fiction.test.ts rules out.
 */
export function realAnchorOf(
  record: FictionRecord,
): Extract<FictionAnchor, { kind: 'alphaCen' | 'overlay' | 'star' | 'starMember' | 'fictionStar' }> | null {
  let current: FictionRecord | null = record;
  for (let steps = 0; current !== null && steps <= FICTION.length; steps += 1) {
    const anchor: FictionAnchor = current.anchor;
    // A star of the fiction's own ends the chain: its galaxy, real, is where it is placed.
    if (
      anchor.kind === 'alphaCen' ||
      anchor.kind === 'overlay' ||
      anchor.kind === 'star' ||
      anchor.kind === 'starMember' ||
      anchor.kind === 'fictionStar'
    ) {
      return anchor;
    }
    current = fictionRecord(anchor.kind === 'fiction' ? anchor.id : anchor.of);
  }
  return null;
}

/** A galaxy not ours a fictional body is in: its crumb's text, and what hovering it says. */
export interface FictionGalaxy {
  readonly label: string;
  readonly title: string;
}

/**
 * The bodies of a galaxy not ours, and which: Star Wars' (starWars.ts) -- its stars, the worlds hung
 * from them, the stations about those worlds -- and a real galaxy a fictional star is put at the
 * centre of (Gargantua's) with its worlds. Built lazily, once.
 */
let otherGalaxy: ReadonlyMap<BodyId, FictionGalaxy> | null = null;

/** The galaxy not ours a body is in (see inFictionGalaxy), or null for one in ours. */
export function fictionGalaxyOf(id: BodyId): FictionGalaxy | null {
  if (otherGalaxy === null) {
    const map = new Map<BodyId, FictionGalaxy>();
    const add = (stars: readonly FictionStarRecord[], galaxy: (star: FictionStarRecord) => FictionGalaxy): void => {
      for (const star of stars) {
        const of = galaxy(star);
        map.set(fictionBodyId(star.id), of);
        const worlds = FICTION.filter((record) => {
          const anchor = realAnchorOf(record);
          return anchor?.kind === 'fictionStar' && anchor.id === star.id;
        });
        for (const world of worlds) map.set(fictionBodyId(world.id), of);
        const worldIds = new Set(worlds.map((record) => record.id));
        for (const ship of FICTION_SHIPS) {
          if (ship.station !== undefined && worldIds.has(ship.station.about)) map.set(fictionBodyId(ship.id), of);
        }
      }
    };
    // The stars on a map of another galaxy: Soell, placed near a real star, is in ours.
    add(
      FICTION_STARS.filter((star) => star.mapSquare !== undefined),
      () => ({
        label: 'Star Wars Galaxy',
        title: `Star Wars’ galaxy, laid on the real ${STAR_WARS_GALAXY.name}: invented, the canon names no galaxy`,
      }),
    );
    add(
      FICTION_STARS.filter((star) => star.galaxyCentre !== undefined),
      (star) => ({
        label: star.galaxyCentre!.name,
        title: `${star.name}’s galaxy, the real ${star.galaxyCentre!.name} (PGC ${star.galaxyCentre!.pgc}): invented, the work names no galaxy`,
      }),
    );
    otherGalaxy = map;
  }
  return otherGalaxy.get(id) ?? null;
}

/**
 * Whether a body is in a fictional galaxy, not ours: then no fold of the Milky Way's, the Local
 * Group's or the Local Volume's takes its mark or its name (markHosts.ts, LabelProjector.tsx) --
 * from 480 million light years the Milky Way is a dot, and what is in it folds into its name,
 * but Yavin is not in it.
 */
export function inFictionGalaxy(id: BodyId): boolean {
  return fictionGalaxyOf(id) !== null;
}

/**
 * The layer besides Fiction a fictional body needs on, as its real kind would: a planet's the
 * Planets, a moon's the Moons -- and a Trojan its planet's, the Planets (floatingOrigin.ts).
 */
export function fictionLayerKind(record: FictionRecord | FictionShipRecord | FictionStarRecord): 'planet' | 'moon' | 'spacecraft' | 'star' {
  if (record.kind === 'star') return 'star';
  return record.kind === 'moon' ? 'moon' : record.kind === 'ship' ? 'spacecraft' : 'planet';
}

/** The tag beside its name, on its label and in search: FICTION, and whether its place is invented. */
export function fictionTag(record: Pick<FictionBase, 'position'>): string {
  return record.position === 'invented' ? 'FICTION · POSITION INVENTED' : 'FICTION';
}

/** "Avatar (James Cameron, 2009)"; "The Expanse: Leviathan Wakes (James S. A. Corey, 2011)". */
export function workLine(work: FictionWork): string {
  return `${work.series === undefined ? '' : `${work.series}: `}${work.title} (${work.creator}, ${work.year})`;
}

/**
 * The records matching `query`, best first. Every word must match the name, another name, the
 * work's title or creator, or "fiction" itself -- so "avatar" lists the film's worlds and
 * "fiction" all of them -- a word in the name counting before one elsewhere, as search.ts does.
 */
export function searchFiction<T extends FictionBase = FictionEntry>(
  query: string,
  records: readonly T[] = FICTION_ENTRIES as readonly FictionBase[] as readonly T[],
): T[] {
  const words = normalizeName(query).split(' ').filter((word) => word.length > 0);
  if (words.length === 0) return [];
  const typed = words.join(' ');
  const scored: { record: T; score: number }[] = [];
  for (const record of records) {
    const names = [record.name, ...record.aliases].map(normalizeName);
    const nameWords = names.flatMap((name) => name.split(' '));
    const elsewhere = normalizeName(`${record.work.title} ${record.work.series ?? ''} ${record.work.creator} fiction`);
    // A name typed whole first: "Polyphemus V" is Pandora, before Polyphemus VI.
    let score = names.includes(typed) ? -10 : 0;
    let matched = true;
    for (const word of words) {
      const inName = nameWords.includes(word)
        ? 0
        : nameWords.some((part) => part.startsWith(word))
          ? 1
          : names.some((name) => name.includes(word))
            ? 2
            : null;
      if (inName !== null) {
        score += inName;
      } else if (elsewhere.split(' ').some((part) => part.startsWith(word))) {
        score += 4;
      } else {
        matched = false;
        break;
      }
    }
    if (matched) scored.push({ record, score });
  }
  return scored.sort((a, b) => a.score - b.score || a.record.name.localeCompare(b.record.name)).map(({ record }) => record);
}

// --- Invented positions -------------------------------------------------------------------

export { idSeed, seededRandom } from './seeded.ts';

/** An orbit made up for a thing the canon gives no place. */
export interface InventedOrbit {
  readonly semiMajorAxisKm: number;
  readonly eccentricity: number;
  readonly inclinationDeg: number;
  readonly nodeDeg: number;
}

/**
 * The orbit a fictional thing gets where its canon gives none: drawn from its id, so it is
 * the same every time and changes only with the id. The distance spread evenly in its
 * logarithm between `minKm` and `maxKm` (a host's zone of plausible orbits, the caller's
 * choice); a mild eccentricity; a plane at any orientation, the inclination taken from the
 * sphere's even spread (its cosine uniform), as a random orbit's would be.
 */
export function inventedOrbit(
  id: string,
  bounds: { readonly minKm: number; readonly maxKm: number; readonly maxEccentricity?: number },
): InventedOrbit {
  const random = seededRandom(idSeed(id));
  const { minKm, maxKm, maxEccentricity = 0.2 } = bounds;
  return {
    semiMajorAxisKm: minKm * (maxKm / minKm) ** random(),
    eccentricity: maxEccentricity * random(),
    inclinationDeg: (Math.acos(1 - 2 * random()) * 180) / Math.PI,
    nodeDeg: 360 * random(),
  };
}
