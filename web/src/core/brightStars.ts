/**
 * What is measured of the sky's famous stars beyond what the star catalogue holds -- their
 * size, mass and light, what kind of star each is and why it is known -- for the info panel of
 * the catalogue star each one is (starBodies.ts, StarFacts.tsx). Polaris, Deneb, Altair,
 * Spica, Regulus, Fomalhaut, Mira, Algol, Castor, Orion's Belt, Canopus, Arcturus, Aldebaran,
 * Betelgeuse, Rigel, Antares, Vega and Achernar: each is a 3D star already,
 * named by the IAU (wgsn.ts), found by search and gone to as any star is; this adds the facts.
 * Joined by Hipparcos number, which every one of them has among its designations.
 *
 * Each number is its paper's, and a size or a light is at the distance that paper took, which
 * is said where it is not the catalogue's. Where a star's distance is in dispute -- Polaris,
 * Deneb, the Belt -- the panel says so and names the other measurements; the catalogue's stays
 * the one it is drawn at, except the Belt's, which the catalogue has from the literature
 * (tools/src/stars/build3d.ts OVERRIDES): Alnilam's from its association, its own parallax
 * being no distance; Alnitak's from its companion's light (Hummel et al. 2013); Mintaka's from
 * its faint member delta Ori C's Gaia parallax (Oplištilová et al. 2023, 2301.10290).
 *
 * Drawn as a disc of its measured size wherever that size is the star's alone: from its angular
 * diameter, at the distance the catalogue draws it at -- so from here it looks the size it was
 * measured, whatever the dispute over how far it is (Deneb, Betelgeuse) -- or from its radius where
 * the paper took the catalogue's distance. A fast rotator is drawn flattened, its pole where it was
 * imaged pointing (Altair, Regulus, Vega, Achernar). Mira's size changes by a fifth over its cycle:
 * drawn at one measure near maximum. Close multiples, one point in the catalogue for two to four
 * stars, are drawn star by star on their orbits instead (multipleStars.ts) -- Spica, Algol,
 * Castor, Alnitak, Polaris, and Capella and Procyon besides; Alnilam is single, and Mintaka,
 * its outer orbit preliminary, stays a point.
 *
 * ## Sources, by arXiv number where there is one
 *
 * Evans et al. 2024 (2407.09641); Bond et al. 2018 (1712.08139); Schiller & Przybilla 2008
 * (0712.0040); Monnier et al. 2007 (0706.0867); Tkachenko et al. 2016; McAlister et al. 2005
 * (astro-ph/0501261); Gies et al. 2020; Mamajek 2012 (1206.6353); MacGregor et al. 2017
 * (1705.05867); Woodruff et al. 2004 (astro-ph/0404248); Martin et al. 2007; Baron et al. 2012
 * (1205.0754); Torres et al. 2022 (2210.16322); Hummel et al. 2013 (1306.0330); Oplištilová et
 * al. 2025 (2507.02276); Shenar et al. 2015 (1503.03476); Domiciano de Souza et al. 2021
 * (2109.07153); Lacour et al. 2008 (0804.0192); Richichi & Roccatagliata 2005 (astro-ph/0502181);
 * Montargès et al. 2014 (1408.2994); Baines et al. 2018 (1712.08109); Ohnaka et al. 2013 (1304.4800);
 * Aufdenberg et al. 2002 (astro-ph/0201218); Wittkowski et al. 2016 (1601.02368); Monnier et al. 2012
 * (1211.6055); Bouchaud et al. 2020 (1912.03138); Che et al. 2011 (1105.0740); Kervella et al. 2022
 * (2209.07537).
 */

export interface BrightStar {
  readonly hip: number;
  /** Its IAU name, the catalogue's display name. */
  readonly name: string;
  /** What kind of star: "Classical Cepheid", "Eclipsing triple". */
  readonly type: string;
  /** Measured facts, label and value, as the panel shows them. */
  readonly rows: readonly (readonly [string, string])[];
  /** Why it is known. */
  readonly note: string;
  /** Where its distance is disputed or other than its own parallax: what else is measured. */
  readonly distanceNote: string | null;
  /** Where the catalogue's distance is a published one: whose, in a few words. */
  readonly distanceSource?: string;
  /** Whose facts the rows are. */
  readonly reference: string;
  /**
   * A disc of its measured size, and its mass where measured (starBodies.ts), as the header says:
   * its radius, where the paper's distance is the catalogue's, or its angular diameter, made a
   * radius at the distance it is drawn at -- so from Earth it looks the size it was measured.
   */
  readonly disc?: StarDisc;
  /** A fast rotator's flattening and where its pole points, as interferometry imaged it. */
  readonly spin?: StarSpin;
}

