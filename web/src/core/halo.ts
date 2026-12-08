import type { CanonSource, FictionRecord, FictionShipRecord, FictionStarRecord, FictionValue, FictionWork } from './fiction.ts';

/**
 * Halo's places (Phase F): the ring of the first game, Installation 04, where the games put it --
 * at the L1 point between the gas giant Threshold and its largest moon, Basis, in the Soell system
 * -- and Reach, the second planet of the real ε Eridani, where Halo: Reach puts it.
 *
 * **Soell is nowhere on a map.** The canon places it in the Orion Arm and, in Halo Wars 2, "in
 * relative proximity" to ε Eridani: a star of its own here (FictionStarRecord 'near'), held 20 light
 * years from the real ε Eridani in a direction seeded from its id, its type chosen Sun-like. Said
 * so on its tag and its panel.
 *
 * **Reach is on a real star.** ε Eridani is a body from the start (planetarySystems.ts), with its
 * measured mass and its one known planet: Reach goes round it inside that planet's orbit, in its
 * plane, at the distance Bungie's 390-day year gives about the star's 0.82 suns.
 *
 * The numbers are Bungie's and 343 Industries': the Essential Visual Guide, Bungie.net's Halo:
 * Reach pages, Halo Waypoint. Each was found through Halopedia's footnotes and not read at its
 * source here, so each is marked unverified. Halopedia's own unsourced lines are not used.
 *
 * Types only from fiction.ts, which gathers these records: no import cycle.
 */

const HALO_CE: FictionWork = { title: 'Halo: Combat Evolved', creator: 'Bungie', year: 2001, medium: 'game' };
const HALO_REACH: FictionWork = { title: 'Halo: Reach', creator: 'Bungie', year: 2010, medium: 'game' };

const VISUAL_GUIDE: CanonSource = {
  short: 'Essential Visual Guide, 2011',
  full: 'Halo: The Essential Visual Guide (DK, 2011): p. 6 (Installation 04), p. 151 (Reach), p. 195 (Threshold), as Halopedia cites it',
  unverified: true,
};
const WAYPOINT_THRESHOLD: CanonSource = {
  short: 'Halo Waypoint',
  full: 'Halo Waypoint, universe entry “Threshold” (343 Industries), as Halopedia cites it',
  unverified: true,
};
const WAYPOINT_ARRAY: CanonSource = {
  short: 'Halo Waypoint',
  full: 'Halo Waypoint, universe entry “Halo Array” (343 Industries), as Halopedia cites it',
  unverified: true,
};
const SYBEX: CanonSource = {
  short: 'Sybex guide, 2001',
  full: 'Halo: Combat Evolved — Sybex Official Strategies & Secrets (2001), p. 63, from Bungie’s story bible, as Halopedia cites it',
  unverified: true,
};
const THE_FLOOD: CanonSource = {
  short: 'Halo: The Flood, ch. 1',
  full: 'William C. Dietz, Halo: The Flood (Del Rey, 2003; Definitive Edition 2010), chapter 1, as Halopedia cites it',
  unverified: true,
};
const HALO_WARS_2: CanonSource = {
  short: 'Halo Wars 2, 2017',
  full: 'Halo Wars 2 (343 Industries & Creative Assembly, 2017), as Halopedia cites it',
  unverified: true,
};
const DATA_DROP_3: CanonSource = {
  short: 'Halo Legendary Crate, 2016',
  full: 'Halo Legendary Crate, Data Drop #3 (343 Industries, 2016), as Halopedia cites it',
  unverified: true,
};
const HALO_5_TRUTH: CanonSource = {
  short: 'Halo 5, “Truth”',
  full: 'Halo 5: Guardians (343 Industries, 2015), multiplayer map “Truth”, as Halopedia cites it',
  unverified: true,
};
const HALO_CE_GAME: CanonSource = {
  short: 'Halo: Combat Evolved, 2001',
  full: 'Halo: Combat Evolved (Bungie, 2001): the campaign, which ends with the ring destroyed',
};
const BUNGIE_REACH: CanonSource = {
  short: 'Bungie.net, 2010',
  full: 'Bungie.net, Halo: Reach pages (2010): Reach’s gravity, day, year and place, as Halopedia cites them',
  unverified: true,
};
const BUNGIE_SCALE: CanonSource = {
  short: 'Bungie, 2010',
  full: 'Bungie on Twitter, 12 April 2010, “Reach planet scale reference”, as Halopedia cites it',
  unverified: true,
};
const REACH_GAME: CanonSource = {
  short: 'Halo: Reach, 2010',
  full: 'Halo: Reach (Bungie, 2010): the opening cutscene and the level “Long Night of Solace”, as Halopedia cites them',
  unverified: true,
};

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

