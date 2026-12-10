import type { CanonSource, FictionShipRecord, FictionValue, FictionWork } from './fiction.ts';

/**
 * Mobile Suit Gundam's Universal Century (Phase F), as Sunrise's series (1979) and its own site for
 * Mobile Suit Gundam THE ORIGIN put it: the seven Sides, the clusters of colonies at the Earth–Moon
 * Lagrange points; the two asteroid fortresses of the One Year War, Solomon and A Baoa Qu; and two
 * of its mobile suits, the RX-78-2 Gundam and a Zaku II, by Side 7, where the series begins.
 *
 * **What is the work's and what is not.**
 * - **Read at the source:** THE ORIGIN's site, "Introduction to the Universal Century I" (Sunrise):
 *   which Side is at which point (part II, and its Earth Sphere map), the colonies' type and size
 *   (part III); and gundam-official.com's episode commentaries.
 * - **Second-hand,** shown unverified: the 1979 setting notes and the later books (Gundam Officials,
 *   the novels), as Japanese Wikipedia and Gundam Unofficial cite them; and the fortresses' sizes,
 *   which no official page gives -- MechaBay's, a fan site's.
 * - **Invented:** that each Side is drawn as one colony of its thirty-odd; where in its point's
 *   orbit each is (two Sides share L4, two L5, and Solomon is at L5 too); and which way a colony
 *   points. Each is said so in its panel.
 *
 * THE ORIGIN's own pages disagree once: part III, read in order, puts Side 1 at L4. Part II's table,
 * which its map draws, is followed.
 *
 * Types only from fiction.ts, which gathers these records: no import cycle.
 */

const GUNDAM: FictionWork = { title: 'Mobile Suit Gundam', creator: 'Sunrise', year: 1979, medium: 'series' };

const ORIGIN_SIDES: CanonSource = {
  short: 'THE ORIGIN, UC intro II',
  full: 'Mobile Suit Gundam THE ORIGIN, official site (Sunrise), “Introduction to the Universal Century I”, part II, and its Earth Sphere map',
};
const ORIGIN_COLONIES: CanonSource = {
  short: 'THE ORIGIN, UC intro III',
  full: 'Mobile Suit Gundam THE ORIGIN, official site (Sunrise), “Introduction to the Universal Century I”, part III',
};
const SETTING_1979: CanonSource = {
  short: 'Setting notes, 1979',
  full: '“Mobile Suit Gundam setting notes” in Mobile Suit Gundam Complete Works 1 (Sunrise, 1979), pp. 116–123, as Japanese Wikipedia cites them and Gundam Unofficial translates them',
  unverified: true,
};
const OFFICIALS: CanonSource = {
  short: 'Gundam Officials, 2001',
  full: 'Gundam Officials (Kodansha, 2001), pp. 33–35, as Japanese Wikipedia cites it',
  unverified: true,
};
const NOVEL_SOLOMON: CanonSource = {
  short: 'Tomino, Gundam novels',
  full: 'Yoshiyuki Tomino, Mobile Suit Gundam (novels, 1979–81), as Gundam Unofficial translates them',
  unverified: true,
};
const NOVEL_A_BAOA_QU: CanonSource = {
  short: 'Gundam II, 1987',
  full: 'Yoshiyuki Tomino, Mobile Suit Gundam II (Kadokawa, 1987), p. 53, as Japanese Wikipedia cites it',
  unverified: true,
};
const COMMENTARY_42: CanonSource = {
  short: 'gundam-official.com',
  full: 'gundam-official.com, “Native Gundam Remastered”, the commentary on episode 42',
};
const SERIES: CanonSource = {
  short: 'Mobile Suit Gundam, 1979',
  full: 'Mobile Suit Gundam (Sunrise, 1979), episodes 35 (Solomon) and 42–43 (A Baoa Qu)',
};
const MECHABAY: CanonSource = {
  short: 'MechaBay',
  full: 'MechaBay (fan site), its entries for Solomon and A Baoa Qu, no source cited',
  unverified: true,
};

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

/** A colony's length, metres: THE ORIGIN's 36.0 km. */
const COLONY_LENGTH_M = 36_000;

