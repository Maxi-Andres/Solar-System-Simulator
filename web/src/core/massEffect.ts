import type { CanonSource, FictionAnchorStar, FictionRecord, FictionValue, FictionWork } from './fiction.ts';
import { idSeed, seededRandom } from './seeded.ts';

/**
 * Mass Effect's places that are ours (Phase F), as BioWare's games (2007–2012) put them: the Charon
 * Relay, the mass relay that Pluto's moon Charon turns out to be, under its ice; and Themis, the gas
 * giant of the real Arcturus at whose L5 point the Alliance's Arcturus Station is.
 *
 * **What is the work's and what is not.** The games' own text -- the Codex and the planets' entries
 * in the galaxy map -- was not read here: the Mass Effect wiki that transcribes it would not load,
 * and its numbers are known only as the Fextralife wikis, the press and Wikipedia quote them, so
 * each is shown unverified. Nothing gives a relay's size or Arcturus Station's.
 * - **The Charon Relay** is the real Charon, drawn as it is (FictionLook 'real'): in 2026 it would
 *   still be in its ice, taken for a moon, as the games have it until 2149.
 * - **Themis** is a gas giant about the real Arcturus, at the 3.5 AU the game gives it; its size,
 *   mass and plane are invented. **Arcturus Station** at its L5 point is not drawn: no picture of it,
 *   no size and no shape is given anywhere looked, so it is named in Themis's panel and not made up.
 *
 * Types only from fiction.ts, which gathers these records: no import cycle.
 */

const MASS_EFFECT: FictionWork = { title: 'Mass Effect', creator: 'BioWare', year: 2007, medium: 'game' };
const MASS_EFFECT_3: FictionWork = { title: 'Mass Effect 3', creator: 'BioWare', year: 2012, medium: 'game' };

const PLUTO_ENTRY: CanonSource = {
  short: 'Mass Effect, Pluto',
  full: 'Mass Effect (BioWare, 2007), the galaxy map’s entry for Pluto, as the Fextralife Mass Effect wiki quotes it',
  unverified: true,
};
const CODEX_HUMANITY: CanonSource = {
  short: 'Mass Effect, Codex',
  full: 'Mass Effect (BioWare, 2007), Codex “Humanity and the Systems Alliance”, as PC Gamer’s timeline (J. Macgregor, 6 February 2021) and Wikipedia give it',
  unverified: true,
};
const ME3_THEMIS: CanonSource = {
  short: 'Mass Effect 3, Themis',
  full: 'Mass Effect 3 (BioWare, 2012), the galaxy map’s entry for Themis, as the Fextralife Mass Effect 3 wiki gives it',
  unverified: true,
};
const ME3_ARCTURUS_STATION: CanonSource = {
  short: 'Mass Effect 3, Arcturus Station',
  full: 'Mass Effect 3 (BioWare, 2012), the galaxy map’s entry for Arcturus Station, as the Fextralife Mass Effect 3 wiki gives it',
  unverified: true,
};

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

const AU_KM = 149_597_870.7;

// --- The Charon Relay ------------------------------------------------------------------------------

/**
 * The Charon Relay: the real Charon -- an overlay, its orbit, size and surface the real moon's,
 * drawn as it is; the fiction adds its name, its panel and its page.
 */