const AU_KM = 149_597_870.7;
const EARTH_MASS_KG = 5.972e24;
const EARTH_RADIUS_KM = 6_371;

/** A sphere's mass, Earths, at a radius (km) and a density (kg/m³). */
const massOf = (radiusKm: number, density: number): number => ((4 / 3) * Math.PI * (radiusKm * 1e3) ** 3 * density) / EARTH_MASS_KG;

// --- Soell ---------------------------------------------------------------------------------------

/** How far Soell is held from ε Eridani, light years. */
const SOELL_FROM_EPS_ERI_LY = 20;

const SOELL: FictionStarRecord = {
  id: 'soell',
  name: 'Soell',
  aliases: ['Soell system'],
  work: HALO_CE,
  kind: 'star',
  anchorLine: 'Placed 20 light years from the real ε Eridani, as Halo Wars 2 has Soell near it',
  position: 'invented',
  near: {
    designation: 'HIP 16537',
    name: 'ε Eridani',
    distanceLy: invented(
      SOELL_FROM_EPS_ERI_LY,
      'The canon says only “in relative proximity” to ε Eridani, in the Orion Arm: 20 light years, chosen, in a direction seeded from its id.',
    ),
  },
  temperatureK: invented(5_800, 'Canon silent on its type: a Sun-like star, chosen.'),
  radiusSun: invented(1, 'Sun-like, chosen.'),
  massSun: invented(1, 'Sun-like, chosen. Threshold’s orbit is drawn with it.'),
  facts: [
    { label: 'Region', value: { value: 'the Orion Arm', source: DATA_DROP_3 } },
    { label: 'Near', value: { value: 'ε Eridani', source: HALO_WARS_2 } },
    { label: 'Planets', value: { value: 'nine, and an asteroid belt', source: HALO_5_TRUTH } },
    { label: 'Type', value: { silent: true } },
  ],
  realityCheck: 'No star Soell is known. ε Eridani is real, 10.5 light years from the Sun; where Soell would be, nobody says.',
};

export const HALO_STARS: readonly FictionStarRecord[] = [SOELL];

/** The plane of Soell's worlds, which nobody gives: chosen so its orbits are seen open, not edge on. */
const SOELL_PLANE = {
  inclinationDeg: invented(35, 'Canon silent: chosen so the orbits are seen open.'),
  nodeDeg: invented(120, 'Canon silent: with the inclination, one plane for Threshold and Basis.'),
} as const;

/** Threshold's radius, km: half the 214,604 km Halo Waypoint gives across. */
const THRESHOLD_RADIUS_KM = 214_604 / 2;
/** Jupiter's mass, Earths: Threshold's, chosen. */
const JUPITER_MASS_EARTH = 317.83;