/** How far apart two things sharing a point are drawn, km, along the Moon's motion. */
const SHARED_POINT_KM = 15_000;

interface Side {
  readonly number: number;
  readonly name: string;
  readonly point: 1 | 2 | 3 | 4 | 5;
  readonly orbit: string;
  readonly ahead?: number;
  readonly aliases: readonly string[];
  readonly closed?: boolean;
  readonly note?: string;
}

const SIDES: readonly Side[] = [
  { number: 1, name: 'Zahn', point: 5, orbit: 'a stable orbit about L5, with Side 4', ahead: -SHARED_POINT_KM, aliases: [], note: 'gassed and gone in the One Year War; Solomon in its space' },
  { number: 2, name: 'Hatte', point: 4, orbit: 'a stable orbit about L4, with Side 6', ahead: -SHARED_POINT_KM, aliases: [] },
  { number: 3, name: 'Munzo', point: 2, orbit: 'a halo orbit about L2', aliases: ['Zeon', 'Principality of Zeon', 'Zum City'], closed: true },
  { number: 4, name: 'Moore', point: 5, orbit: 'a stable orbit about L5, with Side 1', ahead: SHARED_POINT_KM, aliases: [] },
  { number: 5, name: 'Loum', point: 1, orbit: 'a halo orbit about L1', aliases: [] },
  { number: 6, name: 'Riah', point: 4, orbit: 'a stable orbit about L4, with Side 2', ahead: SHARED_POINT_KM, aliases: [] },
  { number: 7, name: 'Noa', point: 3, orbit: 'L3, beyond Earth from the Moon; the last built', aliases: [] },
];

function sideRecord(side: Side): FictionShipRecord {
  const where = side.point === 3 ? 'L3, opposite the Moon' : `L${side.point}`;
  return {
    id: `gundam-side-${side.number}`,
    name: `Side ${side.number}`,
    aliases: [side.name, `Side ${side.number} ${side.name}`, 'Gundam colony', 'space colony', ...side.aliases],
    work: GUNDAM,
    kind: 'ship',
    anchorLine: `At the Earth–Moon ${where}, as THE ORIGIN puts Side ${side.number}: one of its colonies drawn`,
    position: 'canon',
    look: { kind: 'ship', design: side.closed === true ? 'colony-closed' : 'colony-open' },
    lengthM: { value: COLONY_LENGTH_M, source: ORIGIN_COLONIES, basis: 'a colony, 36.0 km' },
    placement: {
      kind: 'lagrange',
      planet: 'earth',
      moon: 'moon',
      point: side.point,
      ...(side.ahead === undefined
        ? {}
        : {
            aheadKm: invented(
              side.ahead,
              `Two Sides share L${side.point}: each drawn ${SHARED_POINT_KM.toLocaleString('en')} km from the point, ${side.ahead > 0 ? 'ahead' : 'behind'} along the Moon’s motion, so each can be found.`,
            ),
          }),
    },
    facts: [
      { label: 'Called', value: { value: side.name, source: ORIGIN_SIDES } },
      { label: 'At', value: { value: side.orbit, source: ORIGIN_SIDES } },
      {
        label: 'Colonies',
        value: { value: 'some 36 to 40', source: SETTING_1979 },
        note: 'one drawn, its axis to the Moon: which way they point is not given',
      },
      side.closed === true
        ? { label: 'Type', value: { value: 'closed: no windows, lit by solar plants about it, twice the people', source: ORIGIN_COLONIES } }
        : { label: 'Type', value: { value: 'open: three windows, three mirrors', source: ORIGIN_COLONIES } },
      { label: 'A colony', value: { value: side.closed === true ? '6.41 × 36.0 km' : '6.4 × 36.0 km', source: ORIGIN_COLONIES } },
      { label: 'People', value: { value: 'about 1.3 billion a Side', source: SETTING_1979 } },
      ...(side.note === undefined ? [] : [{ label: 'Fate', value: { value: side.note, source: NOVEL_SOLOMON } }]),
    ],
    realityCheck:
      'Island Three is real as a design: Gerard O’Neill’s of 1974–76, two cylinders 8 km across and 32 km long, spun to Earth’s gravity, with mirrors to light them. None has been built; the largest thing in space, the ISS, is 109 m across. L4 and L5 are stable, as O’Neill chose them for; L1, L2 and L3 are not, and a colony there would have to keep station.',
  };
}