/**
 * How a fast rotator is flattened and turned. The pole is given as the papers give it: its
 * inclination to the line of sight and the position angle on the sky of its projection, east of
 * north. Which end is north is not measured for most -- Achernar's paper names its visible pole --
 * and a spheroid is the same either way; nor is which way it turns, so it is drawn turning
 * counter-clockwise about the pole given.
 */
export interface StarSpin {
  readonly polarOverEquatorial: number;
  readonly inclinationDeg: number;
  readonly poleAngleDeg: number;
  readonly periodHours: number;
}

export type StarDisc =
  | { readonly radiusSun: number; readonly massSun: number | null }
  | { readonly angularDiameterMas: number; readonly massSun: number | null };

/** km in a parsec, and in the Sun's radius. */
const PC_KM = 30_856_775_814_913.673;
const SOLAR_RADIUS_KM = 695_700;
const MAS = Math.PI / 180 / 3_600_000;

const DEG = Math.PI / 180;
/** The J2000 obliquity, IAU 1976, as orientation.ts takes it. */
const OBLIQUITY_DEG = 23.439291111111111;

/**
 * A fast rotator's pole, ICRF equatorial right ascension and declination, degrees, from where the
 * star is (ecliptic J2000, any length, about the Sun) and its spin: tipped `inclinationDeg` from the
 * line of sight toward the Sun, toward `poleAngleDeg` east of north on the sky.
 */
export function spinPoleRaDec(eclipticPosition: { x: number; y: number; z: number }, spin: StarSpin): {
  raDeg: number;
  decDeg: number;
} {
  const e = OBLIQUITY_DEG * DEG;
  const n = Math.hypot(eclipticPosition.x, eclipticPosition.y, eclipticPosition.z);
  const x = eclipticPosition.x / n;
  const y = (eclipticPosition.y * Math.cos(e) - eclipticPosition.z * Math.sin(e)) / n;
  const z = (eclipticPosition.y * Math.sin(e) + eclipticPosition.z * Math.cos(e)) / n;
  const ra = Math.atan2(y, x);
  const dec = Math.asin(z);
  // North and east on the sky at the star.
  const north = [-Math.sin(dec) * Math.cos(ra), -Math.sin(dec) * Math.sin(ra), Math.cos(dec)];
  const east = [-Math.sin(ra), Math.cos(ra), 0];
  const pa = spin.poleAngleDeg * DEG;
  const i = spin.inclinationDeg * DEG;
  const out = [x, y, z];
  const pole = [0, 1, 2].map(
    (k) => Math.sin(i) * (Math.cos(pa) * north[k]! + Math.sin(pa) * east[k]!) - Math.cos(i) * out[k]!,
  );
  return {
    raDeg: ((Math.atan2(pole[1]!, pole[0]!) / DEG) % 360 + 360) % 360,
    decDeg: Math.asin(Math.max(-1, Math.min(1, pole[2]!))) / DEG,
  };
}

/** A disc's radius, km, the star drawn `distancePc` from the Sun. */
export function discRadiusKm(disc: StarDisc, distancePc: number): number {
  return 'radiusSun' in disc ? disc.radiusSun * SOLAR_RADIUS_KM : (disc.angularDiameterMas * MAS * distancePc * PC_KM) / 2;
}

const OPLISTILOVA = 'Oplištilová et al. 2025, A&A 704, A204';