const CHARON_RELAY: FictionRecord = {
  id: 'charon-relay',
  name: 'Charon Relay',
  aliases: ['Charon mass relay', 'the Charon Relay'],
  work: MASS_EFFECT,
  kind: 'moon',
  anchor: { kind: 'overlay', body: 'charon' },
  anchorLine: 'The real Charon: a mass relay under its ice, as Mass Effect has it',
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
    { label: 'Is', value: { value: 'a mass relay, once in ice and taken for a moon', source: PLUTO_ENTRY } },
    { label: 'Leads to', value: { value: 'the relay at Arcturus', source: PLUTO_ENTRY }, note: 'Pluto its “gravitational anchor”' },
    { label: 'Found', value: { value: '2149, from the Prothean data found on Mars', source: CODEX_HUMANITY } },
    { label: 'Pluto’s orbit', value: { value: 'made round, 2157, as the relay was freed', source: PLUTO_ENTRY } },
    { label: 'Size', value: { silent: true }, note: 'no source gives a relay’s' },
  ],
  realityCheck:
    'Charon is real, 1,212 km across, half Pluto’s width, of ice and rock; New Horizons flew by it in 2015 and saw canyons and a red polar cap, nothing under its ice but more of it. Pluto’s own orbit is far out of round, from 30 to 49 AU.',
};

// --- Themis, at Arcturus ---------------------------------------------------------------------------

/** Arcturus by its Hipparcos number, as the names index lists it. */
export const ARCTURUS = 'HIP 69673';

/** The real star Themis is placed by: made a body with the Fiction layer (fiction.ts FICTION_ANCHOR_STARS). */
export const ARCTURUS_ANCHOR: FictionAnchorStar = {
  designation: ARCTURUS,
  // 1.08 +- 0.06, from its spectrum against evolutionary tracks.
  massSun: 1.08,
  massReference: 'Ramírez & Allende Prieto 2011, ApJ 743, 135',
  companions: [],
};

/** The plane of Themis's orbit, which nobody gives: seeded. */
function arcturusPlane(): Pick<FictionRecord['orbit'], 'inclinationDeg' | 'nodeDeg'> {
  const random = seededRandom(idSeed('arcturus-plane'));
  return {
    inclinationDeg: invented(30 + 40 * random(), 'Canon silent: seeded.'),
    nodeDeg: invented(360 * random(), 'Canon silent: seeded.'),
  };
}

const THEMIS_ORBIT_AU = 3.5;

const THEMIS: FictionRecord = {
  id: 'themis',
  name: 'Themis',
  aliases: ['Arcturus Station', 'Arcturus'],
  work: MASS_EFFECT_3,
  kind: 'planet',
  anchor: { kind: 'star', designation: ARCTURUS },
  anchorLine: 'Orbits the real Arcturus; Arcturus Station at its L5 point, not drawn',
  position: 'canon',
  look: { kind: 'world', palette: 'banded-giant', seed: 2157, tint: [0.72, 0.6, 0.46] },
  radiusKm: invented(69_911, 'Canon silent: Jupiter’s, for a gas giant of hydrogen and helium.'),
  massEarth: invented(317.83, 'Canon silent: Jupiter’s, chosen.'),
  orbit: {
    semiMajorAxisKm: { value: THEMIS_ORBIT_AU * AU_KM, source: ME3_THEMIS, basis: 'its 3.5 AU' },
    eccentricity: invented(0.02, 'Canon silent.'),
    ...arcturusPlane(),
  },
  facts: [
    { label: 'Is', value: { value: 'a gas giant of hydrogen and helium', source: ME3_THEMIS } },
    { label: 'Day', value: { value: 14.1, source: ME3_THEMIS }, unit: 'h' },
    {
      label: 'At its L5',
      value: { value: 'Arcturus Station, the Alliance’s capital', source: ME3_ARCTURUS_STATION },
      note: 'not drawn: no picture, size or shape of it was found',
    },
    { label: 'Station lost', value: { value: 'to the Reapers, 2186, with 45,000 people', source: ME3_ARCTURUS_STATION } },
  ],
  realityCheck:
    'Arcturus is real, a red giant 37 light years away, some 170 times the Sun’s light and twice its age, passing through our neighbourhood fast; no planet is known about it. At 3.5 AU Themis would get 14 times the sunlight Earth does.',
};

export const MASS_EFFECT_OVERLAYS: readonly FictionRecord[] = [CHARON_RELAY];
export const MASS_EFFECT_WORLDS: readonly FictionRecord[] = [THEMIS];