const SOLOMON_WIDTH_M = 20_000;

const SOLOMON: FictionShipRecord = {
  id: 'solomon',
  name: 'Solomon',
  aliases: ['Konpei Island', 'Confeito', 'Solomon fortress'],
  work: GUNDAM,
  kind: 'ship',
  anchorLine: 'At the Earth–Moon L5 point, where Side 1 was, as THE ORIGIN’s map puts it',
  position: 'canon',
  look: { kind: 'ship', design: 'solomon' },
  lengthM: { value: SOLOMON_WIDTH_M, source: MECHABAY, basis: 'some 20 km across' },
  placement: { kind: 'lagrange', planet: 'earth', moon: 'moon', point: 5 },
  facts: [
    { label: 'At', value: { value: 'L5, beside Sides 1 and 4', source: ORIGIN_SIDES } },
    { label: 'Where', value: { value: 'in the space Side 1 had been', source: NOVEL_SOLOMON } },
    { label: 'Was', value: { value: 'an asteroid, brought from the belt to be mined', source: OFFICIALS } },
    { label: 'Fell', value: { value: 'to the Federation, December 0079', source: SERIES }, note: 'its day given as 24, 25 or 27 December' },
    { label: 'Then', value: { value: 'Konpei Island, the Federation’s', source: NOVEL_SOLOMON } },
    { label: 'Size', value: { value: 'some 20 km across', source: MECHABAY }, note: 'no official figure' },
  ],
  realityCheck:
    'Asteroids that size are real -- Eros is 34 km long -- and moving one to the Moon’s orbit has been studied: NASA’s Asteroid Redirect Mission meant to bring a boulder of a few metres, and was cancelled in 2017.',
};

const A_BAOA_QU_LENGTH_M = 13_500;

const A_BAOA_QU: FictionShipRecord = {
  id: 'a-baoa-qu',
  name: 'A Baoa Qu',
  aliases: ['Gate of Zedan', 'A Baoa Qu fortress'],
  work: GUNDAM,
  kind: 'ship',
  anchorLine: 'At the Earth–Moon L2 point, on Earth’s side of Side 3, as the books put it',
  position: 'canon',
  look: { kind: 'ship', design: 'a-baoa-qu' },
  lengthM: { value: A_BAOA_QU_LENGTH_M, source: MECHABAY, basis: 'some 13.5 km from end to end' },
  placement: {
    kind: 'lagrange',
    planet: 'earth',
    moon: 'moon',
    point: 2,
    aheadKm: invented(
      -SHARED_POINT_KM,
      `Side 3 is at L2 too: drawn ${SHARED_POINT_KM.toLocaleString('en')} km behind the point along the Moon’s motion, so each can be found -- the books put it on Earth’s side of Side 3, which is not drawn.`,
    ),
  },
  facts: [
    { label: 'At', value: { value: 'L2, guarding Side 3', source: OFFICIALS } },
    { label: 'Shape', value: { value: 'a disc over a cone, a tower added', source: NOVEL_A_BAOA_QU } },
    { label: 'Seen face on', value: { value: 'a cross, its N and S fields', source: COMMENTARY_42 } },
    { label: 'Was', value: { value: 'two asteroids, brought as colony material', source: OFFICIALS } },
    { label: 'Battle', value: { value: '31 December 0079, the last of the war', source: SERIES } },
    { label: 'Size', value: { value: 'some 13.5 km by 9 km', source: MECHABAY }, note: 'no official figure' },
  ],
  realityCheck:
    'L2 is real, beyond the Moon; China’s Queqiao relays signals from a halo orbit about it to the Moon’s far side. It is unstable, so a fortress there would have to fire its engines to stay.',
};

/** How far from Side 7's colony the mobile suits are drawn, km, ahead along the Moon's motion: clear of its mirrors. */
const SIDE_7_SUITS_KM = 30;