export const BRIGHT_STARS: readonly BrightStar[] = [
  {
    hip: 11767,
    name: 'Polaris',
    type: 'Classical Cepheid',
    rows: [
      ['Radius', '46.3 R☉, at 136.9 pc'],
      ['Mass', '5.13 M☉, by its companion’s orbit'],
      ['Pulsation', 'every 3.97 days'],
    ],
    note: 'The pole star, 0.74° from the north celestial pole in 2000, and the nearest Cepheid: it swells and shrinks every 3.97 days. A companion 29.4 years about it weighs it.',
    distanceNote:
      'Disputed: 133 pc here (Hipparcos); 136.9 by its companion Polaris B’s Gaia parallax, which Evans et al. take; 160 by Hubble’s (Bond et al. 2018).',
    reference: 'Evans et al. 2024, ApJ 971, 190 (CHARA)',
    // θ_LD 3.143 ± 0.027 mas (CHARA/MIRC-X, Evans et al. 2024): 44.8 R☉ at the catalogue's 133 pc.
    disc: { angularDiameterMas: 3.143, massSun: 5.13 },
  },
  {
    hip: 102098,
    name: 'Deneb',
    type: 'White supergiant',
    rows: [
      ['Radius', '203 R☉, at 802 pc'],
      ['Mass', '19 M☉, from its spectrum'],
      ['Luminosity', '196,000 L☉, at 802 pc'],
      ['Temperature', '8,525 K'],
    ],
    note: 'Among the most luminous stars the eye sees unaided: the farthest of the sky’s brightest, and how far is not known well.',
    distanceNote:
      'Uncertain: Hipparcos’s parallax, 2.31 ± 0.32 mas, gives 433 pc, drawn here; as a member of the Cygnus OB7 association, 802 ± 66 pc, at which its size and light are.',
    reference: 'Schiller & Przybilla 2008, A&A 479, 849',
    // θ_Ross 2.32 ± 0.06 mas (NPOI, Aufdenberg et al. 2002, ApJ 570, 344): 108 R☉ at the 433 pc drawn,
    // its size as seen from here; 200 at the 802 pc its spectrum suggests.
    disc: { angularDiameterMas: 2.32, massSun: 19 },
  },
  {
    hip: 97649,
    name: 'Altair',
    type: 'Fast rotator',
    rows: [
      ['Radius', '2.01 R☉ at the equator, 1.57 at the poles'],
      ['Mass', '1.86 M☉'],
      ['Spin', 'once in 7 h 46 min'],
      ['Temperature', '8,620 K at the poles, 6,780 K at the equator'],
    ],
    note: 'So fast a spinner it is flattened, its equator darker and cooler than its poles: among the first stars beyond the Sun imaged across their surface (Monnier et al. 2007).',
    distanceNote: null,
    reference: 'Bouchaud et al. 2020, A&A 633, A78 (VLTI and CHARA)',
    // Req 2.008 ± 0.006, Rpol 1.565 ± 0.014 R☉ at the catalogue's 5.13 pc; i 50.65 ± 1.23°, the projected
    // axis at PA 301.13 ± 0.34°.
    disc: { radiusSun: 2.008, massSun: 1.86 },
    spin: { polarOverEquatorial: 1.565 / 2.008, inclinationDeg: 50.65, poleAngleDeg: 301.13, periodHours: 7 + 46 / 60 },
  },
  {
    hip: 65474,
    name: 'Spica',
    type: 'Close binary',
    rows: [
      ['Masses', '11.4 and 7.2 M☉'],
      ['Radii', '7.5 and 3.7 R☉'],
      ['Orbit', '4.01 days'],
    ],
    note: 'Two hot stars so close that each pulls the other out of round; the brighter pulsates, a β Cephei star. Each drawn on their orbit.',
    distanceNote: null,
    reference: 'Tkachenko et al. 2016, MNRAS 458, 1964',
  },
  {
    hip: 49669,
    name: 'Regulus',
    type: 'Fast rotator',
    rows: [
      ['Radius', '4.21 R☉ at the equator, 3.22 at the poles'],
      ['Mass', '4.15 M☉'],
      ['Spin', '96% of its break-up speed, once in 14.6 hours'],
      ['Temperature', '14,520 K at the poles, 11,010 K at the equator'],
    ],
    note: 'Spinning so fast its equator is a third wider than its poles, and seen almost equator-on. A white dwarf in the making circles it every 40 days (Gies et al. 2020, ApJ 902, 25), too faint to draw.',
    distanceNote: null,
    reference: 'Che et al. 2011, ApJ 732, 68 (CHARA/MIRC)',
    // Req 4.21, Rpol 3.22 R☉ at 24.31 pc, the catalogue's; i 86.3°, the pole at PA 258°.
    disc: { radiusSun: 4.21, massSun: 4.15 },
    spin: { polarOverEquatorial: 3.22 / 4.21, inclinationDeg: 86.3, poleAngleDeg: 258, periodHours: 24 / 1.64 },
  },
  {
    hip: 113368,
    name: 'Fomalhaut',
    type: 'Star with a debris disc',
    rows: [
      ['Radius', '1.84 R☉'],
      ['Mass', '1.92 M☉'],
      ['Luminosity', '16.6 L☉'],
      ['Age', '440 ± 40 Myr'],
      ['Debris ring', 'from 136 AU, 13.5 AU wide (ALMA)'],
    ],
    note: 'Ringed by a belt of dust and ice, not drawn (MacGregor et al. 2017, ApJ 842, 8). TW Piscis Austrini is its wide companion.',
    distanceNote: null,
    reference: 'Mamajek 2012, ApJ 754, L20',
    disc: { radiusSun: 1.842, massSun: 1.92 },
  },
  {
    hip: 10826,
    name: 'Mira',
    type: 'Long-period variable',
    rows: [
      ['Radius', '332 to 402 R☉ through its cycle, at 107 pc'],
      ['Cycle', 'about 332 days'],
    ],
    note: 'The prototype of its class: a red giant that swells and shrinks, from V 2 to 10 and back. A tail of shed gas 13 light years long trails it (Martin et al. 2007, Nature 448, 780).',
    distanceNote: 'Its size is at 107 pc, the distance Woodruff et al. took; 92 pc here (Hipparcos).',
    reference: 'Woodruff et al. 2004, A&A 421, 703 (VLTI)',
    // Rosseland diameter 31.1 ± 3.7 mas in K near its maximum light (Wittkowski et al. 2016, A&A 587, A12),
    // between Woodruff et al.'s 28.9 and 34.9 over the cycle: 306 R☉ at the catalogue's 92 pc.
    disc: { angularDiameterMas: 31.1, massSun: null },
  },
  {
    hip: 14576,
    name: 'Algol',
    type: 'Eclipsing triple',
    rows: [
      ['Masses', '3.17, 0.70 and 1.76 M☉'],
      ['Radii', '2.73, 3.48 and 1.73 R☉'],
      ['Orbits', '2.867 days, and 680 days for the third'],
    ],
    note: 'The Demon Star: every 2 days 21 hours its dim subgiant passes in front of the bright star and it fades for hours. Its two orbits are at right angles; each star is drawn on its own.',
    distanceNote: null,
    reference: 'Baron et al. 2012, ApJ 752, 20 (CHARA)',
  },
  {
    hip: 36850,
    name: 'Castor',
    type: 'Sextuple star',
    rows: [
      ['Stars', 'six: three pairs'],
      ['Orbits', 'A–B about 450 years; A 9.2 days; B 2.9 days'],
      ['Age', '290 Myr'],
    ],
    note: 'Two close pairs, Castor A and B, about each other; and YY Geminorum, a pair of red dwarfs that eclipse each other, 71″ away. Castor’s four stars drawn on their orbits; YY Geminorum is a star of its own here.',
    distanceNote: null,
    reference: 'Torres et al. 2022, ApJ 941, 8 (CHARA)',
  },
  {
    hip: 26727,
    name: 'Alnitak',
    type: 'O supergiant, triple',
    rows: [['Masses', '14.0 and 7.4 M☉, the inner pair']],
    note: 'The eastern star of Orion’s Belt: a hot supergiant and its companion, 7 years about each other.',
    distanceNote:
      'Drawn at 387 ± 54 pc, from its companion ζ Ori B’s brightness, which Hummel et al. adopt. Its orbit gives 294 ± 21, from small velocities; Hipparcos 225, a fit blind to the orbit. Orion OB1b: 384 ± 8 (Oplištilová et al. 2025).',
    distanceSource: 'Hummel et al. 2013, photometric',
    reference: 'Hummel et al. 2013, A&A 554, A52 (NPOI)',
  },
  {
    hip: 26311,
    name: 'Alnilam',
    type: 'Blue supergiant',
    rows: [
      ['Radius', '27.6 R☉'],
      ['Mass', '28.4 M☉'],
      ['Temperature', '25,000 K'],
    ],
    note: 'The middle star of Orion’s Belt, spinning near break-up.',
    distanceNote:
      'Its own parallax, 1.65 ± 0.45 mas (Hipparcos), is no distance; its association’s, Orion OB1b, from Gaia: 384 ± 8 pc.',
    distanceSource: 'Orion OB1b’s',
    reference: OPLISTILOVA,
  },
  {
    hip: 25930,
    name: 'Mintaka',
    type: 'Eclipsing triple',
    rows: [['Orbit', '5.73 days, the eclipsing pair']],
    note: 'The western star of Orion’s Belt: an O giant and a smaller star eclipse each other; a third star farther out.',
    distanceNote:
      'Drawn at 381 ± 8 pc, the Gaia parallax of its faint member δ Ori C (Oplištilová et al. 2023), where its stars fit (Shenar et al. 2015). Hipparcos gave 212.',
    distanceSource: 'δ Ori C’s, Gaia DR3',
    reference: 'Shenar et al. 2015, ApJ 809, 135',
  },
  {
    hip: 30438,
    name: 'Canopus',
    type: 'Bright giant',
    rows: [
      ['Radius', '73.2 R☉'],
      ['Mass', '9.81 M☉'],
      ['Luminosity', 'about 16,600 L☉'],
      ['Angular diameter', '7.18 mas (VLTI)'],
    ],
    note: 'The second brightest star in the night sky, after Sirius, and a guide star for spacecraft finding their way. In Frank Herbert’s Dune, Arrakis goes round it.',
    distanceNote: null,
    reference: 'Domiciano de Souza et al. 2021, A&A 654, A19 (VLTI)',
    disc: { angularDiameterMas: 7.184, massSun: 9.81 },
  },
  {
    hip: 69673,
    name: 'Arcturus',
    type: 'Red giant',
    rows: [
      ['Angular diameter', '20.91 mas'],
      ['Radius', '25.3 R☉'],
      ['Mass', '1.08 M☉'],
    ],
    note: 'The brightest star of the northern sky, an old giant of the galaxy’s thick disc passing through the Sun’s neighbourhood fast.',
    distanceNote: null,
    reference: 'Lacour et al. 2008, A&A 485, 561 (IOTA); mass Ramírez & Allende Prieto 2011, ApJ 743, 135',
    // θ_LD 20.91 ± 0.21 mas in H: 25.3 R☉ at the catalogue's 11.26 pc. Round to 1.7e-3 (Lacour et al.).
    disc: { angularDiameterMas: 20.91, massSun: 1.08 },
  },
  {
    hip: 21421,
    name: 'Aldebaran',
    type: 'Red giant',
    rows: [
      ['Angular diameter', '20.58 mas'],
      ['Radius', '45.2 R☉'],
      ['Mass', '1.16 M☉, by its oscillations'],
    ],
    note: 'The eye of Taurus, in front of the Hyades cluster but not of it, at less than half its distance.',
    distanceNote: null,
    reference: 'Richichi & Roccatagliata 2005, A&A 433, 305; mass Farr et al. 2018, ApJL 865, L20',
    // θ_LD 20.58 ± 0.03 mas, lunar occultations and interferometry: 45.2 R☉ at the catalogue's 20.43 pc.
    disc: { angularDiameterMas: 20.58, massSun: 1.16 },
  },
  {
    hip: 27989,
    name: 'Betelgeuse',
    type: 'Red supergiant',
    rows: [
      ['Angular diameter', '42.28 mas'],
      ['Radius', '694 R☉ here'],
      ['Mass', '16.5 to 19 M☉, by models'],
    ],
    note: 'Orion’s shoulder, so large that in the Sun’s place it would reach past Mars. It dimmed by more than a magnitude in 2019–20, behind dust it threw off; its size did not change.',
    distanceNote: 'Drawn at 153 pc (Hipparcos); 168 by its pulsation and models (Joyce et al. 2020), at which it is 764 R☉.',
    reference: 'Montargès et al. 2014, A&A 572, A17 (VLTI/AMBER); Joyce et al. 2020, ApJ 902, 63',
    // θ_LD 42.28 ± 0.43 mas in K (power-law limb darkening): 694 R☉ at the catalogue's 153 pc. Spotted and
    // lopsided in places (Montargès et al. 2016, 2021), round to a few per cent.
    disc: { angularDiameterMas: 42.28, massSun: null },
  },
  {
    hip: 24436,
    name: 'Rigel',
    type: 'Blue supergiant',
    rows: [
      ['Angular diameter', '2.61 mas'],
      ['Radius', '74 R☉'],
      ['Mass', '21 M☉, by models'],
    ],
    note: 'Orion’s foot, a young blue supergiant. Rigel B and C, a close pair of their own, lie some 2,000 AU off.',
    distanceNote: null,
    reference: 'Baines et al. 2018, AJ 155, 30 (NPOI); mass Przybilla et al. 2006, A&A 445, 1099',
    // θ_LD 2.606 ± 0.009 mas at 550-850 nm: 74.1 R☉ at the catalogue's 265 pc, as Baines et al. find.
    disc: { angularDiameterMas: 2.606, massSun: 21 },
  },
  {
    hip: 80763,
    name: 'Antares',
    type: 'Red supergiant',
    rows: [
      ['Angular diameter', '37.38 mas'],
      ['Radius', '682 R☉ here'],
      ['Mass', 'about 15 M☉'],
    ],
    note: 'The heart of Scorpius, “rival of Mars” for its colour. Its surface is a few huge boiling cells, imaged by the VLTI; a hot blue companion, Antares B, lies about 550 AU away.',
    distanceNote: null,
    reference: 'Ohnaka et al. 2013, A&A 555, A24 (VLTI/AMBER)',
    // θ_LD 37.38 ± 0.06 mas in K: 682 R☉ at the catalogue's 170 pc. Its cells make it a little different
    // across each way (Montargès et al. 2017); round to about 1%.
    disc: { angularDiameterMas: 37.38, massSun: 15 },
  },
  {
    hip: 91262,
    name: 'Vega',
    type: 'Fast rotator, seen pole-on',
    rows: [
      ['Radius', '2.73 R☉ at the equator, 2.42 at the poles'],
      ['Mass', '2.15 M☉'],
      ['Spin', 'once in 17 hours, 77% of its break-up rate'],
      ['Temperature', '10,070 K at the poles, 8,910 K at the equator'],
    ],
    note: 'Long the zero of the magnitude scale. We look at it almost down its pole, so its flattening hides from us. Ringed by dust: the first such disc found round another star (IRAS, 1983).',
    distanceNote: null,
    reference: 'Monnier et al. 2012, ApJL 761, L3 (CHARA/MIRC)',
    // Model 3: Req 1.651 ± 0.004, Rpol 1.465 ± 0.007 mas (angular radii), 2.726 R☉ at the catalogue's
    // 7.68 pc; i 6.2 ± 0.4°. The pole's PA, -58 ± 6°, is fragile -- Peterson et al. 2006 found 8.6° --
    // and 6° from the line of sight it hardly turns the shape seen.
    disc: { angularDiameterMas: 2 * 1.651, massSun: 2.15 },
    spin: { polarOverEquatorial: 1.465 / 1.651, inclinationDeg: 6.2, poleAngleDeg: -58, periodHours: 0.71 * 24 },
  },
  {
    hip: 7588,
    name: 'Achernar',
    type: 'Fast rotator, Be star',
    rows: [
      ['Radius', '9.16 R☉ at the equator, 6.8 at the poles'],
      ['Mass', '6.0 M☉, by its companion’s orbit'],
      ['Spin', '299 km/s at the equator, near its break-up rate'],
      ['Companion', 'Achernar B, 2.0 M☉, on a 7-year orbit'],
    ],
    note: 'Among the flattest stars known, its equator a third wider than its poles; now and then it sheds a disc of gas from its equator, as Be stars do.',
    distanceNote: null,
    reference: 'Domiciano de Souza et al. 2014, A&A 569, A10 (VLTI); Kervella et al. 2022, A&A 667, A111',
    // Req 9.16 ± 0.23 R☉, Req/Rpol 1.35 ± 0.07; i 60.6°, its visible pole at PA 216.9 ± 0.4° -- as Faes et al.
    // 2015 and Kervella et al. 2022 quote Domiciano de Souza et al. 2014, whose own page could not be read,
    // nor so the distance it took (the catalogue's is 42.75 pc). Period from 299 km/s at 9.16 R☉.
    disc: { radiusSun: 9.16, massSun: 5.99 },
    spin: {
      polarOverEquatorial: 1 / 1.35,
      inclinationDeg: 60.6,
      poleAngleDeg: 216.9,
      periodHours: (2 * Math.PI * 9.16 * 695_700) / 298.8 / 3600,
    },
  },
];

const byHip = new Map(BRIGHT_STARS.map((star) => [star.hip, star]));

/** The facts of a star by its designations ("HIP 11767" among them), or null. */
export function brightStarOf(designations: readonly string[]): BrightStar | null {
  for (const designation of designations) {
    const hip = /^HIP (\d+)$/.exec(designation);
    if (hip !== null) {
      return byHip.get(Number(hip[1])) ?? null;
    }
  }
  return null;
}