const THRESHOLD: FictionRecord = {
  id: 'threshold',
  name: 'Threshold',
  aliases: ['Soell VII'],
  work: HALO_CE,
  kind: 'planet',
  anchor: { kind: 'fictionStar', id: 'soell' },
  anchorLine: 'The seventh planet of Soell, an invented star placed near the real ε Eridani',
  position: 'invented',
  look: { kind: 'world', palette: 'banded-giant', seed: 2552, tint: [0.66, 0.42, 0.5] },
  radiusKm: { value: THRESHOLD_RADIUS_KM, source: WAYPOINT_THRESHOLD, basis: 'half of 214,604 km' },
  massEarth: invented(JUPITER_MASS_EARTH, 'Canon silent: Jupiter’s, chosen.'),
  orbit: {
    semiMajorAxisKm: invented(5.2 * AU_KM, 'Canon silent: the seventh planet, beyond an asteroid belt -- where Jupiter is from the Sun, chosen.'),
    eccentricity: invented(0.03, 'Canon silent.'),
    ...SOELL_PLANE,
  },
  facts: [
    { label: 'Is', value: { value: 'the seventh and largest planet of Soell', source: VISUAL_GUIDE } },
    {
      label: 'Colour',
      value: { value: 'purplish-orange', source: THE_FLOOD },
      note: 'The motion comic shows it light blue',
    },
    { label: 'Moons', value: { value: 'twelve, Basis the largest', source: WAYPOINT_THRESHOLD } },
  ],
  realityCheck:
    'No such planet is known. A giant 1.5 times Jupiter’s width is possible only for a young or hot one: cooled, a giant of any mass settles near Jupiter’s size.',
};

const BASIS_RADIUS_KM = 2_500;
/** Basis's distance from Threshold, km. */
const BASIS_ORBIT_KM = 500_000;

const BASIS: FictionRecord = {
  id: 'basis',
  name: 'Basis',
  aliases: ['the moon of Threshold'],
  work: HALO_CE,
  kind: 'moon',
  anchor: { kind: 'fiction', id: 'threshold' },
  anchorLine: 'The largest moon of Threshold, about Soell, an invented star placed near the real ε Eridani',
  position: 'invented',
  look: { kind: 'world', palette: 'barren', seed: 2553, tint: [0.72, 0.72, 0.74] },
  radiusKm: invented(BASIS_RADIUS_KM, 'Canon silent: the size of Jupiter’s largest moons, chosen.'),
  massEarth: invented(massOf(BASIS_RADIUS_KM, 2_000), 'Of rock and ice, 2 g/cm³, at its invented size.'),
  orbit: {
    semiMajorAxisKm: invented(
      BASIS_ORBIT_KM,
      'Canon silent: near enough that Basis and Threshold both fill the ring’s sky, as the game shows them.',
    ),
    eccentricity: invented(0, 'Canon silent: a circle, so the ring’s point stays put between them.'),
    ...SOELL_PLANE,
  },
  facts: [{ label: 'Is', value: { value: 'the largest moon of Threshold', source: SYBEX } }],
  realityCheck: 'No such moon is known. Its size and distance are chosen here; the ring is at its L1 point, toward Threshold.',
};

/** The ring's diameter, metres, and its width, km. */
const RING_DIAMETER_M = 10_000_000;
const RING_WIDTH_KM = 318;
const RING_GRAVITY_G = 0.992;
/** The turn that gives that gravity on its inner face, minutes: 2π √(r / g). */
const RING_TURN_MIN = (2 * Math.PI * Math.sqrt(RING_DIAMETER_M / 2 / (RING_GRAVITY_G * 9.80665))) / 60;