const GUNDAM_UNOFFICIAL: CanonSource = {
  short: 'Gundam Unofficial',
  full: 'Gundam Unofficial (fan site), its specifications for the 1979 series, from the setting notes',
  unverified: true,
};
const EPISODE_1: CanonSource = {
  short: 'Mobile Suit Gundam, ep. 1',
  full: 'Mobile Suit Gundam (Sunrise, 1979), episode 1, “Gundam Rises”, and gundam-official.com’s commentary on it',
};

/** The mobile suits stand facing their star: what faces the camera is lit (fictionPlacement.ts). */
const RX_78_2: FictionShipRecord = {
  id: 'rx-78-2-gundam',
  name: 'RX-78-2 Gundam',
  aliases: ['Gundam', 'RX-78', 'RX-78-2', 'Amuro’s Gundam', 'mobile suit', 'Gundam mobile suit'],
  work: GUNDAM,
  kind: 'ship',
  anchorLine: 'Beside Side 7, where it is first taken out, at the Earth–Moon L3 point',
  position: 'invented',
  look: { kind: 'ship', design: 'rx-78-2' },
  lengthM: { value: 18, source: GUNDAM_UNOFFICIAL, basis: 'its height to the top of its head, 18.0 m' },
  placement: {
    kind: 'lagrange',
    planet: 'earth',
    moon: 'moon',
    point: 3,
    aheadKm: invented(
      SIDE_7_SUITS_KM,
      `Episode 1 has it at Side 7, inside the colony: drawn ${SIDE_7_SUITS_KM} km from the point along the Moon’s motion, outside it, so it can be found. Which way it faces, this app’s: toward the Sun.`,
    ),
  },
  facts: [
    { label: 'Is', value: { value: 'the Federation’s prototype mobile suit, of Operation V', source: EPISODE_1 } },
    { label: 'Pilot', value: { value: 'Amuro Ray, who takes it at Side 7', source: EPISODE_1 } },
    { label: 'Height', value: { value: '18.0 m to the top of its head', source: GUNDAM_UNOFFICIAL } },
  ],
  realityCheck:
    'Bandai has built it life-size: an 18 m RX-78-2 stood in Odaiba, Tokyo, from 2009, and one that moves stood at Yamashita Pier in Yokohama from 2020 to 2024. Neither could leave the ground; in space a machine that size would have no ground to stand on, and no use for legs.',
};

const ZAKU_II: FictionShipRecord = {
  id: 'zaku-ii',
  name: 'Zaku II',
  aliases: ['Zaku', 'MS-06', 'MS-06F', 'Zeon mobile suit'],
  work: GUNDAM,
  kind: 'ship',
  anchorLine: 'Beside Side 7, which Zeon’s Zakus get into, at the Earth–Moon L3 point',
  position: 'invented',
  look: { kind: 'ship', design: 'zaku-ii' },
  lengthM: { value: 17.5, source: GUNDAM_UNOFFICIAL, basis: 'its height to the top of its head, 17.5 m' },
  placement: {
    kind: 'lagrange',
    planet: 'earth',
    moon: 'moon',
    point: 3,
    aheadKm: invented(
      SIDE_7_SUITS_KM + 0.3,
      'Episode 1 has three Zakus get into Side 7: one drawn 300 m beyond the Gundam, so each can be found. Which way it faces, this app’s: toward the Sun.',
    ),
  },
  facts: [
    { label: 'Is', value: { value: 'Zeon’s mobile suit, the one most of its army flies', source: EPISODE_1 } },
    { label: 'At Side 7', value: { value: 'three get in, and one is the Gundam’s first kill', source: EPISODE_1 } },
    { label: 'Height', value: { value: '17.5 m to the top of its head', source: GUNDAM_UNOFFICIAL } },
  ],
  realityCheck:
    'Nothing like it has been built to walk: the largest walking machines are a few metres tall, and a body eighteen metres tall would weigh hundreds of tonnes on legs that could not carry it.',
};

export const GUNDAM_SHIPS: readonly FictionShipRecord[] = [...SIDES.map(sideRecord), SOLOMON, A_BAOA_QU, RX_78_2, ZAKU_II];