const INSTALLATION_04: FictionShipRecord = {
  id: 'installation-04',
  name: 'Installation 04',
  aliases: ['Alpha Halo', 'Halo', 'the Halo ring', 'Halo ring'],
  work: HALO_CE,
  kind: 'ship',
  anchorLine: 'At the L1 point of Threshold and Basis, as Halo places it',
  position: 'canon',
  look: { kind: 'ring', widthOverDiameter: RING_WIDTH_KM / (RING_DIAMETER_M / 1000) },
  lengthM: { value: RING_DIAMETER_M, source: VISUAL_GUIDE, basis: 'its diameter' },
  placement: {
    kind: 'lagrange',
    planet: 'fiction-threshold',
    moon: 'fiction-basis',
    point: 1,
  },
  facts: [
    { label: 'Width', value: { value: RING_WIDTH_KM, source: VISUAL_GUIDE }, unit: 'km' },
    { label: 'Gravity', value: { value: RING_GRAVITY_G, source: VISUAL_GUIDE }, unit: 'g' },
    { label: 'Air', value: { value: '1 atm, nitrogen and oxygen', source: VISUAL_GUIDE } },
    { label: 'Temperature', value: { value: '−23 to 40 °C', source: VISUAL_GUIDE } },
    {
      label: 'Turns once in',
      value: invented(
        `${Math.round(RING_TURN_MIN)} min`,
        'Worked out: the turn that gives 0.992 g on a ring 10,000 km across. The canon gives none; drawn still.',
      ),
    },
    { label: 'Built', value: { value: 'about 97,445 BCE', source: WAYPOINT_ARRAY } },
    { label: 'Fate', value: { value: 'destroyed at the campaign’s end, 2552', source: HALO_CE_GAME } },
  ],
  realityCheck:
    'No such ring exists. Turning for 0.992 g, its rim would move at 7 km/s, at the limit of what flawless carbon nanotubes could hold in theory and beyond anything made.',
};

export const HALO_SHIPS: readonly FictionShipRecord[] = [INSTALLATION_04];

// --- Reach ---------------------------------------------------------------------------------------

/** ε Eridani's mass, suns (planetarySystems.ts, Thompson et al. 2025): Reach's year makes its distance. */
const EPS_ERI_MASS_SUN = 0.82;
const REACH_YEAR_DAYS = 390;
/** Kepler's third law, about ε Eridani's mass: 0.978 AU. */
const REACH_ORBIT_KM = Math.cbrt(EPS_ERI_MASS_SUN * (REACH_YEAR_DAYS / 365.25) ** 2) * AU_KM;
const REACH_RADIUS_KM = 15_273 / 2;
const REACH_GRAVITY_G = 1.08;

/**
 * The plane of ε Eridani b's orbit (planetarySystems.ts, Thompson et al. 2025): Reach and its moons
 * in it, as a system's planets nearly share one. The canon gives none.
 */
const EPS_ERI_PLANE = {
  inclinationDeg: invented(40, 'Canon silent: in the plane of the real ε Eridani b (Thompson et al. 2025).'),
  nodeDeg: invented(186, 'Canon silent: in the plane of the real ε Eridani b (Thompson et al. 2025).'),
} as const;

const REACH: FictionRecord = {
  id: 'reach',
  name: 'Reach',
  aliases: ['Epsilon Eridani II'],
  work: HALO_REACH,
  kind: 'planet',
  anchor: { kind: 'star', designation: 'HIP 16537' },
  anchorLine: 'Orbits the real ε Eridani, second from it',
  position: 'canon',
  look: { kind: 'world', palette: 'temperate', seed: 2510, clouds: 0.45 },
  radiusKm: { value: REACH_RADIUS_KM, source: BUNGIE_SCALE, basis: 'half of 15,273 km' },
  massEarth: {
    value: REACH_GRAVITY_G * (REACH_RADIUS_KM / EARTH_RADIUS_KM) ** 2,
    source: BUNGIE_REACH,
    basis: 'from its 1.08 g at 15,273 km across',
  },
  orbit: {
    semiMajorAxisKm: { value: REACH_ORBIT_KM, source: BUNGIE_REACH, basis: 'from its 390-day year about ε Eridani’s 0.82 suns' },
    eccentricity: invented(0.01, 'Canon silent.'),
    ...EPS_ERI_PLANE,
    periodDays: { value: REACH_YEAR_DAYS, source: BUNGIE_REACH },
    drawnFromPeriod: true,
  },
  facts: [
    { label: 'Is', value: { value: 'the second planet of ε Eridani', source: BUNGIE_REACH } },
    { label: 'Gravity', value: { value: REACH_GRAVITY_G, source: BUNGIE_REACH }, unit: 'g' },
    { label: 'Day', value: { value: 27, source: BUNGIE_REACH }, unit: 'h' },
    { label: 'Air', value: { value: '1 atm, oxygen and nitrogen', source: VISUAL_GUIDE } },
    { label: 'Temperature', value: { value: '−26 to 42 °C', source: VISUAL_GUIDE } },
    { label: 'Moons', value: { value: 'two, Turul and Csodaszarvas', source: REACH_GAME } },
    { label: 'Fell', value: { value: 'to the Covenant, August 2552', source: REACH_GAME } },
  ],
  realityCheck:
    'ε Eridani is real, a young orange dwarf 10.5 light years away -- the distance Halo gives too -- with one known giant planet at 3.5 AU and two belts of dust; no Earth-like planet is known about it. Where Reach is drawn it would get a third of the sunlight Earth does.',
};

const TURUL_RADIUS_KM = 150;
const CSODASZARVAS_RADIUS_KM = 1_900;

const TURUL: FictionRecord = {
  id: 'turul',
  name: 'Turul',
  aliases: [],
  work: HALO_REACH,
  kind: 'moon',
  anchor: { kind: 'fiction', id: 'reach' },
  anchorLine: 'The smaller moon of Reach, about the real ε Eridani',
  position: 'canon',
  look: { kind: 'world', palette: 'barren', seed: 2511, tint: [0.62, 0.6, 0.57] },
  radiusKm: invented(TURUL_RADIUS_KM, 'Canon silent: “asteroid-sized”, a captured body; 150 km, chosen.'),
  massEarth: invented(massOf(TURUL_RADIUS_KM, 2_500), 'Of rock, 2.5 g/cm³, at its invented size.'),
  orbit: {
    semiMajorAxisKm: invented(60_000, 'Canon silent: the nearer of the two.'),
    eccentricity: invented(0.04, 'Canon silent: a captured moon’s orbit, a little out of round.'),
    ...EPS_ERI_PLANE,
  },
  facts: [
    { label: 'Is', value: { value: 'the smaller of Reach’s two moons', source: BUNGIE_REACH } },
    { label: 'Ground', value: { value: 'barren, cratered, barely round', source: REACH_GAME } },
  ],
  realityCheck: 'ε Eridani is real; no planet like Reach, and so no moon of one, is known about it.',
};

const CSODASZARVAS: FictionRecord = {
  id: 'csodaszarvas',
  name: 'Csodaszarvas',
  aliases: [],
  work: HALO_REACH,
  kind: 'moon',
  anchor: { kind: 'fiction', id: 'reach' },
  anchorLine: 'The larger moon of Reach, about the real ε Eridani',
  position: 'canon',
  look: {
    kind: 'world',
    palette: 'dense-haze',
    seed: 2512,
    tint: [0.78, 0.74, 0.66],
    rings: { inner: 1.5, outer: 2.6 },
  },
  radiusKm: invented(CSODASZARVAS_RADIUS_KM, 'Canon silent: the larger moon, with air enough to hold; a little larger than the Moon, chosen.'),
  massEarth: invented(massOf(CSODASZARVAS_RADIUS_KM, 3_300), 'Of rock, the Moon’s 3.3 g/cm³, at its invented size.'),
  orbit: {
    semiMajorAxisKm: invented(300_000, 'Canon silent: the farther of the two, near enough to show its rings in Reach’s sky.'),
    eccentricity: invented(0.01, 'Canon silent.'),
    ...EPS_ERI_PLANE,
  },
  facts: [
    { label: 'Is', value: { value: 'the larger of Reach’s two moons', source: BUNGIE_REACH } },
    { label: 'Has', value: { value: 'rings, a thick air and solid ground', source: REACH_GAME } },
  ],
  realityCheck: 'ε Eridani is real; no planet like Reach, and so no moon of one, is known about it.',
};

export const HALO_WORLDS: readonly FictionRecord[] = [THRESHOLD, BASIS, REACH, TURUL, CSODASZARVAS];
