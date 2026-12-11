import type {
  CanonSource,
  FictionRecord,
  FictionShipRecord,
  FictionStarRecord,
  FictionValue,
  FictionWork,
} from './fiction.ts';
import { idSeed, seededRandom } from './seeded.ts';
import type { Vec3 } from './vec3.ts';

/**
 * Star Wars (Phase F): the two Death Stars, each at the world its battle was fought over -- the
 * first at Yavin, the second over the forest moon of Endor -- the Millennium Falcon beside the first,
 * and the films' best-known worlds, Tatooine to Kashyyyk, each about its star -- in a galaxy of their own.
 *
 * ## The galaxy, which is the one thing invented outright
 *
 * The canon places its galaxy nowhere: "a long time ago in a galaxy far, far away" is all it says.
 * Things with no place in our sky get an invented one, fixed and said to be invented (agreed with
 * Maxi 2026-11-21). So the galaxy is a real one, picked by a rule from Laniakea's catalogue
 * (tools/src/laniakea/, galaxies.bin) and then by a seed:
 *  - a spiral, de Vaucouleurs T 3 to 6 (Sb to Scd: the canon's map shows a spiral);
 *  - at its own Cosmicflows-4 distance (flag DISTANCE_OWN), not a group's or a redshift's;
 *  - with a position angle and an inclination, so its disc can be laid out;
 *  - a D25 diameter within 10 % of the canon's 120,000 light years (from its half-light radius
 *    over the late types' calibrated 0.493, laniakea.json calibration.halfLightPerR25).
 * 595 galaxies pass; sorted by PGC number, the one at idSeed('star-wars-galaxy') mod 595 is PGC
 * 66273, ESO 107-11, an Sc spiral in Pavo, 480 million light years away by its Tully-Fisher
 * distance. Its numbers below are the catalogue's, copied; starWars.test.ts picks again from the
 * data where it is present and checks that the same galaxy comes out.
 *
 * ## Where the systems are in it: the canon's own map
 *
 * The starwars.com galaxy map (its appendix "Star Systems of the Galaxy") gives each system a
 * square of a grid, lettered west to east and numbered north to south, at 5,000 light years a
 * square; the Deep Core, the centre, is about L-11. Yavin is P-6, Endor H-16 -- each some 32,000
 * light years from the centre, on opposite sides. Each system is put at the middle of its square,
 * in the disc's plane. Laid onto the real galaxy, the map's centre on the galaxy's centre; how the
 * map is turned in the disc, which way round it is, and which side of the disc faces us are not
 * the catalogue's to say, and are seeded (idSeed('star-wars-map')).
 *
 * ## Precision
 *
 * 480 million light years is 4.5e21 km, where a double resolves about a million kilometres. So
 * only the stars are placed in the Sun's frame; every world and station hangs off its star in the
 * frame tree, and the camera sees them relative to one another (EphemerisStore.stateRelativeTo
 * sums only the links below the common ancestor) -- kilometres, not millions of them.
 *
 * Kept free of three.js and the store; types only from fiction.ts, which gathers these records,
 * so there is no import cycle.
 */

// --- Sources -----------------------------------------------------------------------------------

export const STAR_WARS: FictionWork = { title: 'Star Wars', creator: 'George Lucas', year: 1977, medium: 'film' };

/**
 * Read in the original: the films' dialogue (the scripts, checked against the films), the
 * starwars.com galaxy map, and the 2009 starwars.com Databank (Internet Archive). The rest are the
 * official reference books as Wookieepedia's footnotes cite them, the books themselves not read:
 * shown unverified.
 */
const A_NEW_HOPE: CanonSource = {
  short: 'A New Hope, 1977',
  full: 'Star Wars: Episode IV – A New Hope (George Lucas, 1977), dialogue',
};
const RETURN_OF_THE_JEDI: CanonSource = {
  short: 'Return of the Jedi, 1983',
  full: 'Star Wars: Episode VI – Return of the Jedi (Richard Marquand, 1983), dialogue and script',
};
const GALAXY_MAP: CanonSource = {
  short: 'starwars.com galaxy map',
  full:
    'starwars.com, “Star Wars Galaxy Map”, appendix “Star Systems of the Galaxy” (grid squares; 1 square = 5,000 light years), ' +
    'cdnvideo.dolimg.com/cdn_assets/02834527f17e4165d39a069a88161e5e330cd883.pdf',
};
const DATABANK_2009: CanonSource = {
  short: 'starwars.com Databank, 2009',
  full:
    'starwars.com Databank, “Death Star” (2009, via the Internet Archive): “Size: 160 kilometers in diameter”; ' +
    'also James Luceno, Catalyst (Del Rey, 2016) and Pablo Hidalgo, Rogue One: The Ultimate Visual Guide (DK, 2016), as cited',
};
function wikiCited(short: string, full: string): CanonSource {
  return { short, full: `${full}, as Wookieepedia cites it`, unverified: true };
}
const ROTJ_JUNIOR = wikiCited('ROTJ junior novel, 2017', 'Ryder Windham, Return of the Jedi junior novelisation (Egmont, 2017)');
const ANH_JUNIOR = wikiCited('ANH junior novel', 'A New Hope junior novelisation (Egmont)');
const COMPLETE_LOCATIONS_2016 = wikiCited('Complete Locations, 2016', 'Star Wars: Complete Locations (DK, 2016)');
const COMPLETE_LOCATIONS_2025 = wikiCited('Complete Locations, 2025', 'Star Wars: Complete Locations, New Edition (DK, 2025)');
const ROGUE_ONE_GUIDE = wikiCited('Rogue One Visual Guide', 'Pablo Hidalgo, Rogue One: The Ultimate Visual Guide (DK, 2016)');
const ABSOLUTELY_EVERYTHING = wikiCited(
  'Absolutely Everything…, 2015',
  'Star Wars: Absolutely Everything You Need to Know (DK, 2015)',
);
const EXPLORERS_GUIDE = wikiCited('Galactic Explorer’s Guide', 'Star Wars: The Galactic Explorer’s Guide');
const TROS_DICTIONARY = wikiCited('TROS Visual Dictionary, 2019', 'Star Wars: The Rise of Skywalker: The Visual Dictionary (DK, 2019)');
const ULTIMATE_STAR_WARS = wikiCited('Ultimate Star Wars, 2015', 'Ultimate Star Wars (DK, 2015)');
const TFA_CROSS_SECTIONS = wikiCited(
  'TFA Incredible Cross-Sections, 2015',
  'Jason Fry, Star Wars: The Force Awakens: Incredible Cross-Sections (DK, 2015)',
);
const FALCON_ENCYCLOPEDIA = wikiCited('Star Wars Encyclopedia (Altaya)', 'Star Wars Encyclopedia (Altaya partwork), “Millennium Falcon”');
const MILLENNIUM_FALCON_34 = wikiCited('Build the Millennium Falcon #34', 'Star Wars: Build the Millennium Falcon, issue 34 (partwork)');

/** Invented for good: the canon is read, and silent on it. Local, so nothing is imported at runtime from fiction.ts. */
function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

// --- The galaxy --------------------------------------------------------------------------------

/** The catalogue's record of the galaxy the Star Wars galaxy is put at (Laniakea galaxies.bin, copied). */
export const STAR_WARS_GALAXY = {
  pgc: 66273,
  name: 'ESO 107-11',
  /** Scene frame (heliocentric, ecliptic J2000), parsecs, at its comoving distance; the record's float32 values. */
  positionPc: { x: 45_107_824, y: -90_825_896, z: -106_525_576 },
  /** Of the major axis, degrees east of north (HyperLEDA). */
  positionAngleDeg: 94.51,
  /** 0 face-on (HyperLEDA). */
  inclinationDeg: 64.44,
  /** De Vaucouleurs type: Sc. */
  tType: 5.1,
  /** D25, light years: from its half-light radius (estimated, see above). */
  diameterLy: 120_612,
  /** Its own Cosmicflows-4 distance: Tully-Fisher. */
  distanceMethod: 'Tully-Fisher (Cosmicflows-4)',
  redshift: 0.03623,
} as const;

/** The pick's rule, for the test and the About. */
export const STAR_WARS_GALAXY_RULE = {
  seedId: 'star-wars-galaxy',
  tMin: 3,
  tMax: 6,
  diameterLy: 120_000,
  tolerance: 0.1,
  halfLightPerR25: 0.493,
  candidates: 595,
} as const;

export const LY_KM = 9_460_730_472_580.8;
export const PC_KM = 30_856_775_814_913.673;

/** The canon's grid: 5,000 light years a square; the centre, the Deep Core, at L-11. */
export const MAP_SQUARE_LY = 5_000;
const MAP_CENTRE = { column: 'L', row: 11 } as const;

/** A square's middle on the canon's map, light years east (+x) and north (+y) of the centre. */
export function mapSquareLy(square: string): { readonly east: number; readonly north: number } {
  const match = /^([A-W])-(\d{1,2})$/.exec(square);
  if (match === null) throw new Error(`Not a map square: ${square}`);
  const column = match[1]!.charCodeAt(0) - MAP_CENTRE.column.charCodeAt(0);
  const row = Number(match[2]) - MAP_CENTRE.row;
  // Letters run west to east; numbers north to south.
  return { east: column * MAP_SQUARE_LY, north: -row * MAP_SQUARE_LY };
}

/** IAU 1976 obliquity, the scene frame's tilt from the ICRS. */
const OBLIQUITY_RAD = (84_381.448 / 3_600) * (Math.PI / 180);

function unit(v: Vec3): Vec3 {
  const length = Math.hypot(v.x, v.y, v.z);
  return { x: v.x / length, y: v.y / length, z: v.z / length };
}
function cross(a: Vec3, b: Vec3): Vec3 {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}
function combine(a: number, u: Vec3, b: number, v: Vec3): Vec3 {
  return { x: a * u.x + b * v.x, y: a * u.y + b * v.y, z: a * u.z + b * v.z };
}

/**
 * The galaxy's disc and the map laid on it, in the scene frame: `east` and `north` the map's
 * directions, `normal` the disc's pole. The major axis lies along the catalogue's position angle on
 * the sky; the disc is tipped from face-on by the inclination about it, toward a side the seed
 * picks; the map is turned in the disc by a seeded angle and, by the seed, mirrored.
 */
export function galaxyMapFrame(): { readonly east: Vec3; readonly north: Vec3; readonly normal: Vec3 } {
  const g = STAR_WARS_GALAXY;
  const along = unit({ x: g.positionPc.x, y: g.positionPc.y, z: g.positionPc.z });
  const pole: Vec3 = { x: 0, y: Math.sin(OBLIQUITY_RAD), z: Math.cos(OBLIQUITY_RAD) };
  const skyEast = unit(cross(pole, along));
  const skyNorth = cross(along, skyEast);
  const pa = (g.positionAngleDeg * Math.PI) / 180;
  const major = combine(Math.cos(pa), skyNorth, Math.sin(pa), skyEast);
  const minor = combine(-Math.sin(pa), skyNorth, Math.cos(pa), skyEast);
  const random = seededRandom(idSeed('star-wars-map'));
  const nearSide = random() < 0.5 ? 1 : -1;
  const turn = 2 * Math.PI * random();
  const mirrored = random() < 0.5;
  const i = (g.inclinationDeg * Math.PI) / 180;
  const toward: Vec3 = { x: -along.x, y: -along.y, z: -along.z };
  const normal = unit(combine(Math.cos(i), toward, nearSide * Math.sin(i), minor));
  const inPlane = cross(normal, major);
  const east = combine(Math.cos(turn), major, Math.sin(turn), inPlane);
  const northUnmirrored = combine(-Math.sin(turn), major, Math.cos(turn), inPlane);
  const north = mirrored ? { x: -northUnmirrored.x, y: -northUnmirrored.y, z: -northUnmirrored.z } : northUnmirrored;
  return { east, north, normal };
}

/**
 * Where a square's middle is, km from the Sun, scene frame: the galaxy's centre plus the map's offset --
 * and `within`, light years east and north of the middle, for a system that shares its square.
 */
export function mapSquarePositionKm(square: string, within: { readonly east: number; readonly north: number } = { east: 0, north: 0 }): Vec3 {
  const { east, north } = galaxyMapFrame();
  const middle = mapSquareLy(square);
  const offset = { east: middle.east + within.east, north: middle.north + within.north };
  const g = STAR_WARS_GALAXY.positionPc;
  const inDisc = combine(offset.east * LY_KM, east, offset.north * LY_KM, north);
  return { x: g.x * PC_KM + inDisc.x, y: g.y * PC_KM + inDisc.y, z: g.z * PC_KM + inDisc.z };
}

// --- The stars ---------------------------------------------------------------------------------

/**
 * The reality check every Star Wars entry shares: the galaxy is real and so is its distance; the
 * light we see from it left some 470 million years ago (z 0.036), so "a long time ago" is, for once,
 * right.
 */
const GALAXY_LINE =
  'ESO 107-11 is a real Sc spiral, 480 million light years away: its light left it when life on Earth was still in the sea. ' +
  'That Star Wars happens there is invented here; the canon names no galaxy.';

const YAVIN_STAR: FictionStarRecord = {
  id: 'yavin-star',
  name: 'Yavin',
  aliases: ['Yavin system', 'Yavin’s sun'],
  work: STAR_WARS,
  kind: 'star',
  anchorLine: 'In the Outer Rim, square P-6 of the canon’s map, laid on the real galaxy ESO 107-11',
  position: 'invented',
  mapSquare: { value: 'P-6', source: GALAXY_MAP },
  temperatureK: invented(4_600, 'The canon says an orange K main-sequence star; a K4 dwarf’s temperature, chosen.'),
  radiusSun: invented(0.71, 'A K4 dwarf’s radius, chosen: the canon gives none.'),
  massSun: invented(0.73, 'A K4 dwarf’s mass, chosen: the canon gives none. Yavin Prime’s orbit is drawn with it.'),
  facts: [
    { label: 'Type', value: { value: 'orange, K, main sequence', source: MILLENNIUM_FALCON_34 } },
    { label: 'Region', value: { value: 'Outer Rim, Gordian Reach', source: GALAXY_MAP } },
  ],
  realityCheck: GALAXY_LINE,
};

const ENDOR_I: FictionStarRecord = {
  id: 'endor-i',
  name: 'Endor I',
  aliases: ['Endor system'],
  work: STAR_WARS,
  kind: 'star',
  anchorLine: 'In the Outer Rim, square H-16 of the canon’s map, laid on the real galaxy ESO 107-11',
  position: 'invented',
  mapSquare: { value: 'H-16', source: GALAXY_MAP },
  temperatureK: invented(5_800, 'The canon names two stars and gives neither a type: a Sun-like star, chosen.'),
  radiusSun: invented(1, 'Sun-like, chosen.'),
  massSun: invented(1, 'Sun-like, chosen. Endor’s orbit is drawn with it.'),
  facts: [
    { label: 'Stars', value: { value: 'two, Endor I and Endor II', source: ABSOLUTELY_EVERYTHING } },
    { label: 'Region', value: { value: 'Outer Rim, Moddell sector', source: GALAXY_MAP } },
  ],
  realityCheck: GALAXY_LINE,
};

const ENDOR_II: FictionStarRecord = {
  id: 'endor-ii',
  name: 'Endor II',
  aliases: [],
  work: STAR_WARS,
  kind: 'star',
  anchorLine: 'Companion of Endor I, square H-16 of the canon’s map',
  position: 'invented',
  mapSquare: { value: 'H-16', source: GALAXY_MAP },
  temperatureK: invented(3_400, 'The canon gives no type: a red dwarf, chosen, so the pair reads as two stars in the moon’s sky without heating it.'),
  radiusSun: invented(0.4, 'A red dwarf’s, chosen.'),
  massSun: invented(0.4, 'A red dwarf’s, chosen.'),
  companionOf: {
    id: 'endor-i',
    separationAu: invented(300, 'The canon gives none: far enough that Endor’s orbit about Endor I stays stable; held still, its own orbit of thousands of years not drawn.'),
  },
  facts: [{ label: 'Stars', value: { value: 'two, Endor I and Endor II', source: ABSOLUTELY_EVERYTHING } }],
  realityCheck: GALAXY_LINE,
};


// --- The worlds --------------------------------------------------------------------------------

/** Earth's radius, km, for gravity from a mass and a radius. */
const EARTH_RADIUS_KM = 6_371;

/** A mass, Earths, for a surface gravity `g` and a radius: g R². */
function massForGravity(g: number, radiusKm: number): number {
  return g * (radiusKm / EARTH_RADIUS_KM) ** 2;
}

/** A plane for a system whose orientation nobody gives: on the sky's axes at its star, as exoplanets.ts draws one. */
function skyPlane(seedId: string): Pick<FictionRecord['orbit'], 'inclinationDeg' | 'nodeDeg'> {
  const random = seededRandom(idSeed(seedId));
  return {
    inclinationDeg: invented(30 + 40 * random(), 'Canon silent: seeded.'),
    nodeDeg: invented(360 * random(), 'Canon silent: seeded.'),
  };
}

const YAVIN_PLANE = skyPlane('yavin-plane');
const ENDOR_PLANE = skyPlane('endor-plane');

const YAVIN_RADIUS_KM = 100_000;
const YAVIN_4_RADIUS_KM = 10_200 / 2;
const FOREST_MOON_RADIUS_KM = 4_900 / 2;

const YAVIN_PRIME: FictionRecord = {
  id: 'yavin-prime',
  name: 'Yavin Prime',
  aliases: ['Yavin', 'the planet Yavin'],
  work: STAR_WARS,
  kind: 'planet',
  anchor: { kind: 'fictionStar', id: 'yavin-star' },
  anchorLine: 'Orbits Yavin, in Star Wars’ galaxy laid on the real ESO 107-11',
  position: 'invented',
  look: { kind: 'world', palette: 'banded-giant', seed: 41, tint: [0.92, 0.5, 0.18] },
  radiusKm: { value: YAVIN_RADIUS_KM, source: ANH_JUNIOR, basis: 'half of “nearly 200,000 km”' },
  // Legends gives 4 g at the cloud tops; at this radius that is 3.1 Jupiters.
  massEarth: invented(massForGravity(4, YAVIN_RADIUS_KM), 'Canon silent; from the 4 g Legends gives, at this radius: 3.1 Jupiters.'),
  orbit: {
    semiMajorAxisKm: invented(5 * 149_597_870.7, 'From the period, about Yavin’s chosen mass.'),
    eccentricity: invented(0, 'Canon silent.'),
    periodDays: { value: 4_818, source: COMPLETE_LOCATIONS_2016, basis: 'Yavin 4’s year' },
    drawnFromPeriod: true,
    ...YAVIN_PLANE,
  },
  facts: [
    { label: 'Colour', value: { value: 'orange', source: ULTIMATE_STAR_WARS } },
    {
      label: 'Moons',
      value: { value: 26, source: ROGUE_ONE_GUIDE },
      note: 'Complete Locations (2016) says 13; only Yavin 4 is drawn',
    },
  ],
  realityCheck: 'A giant 1.4 times Jupiter’s width is possible for a young or hot one. The rest is fiction. ' + GALAXY_LINE,
};

const YAVIN_4: FictionRecord = {
  id: 'yavin-4',
  name: 'Yavin 4',
  aliases: ['Yavin IV', 'the fourth moon of Yavin'],
  work: STAR_WARS,
  kind: 'moon',
  anchor: { kind: 'fiction', id: 'yavin-prime' },
  anchorLine: 'A moon of Yavin Prime, in the galaxy laid on the real ESO 107-11',
  position: 'invented',
  look: { kind: 'world', palette: 'jungle-moon', seed: 44, clouds: 0.35 },
  radiusKm: { value: YAVIN_4_RADIUS_KM, source: COMPLETE_LOCATIONS_2025 },
  massEarth: invented(massForGravity(1, YAVIN_4_RADIUS_KM), 'Canon silent; Legends gives standard gravity, 1 g, at this radius.'),
  orbit: {
    // 200,000 km across at 1.2 million km: 9.5 degrees.
    semiMajorAxisKm: invented(1_200_000, 'Canon silent: chosen so Yavin Prime spans about 9.5° of its sky.'),
    eccentricity: invented(0, 'Canon silent.'),
    ...YAVIN_PLANE,
  },
  facts: [
    { label: 'Year', value: { value: 4_818, source: COMPLETE_LOCATIONS_2016 }, unit: 'days' },
    { label: 'Rebel base', value: { value: 'on this moon, on the far side of Yavin', source: A_NEW_HOPE } },
  ],
  realityCheck: 'A habitable moon of a giant planet is a real possibility astronomers look for; none is known. ' + GALAXY_LINE,
};

const ENDOR: FictionRecord = {
  id: 'endor',
  name: 'Endor',
  aliases: ['the gas giant Endor', 'Endor (planet)'],
  work: STAR_WARS,
  kind: 'planet',
  anchor: { kind: 'fictionStar', id: 'endor-i' },
  anchorLine: 'Orbits Endor I, in Star Wars’ galaxy laid on the real ESO 107-11',
  position: 'invented',
  look: { kind: 'world', palette: 'banded-giant', seed: 46, tint: [0.55, 0.68, 0.62] },
  radiusKm: { value: 48_951 / 2, source: TROS_DICTIONARY },
  massEarth: invented(17.15, 'Canon silent: Neptune’s, a giant its size.'),
  orbit: {
    semiMajorAxisKm: invented(149_597_870.7, 'From the period, about Endor I’s chosen mass.'),
    eccentricity: invented(0, 'Canon silent.'),
    periodDays: { value: 402, source: ABSOLUTELY_EVERYTHING, basis: 'the forest moon’s year' },
    drawnFromPeriod: true,
    ...ENDOR_PLANE,
  },
  facts: [{ label: 'Moons', value: { value: '9 major, 48 smaller', source: TROS_DICTIONARY } }],
  realityCheck: 'Planets about one star of a wide pair are common. ' + GALAXY_LINE,
};

const FOREST_MOON: FictionRecord = {
  id: 'forest-moon-of-endor',
  name: 'Forest Moon of Endor',
  aliases: ['Endor', 'Sanctuary Moon', 'the forest moon'],
  work: STAR_WARS,
  kind: 'moon',
  anchor: { kind: 'fiction', id: 'endor' },
  anchorLine: 'A moon of Endor, in the galaxy laid on the real ESO 107-11',
  position: 'invented',
  look: { kind: 'world', palette: 'jungle-moon', seed: 48, tint: [0.16, 0.34, 0.14], clouds: 0.4 },
  radiusKm: { value: FOREST_MOON_RADIUS_KM, source: ABSOLUTELY_EVERYTHING },
  massEarth: invented(
    massForGravity(0.85, FOREST_MOON_RADIUS_KM),
    'The canon says only “light” gravity; Legends’ 0.85 g, at this radius.',
  ),
  orbit: {
    semiMajorAxisKm: invented(400_000, 'Canon silent: chosen so Endor spans about 7° of its sky.'),
    eccentricity: invented(0, 'Canon silent.'),
    ...ENDOR_PLANE,
  },
  facts: [
    { label: 'Day', value: { value: 18, source: EXPLORERS_GUIDE }, unit: 'hours', note: 'not turned: the sphere does not spin' },
    { label: 'Year', value: { value: 402, source: ABSOLUTELY_EVERYTHING }, unit: 'days' },
    { label: 'Gravity', value: { value: 'light', source: COMPLETE_LOCATIONS_2016 } },
  ],
  realityCheck: 'A forested moon this small would struggle to hold an air like Earth’s for long. ' + GALAXY_LINE,
};

// --- The films' other worlds -------------------------------------------------------------------

/**
 * The saga's best-known worlds besides Yavin and Endor, each about its star at its square of the
 * canon's map (starwars.com galaxy map, read): Tatooine, Alderaan, Hoth, Dagobah, Bespin,
 * Coruscant, Naboo, Mustafar and Kashyyyk. Their sizes, days and years are the official reference
 * books' as Wookieepedia cites them; their stars' kinds, where the canon gives none, and every
 * orbit's distance and plane are this app's. Their moons are not drawn.
 */
const SW_FILMS = wikiCited('the films', 'the Star Wars films');
const GEG = wikiCited('Galactic Explorer’s Guide, 2019', 'Star Wars: The Galactic Explorer’s Guide (Carlton Books, 2019)');
const FASCINATING_FACTS = wikiCited('Fascinating Facts, 2020', 'Star Wars: Fascinating Facts (Portable Press, 2020)');
const SUPER_GRAPHIC = wikiCited('Super Graphic, 2017', 'Star Wars Super Graphic: A Visual Guide to a Galaxy Far, Far Away (Chronicle Books, 2017)');
const DAWN_OF_REBELLION = wikiCited('Dawn of Rebellion, 2018', 'Star Wars Roleplaying: Dawn of Rebellion (Fantasy Flight Games, 2018)');
const NEXUS_OF_POWER = wikiCited('Nexus of Power, 2016', 'Star Wars Roleplaying: Nexus of Power (Fantasy Flight Games, 2016)');
const COLLAPSE_OF_THE_REPUBLIC = wikiCited('Collapse of the Republic, 2019', 'Star Wars Roleplaying: Collapse of the Republic (Fantasy Flight Games, 2019)');
const RISE_OF_THE_SEPARATISTS = wikiCited('Rise of the Separatists, 2019', 'Star Wars Roleplaying: Rise of the Separatists (Fantasy Flight Games, 2019)');
const ESB_JUNIOR = wikiCited('ESB junior novel, 2017', 'The Empire Strikes Back junior novelisation (Egmont UK, 2017)');
const JOURNEY_THROUGH_SPACE = wikiCited('Journey Through Space, 2015', 'Star Wars: Journey Through Space (DK, 2015)');
const VISUAL_ENCYCLOPEDIA = wikiCited('Visual Encyclopedia, 2017', 'Star Wars: The Visual Encyclopedia (DK, 2017)');
const THE_EMPIRE_STRIKES_BACK: CanonSource = {
  short: 'The Empire Strikes Back, 1980',
  full: 'Star Wars: Episode V – The Empire Strikes Back (Irvin Kershner, 1980), dialogue',
};
const BUILD_FALCON = (issue: number): CanonSource =>
  wikiCited(`Build the Millennium Falcon #${issue}`, `Star Wars: Build the Millennium Falcon, issue ${issue} (De Agostini, 2015)`);
const LEGENDS_STANDARD_GRAVITY = 'Canon silent; the Legends books give standard gravity, 1 g, at this radius.';

/** A star the canon names, or none: its kind chosen where the canon gives none. */
function systemStar(
  id: string,
  name: string,
  aliases: readonly string[],
  square: string,
  region: string,
  kind: { readonly temperatureK: FictionValue; readonly radiusSun: FictionValue; readonly massSun: FictionValue },
  facts: FictionStarRecord['facts'],
  within?: FictionStarRecord['withinSquare'],
): FictionStarRecord {
  return {
    id,
    name,
    aliases,
    work: STAR_WARS,
    kind: 'star',
    anchorLine: `In the ${region}, square ${square} of the canon’s map, laid on the real galaxy ESO 107-11`,
    position: 'invented',
    mapSquare: { value: square, source: GALAXY_MAP },
    ...(within === undefined ? {} : { withinSquare: within }),
    ...kind,
    facts,
    realityCheck: GALAXY_LINE,
  };
}

/** A Sun-like star, for a system whose star the canon gives no kind. */
function sunLike(why: string): { readonly temperatureK: FictionValue; readonly radiusSun: FictionValue; readonly massSun: FictionValue } {
  return {
    temperatureK: invented(5_800, `${why} A Sun-like star, chosen.`),
    radiusSun: invented(1, 'Sun-like, chosen.'),
    massSun: invented(1, 'Sun-like, chosen. Its planet’s orbit is drawn with it.'),
  };
}

/**
 * Where in a square a system is that shares it with another (Hoth and Bespin, both K-18): the canon
 * gives only the square, so a spot in it, seeded from the system's id, up to 2,000 light years from
 * its middle.
 */
function withinSquare(seedId: string): NonNullable<FictionStarRecord['withinSquare']> {
  const random = seededRandom(idSeed(seedId));
  const why = 'Canon gives only the square, which it shares with another system: a spot in it, seeded.';
  return { eastLy: invented(Math.round(4_000 * random() - 2_000), why), northLy: invented(Math.round(4_000 * random() - 2_000), why) };
}

const TATOO_I = systemStar(
  'tatoo-i',
  'Tatoo I',
  ['Tatooine’s suns', 'the twin suns', 'Tatoo'],
  'R-16',
  'Outer Rim, Arkanis sector',
  {
    temperatureK: invented(5_900, 'The canon gives no kind; the Legends books’ G1, a little hotter than the Sun.'),
    radiusSun: invented(1.1, 'A G1 dwarf’s, chosen.'),
    massSun: invented(1.07, 'A G1 dwarf’s, chosen. Tatooine’s orbit is drawn about it.'),
  },
  [
    { label: 'Stars', value: { value: 'two, Tatoo I and Tatoo II', source: ABSOLUTELY_EVERYTHING } },
    { label: 'Region', value: { value: 'Outer Rim, Arkanis sector', source: GALAXY_MAP } },
  ],
);

const TATOO_II: FictionStarRecord = {
  ...systemStar(
    'tatoo-ii',
    'Tatoo II',
    [],
    'R-16',
    'Outer Rim, Arkanis sector',
    {
      temperatureK: invented(5_800, 'The canon gives no kind; the Legends books’ G2, like the Sun.'),
      radiusSun: invented(1, 'A G2 dwarf’s, chosen.'),
      massSun: invented(1, 'A G2 dwarf’s, chosen.'),
    },
    [{ label: 'Stars', value: { value: 'two, Tatoo I and Tatoo II', source: ABSOLUTELY_EVERYTHING } }],
  ),
  anchorLine: 'Companion of Tatoo I, square R-16 of the canon’s map',
  companionOf: {
    id: 'tatoo-i',
    separationAu: invented(
      0.1,
      'The canon gives none: 0.1 AU, so the two suns stand some 6° apart in Tatooine’s sky, as in the film. Held still; a pair this close would go round each other in about two weeks.',
    ),
  },
};

const ALDERAAN_SUN = systemStar(
  'alderaan-sun',
  'Alderaan’s sun',
  ['Alderaan system'],
  'M-10',
  'Core Worlds',
  sunLike('The canon names no star and gives it no kind.'),
  [{ label: 'Region', value: { value: 'Core Worlds', source: GALAXY_MAP } }],
);

const HOTH_STAR = systemStar(
  'hoth-star',
  'Hoth (star)',
  ['Hoth system', 'Hoth’s sun'],
  'K-18',
  'Outer Rim, Anoat sector',
  {
    temperatureK: invented(10_000, 'The canon says a pale, blue-white star: the coolest kind that is blue-white, chosen.'),
    radiusSun: invented(2, 'A blue-white dwarf’s of that temperature, chosen.'),
    massSun: invented(2.5, 'A blue-white dwarf’s of that temperature, chosen. Hoth’s orbit is drawn with it.'),
  },
  [
    { label: 'Colour', value: { value: 'blue-white, pale', source: ESB_JUNIOR } },
    { label: 'Hoth is', value: { value: 'the sixth planet of the Hoth system', source: THE_EMPIRE_STRIKES_BACK } },
    { label: 'Region', value: { value: 'Outer Rim, Anoat sector', source: GALAXY_MAP } },
  ],
  withinSquare('hoth-star'),
);

const BESPIN_SUN = systemStar(
  'bespin-sun',
  'Bespin’s sun',
  ['Bespin system'],
  'K-18',
  'Outer Rim, Anoat sector',
  sunLike('The canon names no star and gives it no kind.'),
  [{ label: 'Region', value: { value: 'Outer Rim, Anoat sector', source: GALAXY_MAP } }],
  withinSquare('bespin-sun'),
);

const DARLO = systemStar(
  'darlo',
  'Darlo',
  ['Dagobah system', 'Dagobah’s sun'],
  'M-19',
  'Outer Rim, Sluis sector',
  {
    temperatureK: invented(6_000, 'The canon says “dim white” and gives no kind: a star a little whiter than the Sun, chosen.'),
    radiusSun: invented(0.95, 'Chosen.'),
    massSun: invented(1.05, 'Chosen. Dagobah’s orbit is drawn with it.'),
  },
  [
    { label: 'Colour', value: { value: 'dim white', source: BUILD_FALCON(20) } },
    { label: 'Dagobah is', value: { value: 'its second planet', source: BUILD_FALCON(20) } },
    { label: 'Region', value: { value: 'Outer Rim, Sluis sector', source: GALAXY_MAP } },
  ],
);

/** Coruscant's orbit, km from its star: 207 to 251 million (Complete Locations). */
const CORUSCANT_PERIAPSIS_KM = 207e6;
const CORUSCANT_APOAPSIS_KM = 251e6;
const CORUSCANT_YEAR_DAYS = 365;
const AU_KM_HERE = 149_597_870.7;
/** The star's mass that orbit and year make, by Kepler's third law: 3.59 suns. */
const CORUSCANT_PRIME_MASS = ((CORUSCANT_PERIAPSIS_KM + CORUSCANT_APOAPSIS_KM) / 2 / AU_KM_HERE) ** 3 / (CORUSCANT_YEAR_DAYS / 365.25) ** 2;

const CORUSCANT_PRIME = systemStar(
  'coruscant-prime',
  'Coruscant Prime',
  ['Coruscant system', 'Coruscant’s sun'],
  'L-9',
  'Core Worlds',
  {
    temperatureK: invented(13_000, 'The canon says a blue-white B main-sequence star: one of the mass below, chosen.'),
    radiusSun: invented(2.6, 'A B star’s of that mass, chosen.'),
    massSun: invented(
      CORUSCANT_PRIME_MASS,
      'From Coruscant’s orbit and year, which the canon gives, by Kepler’s third law: 3.59 suns — a B star’s, as the canon says it is.',
    ),
  },
  [
    { label: 'Kind', value: { value: 'blue-white, B, main sequence', source: BUILD_FALCON(34) } },
    { label: 'Region', value: { value: 'Core Worlds', source: GALAXY_MAP } },
  ],
);

const NABOO_STAR = systemStar(
  'naboo-star',
  'Naboo (star)',
  ['Naboo system', 'Naboo’s sun'],
  'O-17',
  'Mid Rim, Chommell sector',
  {
    temperatureK: invented(5_800, 'The canon says a yellow main-sequence star: like the Sun, chosen.'),
    radiusSun: invented(1, 'Sun-like, chosen.'),
    massSun: invented(1, 'Sun-like, chosen. Naboo’s orbit is drawn with it.'),
  },
  [
    { label: 'Colour', value: { value: 'yellow, main sequence', source: RISE_OF_THE_SEPARATISTS } },
    { label: 'Naboo is', value: { value: 'its third planet', source: FASCINATING_FACTS } },
    { label: 'Region', value: { value: 'Mid Rim, Chommell sector', source: GALAXY_MAP } },
  ],
);

const PRIATE = systemStar(
  'priate',
  'Priate',
  ['Mustafar system', 'Mustafar’s sun'],
  'L-19',
  'Outer Rim, Atravis sector',
  {
    temperatureK: invented(4_800, 'The canon gives no kind: an orange dwarf, chosen.'),
    radiusSun: invented(0.8, 'An orange dwarf’s, chosen.'),
    massSun: invented(0.8, 'An orange dwarf’s, chosen. Mustafar’s orbit is drawn with it.'),
  },
  [
    { label: 'Mustafar is', value: { value: 'its third planet, between the gas giants Jestefad and Lefrani', source: BUILD_FALCON(17) } },
    { label: 'Region', value: { value: 'Outer Rim, Atravis sector', source: GALAXY_MAP } },
  ],
);

const KASHYYYK_STAR = systemStar(
  'kashyyyk-star',
  'Kashyyyk (star)',
  ['Kashyyyk system', 'Kashyyyk’s sun'],
  'P-9',
  'Mid Rim, Mytaranor sector',
  sunLike('The canon names it Kashyyyk and gives it no kind.'),
  [{ label: 'Region', value: { value: 'Mid Rim, Mytaranor sector', source: GALAXY_MAP } }],
);

export const STAR_WARS_SYSTEM_STARS: readonly FictionStarRecord[] = [
  TATOO_I,
  TATOO_II,
  ALDERAAN_SUN,
  HOTH_STAR,
  BESPIN_SUN,
  DARLO,
  CORUSCANT_PRIME,
  NABOO_STAR,
  PRIATE,
  KASHYYYK_STAR,
];

/** A world about its star: its year from the canon, its distance worked out from it about the star's mass. */
function systemWorld(
  record: Omit<FictionRecord, 'work' | 'kind' | 'position' | 'orbit'> & {
    readonly orbit?: FictionRecord['orbit'];
    readonly yearDays?: FictionValue;
    readonly star: string;
  },
): FictionRecord {
  const { star, yearDays, orbit, ...rest } = record;
  return {
    ...rest,
    work: STAR_WARS,
    kind: 'planet',
    position: 'invented',
    orbit: orbit ?? {
      semiMajorAxisKm: invented(AU_KM_HERE, 'From the year, about the star’s chosen mass.'),
      eccentricity: invented(0, 'Canon silent.'),
      periodDays: yearDays!,
      drawnFromPeriod: true,
      ...skyPlane(`${star}-plane`),
    },
  };
}

const TATOOINE_RADIUS_KM = 10_465 / 2;
const ALDERAAN_RADIUS_KM = 12_500 / 2;
const HOTH_RADIUS_KM = 7_200 / 2;
const DAGOBAH_RADIUS_KM = 14_410 / 2;
const BESPIN_RADIUS_KM = 118_000 / 2;
const CORUSCANT_RADIUS_KM = 12_240 / 2;
const NABOO_RADIUS_KM = 12_120 / 2;
const MUSTAFAR_RADIUS_KM = 4_200 / 2;
const KASHYYYK_RADIUS_KM = 12_765 / 2;

const TATOOINE = systemWorld({
  id: 'tatooine',
  name: 'Tatooine',
  aliases: ['Tatooine system', 'Mos Eisley', 'Luke’s home world'],
  anchor: { kind: 'fictionStar', id: 'tatoo-i' },
  anchorLine: 'Orbits Tatoo I, with Tatoo II close by, in Star Wars’ galaxy laid on the real ESO 107-11',
  star: 'tatoo-i',
  look: { kind: 'world', palette: 'desert', seed: 61, tint: [0.86, 0.68, 0.45] },
  radiusKm: { value: TATOOINE_RADIUS_KM, source: ABSOLUTELY_EVERYTHING },
  massEarth: invented(massForGravity(1, TATOOINE_RADIUS_KM), LEGENDS_STANDARD_GRAVITY),
  yearDays: { value: 304, source: ABSOLUTELY_EVERYTHING, basis: 'standard days' },
  facts: [
    { label: 'Day', value: { value: 23, source: GEG }, unit: 'hours', note: 'not turned: the sphere does not spin' },
    { label: 'Year', value: { value: 304, source: ABSOLUTELY_EVERYTHING }, unit: 'days' },
    { label: 'Suns', value: { value: 'two; it is first from them', source: FASCINATING_FACTS } },
    { label: 'Moons', value: { value: 'three: Ghomrassen, Guermessa, Chenini', source: ABSOLUTELY_EVERYTHING }, note: 'not drawn' },
    { label: 'Water', value: { value: '1% of its surface', source: ABSOLUTELY_EVERYTHING } },
  ],
  realityCheck:
    'Planets that go round two suns are real: Kepler-16b, found in 2011, was nicknamed “Tatooine”. It is a cold giant; no rocky one is known yet. ' +
    GALAXY_LINE,
});

const ALDERAAN = systemWorld({
  id: 'alderaan',
  name: 'Alderaan',
  aliases: ['Leia’s home world'],
  anchor: { kind: 'fictionStar', id: 'alderaan-sun' },
  anchorLine: 'Orbits its sun, in Star Wars’ galaxy laid on the real ESO 107-11 — shown before its destruction',
  star: 'alderaan-sun',
  look: { kind: 'world', palette: 'temperate', seed: 62, clouds: 0.5 },
  radiusKm: { value: ALDERAAN_RADIUS_KM, source: SUPER_GRAPHIC },
  massEarth: invented(massForGravity(1, ALDERAAN_RADIUS_KM), LEGENDS_STANDARD_GRAVITY),
  yearDays: { value: 364, source: SUPER_GRAPHIC, basis: 'standard days' },
  facts: [
    { label: 'Day', value: { value: 18, source: DAWN_OF_REBELLION }, unit: 'hours', note: 'the Legends books say 24' },
    { label: 'Year', value: { value: 364, source: SUPER_GRAPHIC }, unit: 'days' },
    { label: 'Land', value: { value: 'forests, mountains, plains', source: DAWN_OF_REBELLION } },
    { label: 'Fate', value: { value: 'destroyed by the first Death Star', source: A_NEW_HOPE } },
  ],
  realityCheck:
    'Shown whole, with the Death Star that destroys it elsewhere: in the story they never are both at once. Breaking a planet of Earth’s size apart takes as much energy as the Sun gives out in a week. ' +
    GALAXY_LINE,
});

const HOTH = systemWorld({
  id: 'hoth',
  name: 'Hoth',
  aliases: ['Echo Base', 'the ice planet'],
  anchor: { kind: 'fictionStar', id: 'hoth-star' },
  anchorLine: 'Sixth planet of its star, in Star Wars’ galaxy laid on the real ESO 107-11',
  star: 'hoth-star',
  look: { kind: 'world', palette: 'icy', seed: 63, tint: [0.86, 0.92, 1] },
  radiusKm: { value: HOTH_RADIUS_KM, source: ABSOLUTELY_EVERYTHING },
  massEarth: invented(massForGravity(1, HOTH_RADIUS_KM), LEGENDS_STANDARD_GRAVITY),
  yearDays: { value: 526, source: ABSOLUTELY_EVERYTHING, basis: 'standard days; 549 of its own' },
  facts: [
    { label: 'Day', value: { value: 23, source: FASCINATING_FACTS }, unit: 'hours', note: 'not turned: the sphere does not spin' },
    { label: 'Year', value: { value: 549, source: COMPLETE_LOCATIONS_2016 }, unit: 'local days', note: '526 standard days' },
    { label: 'Moons', value: { value: 'three', source: THE_EMPIRE_STRIKES_BACK }, note: 'not drawn' },
    { label: 'Rebel base', value: { value: 'Echo Base, under the ice', source: THE_EMPIRE_STRIKES_BACK } },
  ],
  realityCheck:
    'A world of ice is real enough — Europa, Enceladus. But at a 526-day year about a blue-white star Hoth would get some ten times Earth’s sunlight, and no ice would last. ' +
    GALAXY_LINE,
});

const DAGOBAH = systemWorld({
  id: 'dagobah',
  name: 'Dagobah',
  aliases: ['Yoda’s swamp', 'Dagobah system'],
  anchor: { kind: 'fictionStar', id: 'darlo' },
  anchorLine: 'Second planet of Darlo, in Star Wars’ galaxy laid on the real ESO 107-11',
  star: 'darlo',
  look: { kind: 'world', palette: 'jungle-moon', seed: 64, tint: [0.2, 0.3, 0.2], clouds: 0.65 },
  radiusKm: { value: DAGOBAH_RADIUS_KM, source: COMPLETE_LOCATIONS_2016, basis: 'the Legends books gave 8,900 km' },
  massEarth: invented(massForGravity(1, DAGOBAH_RADIUS_KM), 'Canon and Legends silent: 1 g at this radius, chosen.'),
  yearDays: { value: 341, source: NEXUS_OF_POWER, basis: 'days' },
  facts: [
    { label: 'Day', value: { value: 23, source: NEXUS_OF_POWER }, unit: 'hours', note: 'not turned: the sphere does not spin' },
    { label: 'Year', value: { value: 341, source: NEXUS_OF_POWER }, unit: 'days' },
    { label: 'Moons', value: { value: 'one', source: BUILD_FALCON(20) }, note: 'not drawn' },
    { label: 'Land', value: { value: 'swamps, bogs and jungle under fog and rain', source: VISUAL_ENCYCLOPEDIA } },
  ],
  realityCheck: 'Swamps under a steaming, rain-soaked air are what Earth was like in the Carboniferous. ' + GALAXY_LINE,
});

const BESPIN = systemWorld({
  id: 'bespin',
  name: 'Bespin',
  aliases: ['Cloud City', 'Bespin system', 'the gas giant Bespin'],
  anchor: { kind: 'fictionStar', id: 'bespin-sun' },
  anchorLine: 'A gas giant about its sun, Cloud City in its clouds, in Star Wars’ galaxy laid on the real ESO 107-11',
  star: 'bespin-sun',
  look: { kind: 'world', palette: 'banded-giant', seed: 65, tint: [0.92, 0.72, 0.58] },
  radiusKm: { value: BESPIN_RADIUS_KM, source: ABSOLUTELY_EVERYTHING },
  massEarth: invented(190, 'Canon silent: 0.6 Jupiters, a gas giant of its size, chosen.'),
  yearDays: { value: 14 * 365.25, source: COMPLETE_LOCATIONS_2016, basis: '14 standard years' },
  facts: [
    { label: 'Day', value: { value: 12, source: COMPLETE_LOCATIONS_2016 }, unit: 'hours', note: 'not turned: the sphere does not spin' },
    { label: 'Year', value: { value: 14, source: COMPLETE_LOCATIONS_2016 }, unit: 'years' },
    { label: 'Moons', value: { value: 'two', source: COMPLETE_LOCATIONS_2016 }, note: 'not drawn' },
    {
      label: 'Cloud City',
      value: { value: '59,000 km above the core, 16 km across', source: COMPLETE_LOCATIONS_2016 },
      note: 'its footnote is unclear: uncertain; not drawn',
    },
  ],
  realityCheck:
    'A city floating in a planet’s air has been studied for real, for Venus, where some 50 km up the air is near Earth’s pressure and not far off its warmth. ' +
    GALAXY_LINE,
});

const CORUSCANT = systemWorld({
  id: 'coruscant',
  name: 'Coruscant',
  aliases: ['Imperial Center', 'the galactic capital'],
  anchor: { kind: 'fictionStar', id: 'coruscant-prime' },
  anchorLine: 'Orbits Coruscant Prime, in Star Wars’ galaxy laid on the real ESO 107-11',
  star: 'coruscant-prime',
  look: { kind: 'world', palette: 'ecumenopolis', seed: 66 },
  radiusKm: { value: CORUSCANT_RADIUS_KM, source: COMPLETE_LOCATIONS_2016 },
  massEarth: invented(massForGravity(1, CORUSCANT_RADIUS_KM), LEGENDS_STANDARD_GRAVITY),
  orbit: {
    semiMajorAxisKm: {
      value: (CORUSCANT_PERIAPSIS_KM + CORUSCANT_APOAPSIS_KM) / 2,
      source: COMPLETE_LOCATIONS_2016,
      basis: 'the middle of its 207 to 251 million km',
    },
    eccentricity: {
      value: (CORUSCANT_APOAPSIS_KM - CORUSCANT_PERIAPSIS_KM) / (CORUSCANT_APOAPSIS_KM + CORUSCANT_PERIAPSIS_KM),
      source: COMPLETE_LOCATIONS_2016,
      basis: 'from its 207 to 251 million km',
    },
    periodDays: { value: CORUSCANT_YEAR_DAYS, source: ABSOLUTELY_EVERYTHING },
    ...skyPlane('coruscant-prime-plane'),
  },
  facts: [
    { label: 'Day', value: { value: 24, source: ABSOLUTELY_EVERYTHING }, unit: 'hours', note: 'not turned: the sphere does not spin' },
    { label: 'Year', value: { value: 365, source: ABSOLUTELY_EVERYTHING }, unit: 'days' },
    { label: 'Moons', value: { value: 'four', source: COMPLETE_LOCATIONS_2016 }, note: 'not drawn' },
    { label: 'Surface', value: { value: 'one city over all of it', source: COMPLETE_LOCATIONS_2016 } },
  ],
  realityCheck:
    'A planet built over from pole to pole would have to shed the heat of its own machines: a trillion people using power as rich countries do now would give off a tenth of the sunlight Earth takes in. ' +
    GALAXY_LINE,
});

const NABOO = systemWorld({
  id: 'naboo',
  name: 'Naboo',
  aliases: ['Theed', 'Padmé’s home world'],
  anchor: { kind: 'fictionStar', id: 'naboo-star' },
  anchorLine: 'Third planet of its star, in Star Wars’ galaxy laid on the real ESO 107-11',
  star: 'naboo-star',
  look: { kind: 'world', palette: 'temperate', seed: 67, tint: [0.35, 0.6, 0.4], clouds: 0.4 },
  radiusKm: { value: NABOO_RADIUS_KM, source: COMPLETE_LOCATIONS_2016 },
  massEarth: invented(massForGravity(1, NABOO_RADIUS_KM), LEGENDS_STANDARD_GRAVITY),
  yearDays: { value: 312, source: COMPLETE_LOCATIONS_2016, basis: 'standard days' },
  facts: [
    { label: 'Day', value: { value: 26, source: RISE_OF_THE_SEPARATISTS }, unit: 'hours', note: 'not turned: the sphere does not spin' },
    { label: 'Year', value: { value: 312, source: COMPLETE_LOCATIONS_2016 }, unit: 'days' },
    { label: 'Land', value: { value: 'swamps, hills, plains and mountains', source: COMPLETE_LOCATIONS_2016 } },
  ],
  realityCheck: 'The most Earth-like of them all. Rocky worlds Earth’s size in the warm zone of a Sun-like star are thought common; none is known yet. ' + GALAXY_LINE,
});

const MUSTAFAR = systemWorld({
  id: 'mustafar',
  name: 'Mustafar',
  aliases: ['the lava planet', 'Vader’s castle'],
  anchor: { kind: 'fictionStar', id: 'priate' },
  anchorLine: 'Third planet of Priate, in Star Wars’ galaxy laid on the real ESO 107-11',
  star: 'priate',
  look: { kind: 'world', palette: 'scorched', seed: 68, tint: [0.75, 0.22, 0.08] },
  radiusKm: { value: MUSTAFAR_RADIUS_KM, source: GEG },
  massEarth: { value: massForGravity(1, MUSTAFAR_RADIUS_KM), source: BUILD_FALCON(17), basis: 'its standard gravity, at this radius' },
  yearDays: { value: 618, source: GEG, basis: '412 of its 36-hour days' },
  facts: [
    { label: 'Day', value: { value: 36, source: GEG }, unit: 'hours', note: 'not turned: the sphere does not spin' },
    { label: 'Year', value: { value: 412, source: GEG }, unit: 'local days' },
    { label: 'Lava', value: { value: '35% of its surface', source: COMPLETE_LOCATIONS_2016 } },
    { label: 'Gravity', value: { value: 'standard', source: BUILD_FALCON(17) } },
  ],
  realityCheck:
    'Worlds of lava are real: Io, kneaded by Jupiter, is the most volcanic body known, and some planets of other stars, close in, have seas of lava. Standard gravity on a world 4,200 km across would need it three times as dense as Earth. ' +
    GALAXY_LINE,
});

const KASHYYYK = systemWorld({
  id: 'kashyyyk',
  name: 'Kashyyyk',
  aliases: ['Chewbacca’s home world', 'the Wookiee planet'],
  anchor: { kind: 'fictionStar', id: 'kashyyyk-star' },
  anchorLine: 'Orbits its star, in Star Wars’ galaxy laid on the real ESO 107-11',
  star: 'kashyyyk-star',
  look: { kind: 'world', palette: 'jungle-moon', seed: 69, tint: [0.22, 0.42, 0.2], clouds: 0.35 },
  radiusKm: { value: KASHYYYK_RADIUS_KM, source: COMPLETE_LOCATIONS_2016 },
  massEarth: invented(massForGravity(1, KASHYYYK_RADIUS_KM), 'Canon and Legends silent: 1 g at this radius, chosen.'),
  yearDays: { value: 381, source: COMPLETE_LOCATIONS_2016, basis: 'days' },
  facts: [
    { label: 'Day', value: { value: 26, source: COLLAPSE_OF_THE_REPUBLIC }, unit: 'hours', note: 'not turned: the sphere does not spin' },
    { label: 'Year', value: { value: 381, source: COMPLETE_LOCATIONS_2016 }, unit: 'days' },
    { label: 'Moons', value: { value: 'three', source: JOURNEY_THROUGH_SPACE }, note: 'not drawn' },
    { label: 'Land', value: { value: 'forests of giant trees', source: SW_FILMS } },
  ],
  realityCheck:
    'Trees kilometres tall cannot be: water cannot be drawn up more than about 130 m, near what Earth’s tallest redwoods reach. ' +
    GALAXY_LINE,
});

export const STAR_WARS_SYSTEM_WORLDS: readonly FictionRecord[] = [
  TATOOINE,
  ALDERAAN,
  HOTH,
  DAGOBAH,
  BESPIN,
  CORUSCANT,
  NABOO,
  MUSTAFAR,
  KASHYYYK,
];

export const STAR_WARS_STARS: readonly FictionStarRecord[] = [YAVIN_STAR, ENDOR_I, ENDOR_II, ...STAR_WARS_SYSTEM_STARS];

export const STAR_WARS_WORLDS: readonly FictionRecord[] = [YAVIN_PRIME, YAVIN_4, ENDOR, FOREST_MOON, ...STAR_WARS_SYSTEM_WORLDS];

// --- The stations ------------------------------------------------------------------------------

/** The models' sizes: their diameters, metres (scene/fiction/looks/deathStar.ts scales to them). */
export const DEATH_STAR_DIAMETER_M = 160_000;
export const DEATH_STAR_II_DIAMETER_M = 200_000;

/** The first Death Star's circle about Yavin Prime, km: invented, inside Yavin 4's. */
const DEATH_STAR_ORBIT_KM = 600_000;

const DEATH_STAR: FictionShipRecord = {
  id: 'death-star',
  name: 'Death Star',
  aliases: ['Death Star I', 'DS-1', 'DS-1 Orbital Battle Station'],
  work: STAR_WARS,
  kind: 'ship',
  anchorLine: 'Orbiting Yavin Prime, as at the Battle of Yavin',
  position: 'invented',
  look: { kind: 'ship', design: 'death-star' },
  lengthM: {
    value: DEATH_STAR_DIAMETER_M,
    source: DATABANK_2009,
    basis: 'its diameter',
  },
  station: {
    about: 'yavin-prime',
    mode: 'orbit',
    // "Orbiting the planet at maximum velocity. The moon with the Rebel base will be in range in
    // thirty minutes." No distance is given.
    radiusKm: invented(DEATH_STAR_ORBIT_KM, 'Canon silent: inside Yavin 4’s orbit, so it comes round the planet to reach the moon, as in the film.'),
    phaseDeg: invented(180, 'Canon silent: opposite Yavin 4 at J2000.'),
    aim: 'yavin-4',
  },
  facts: [
    { label: 'Diameter, Legends', value: { value: '120 km', source: DATABANK_2009 }, note: 'the older figure, “unretconned” in 2013' },
    { label: 'Levels', value: { value: 357, source: ABSOLUTELY_EVERYTHING } },
    { label: 'Crew', value: { value: 'about 1.2 million', source: ROGUE_ONE_GUIDE } },
    { label: 'Exhaust port', value: { value: 'two metres wide', source: A_NEW_HOPE } },
    { label: 'Fate', value: { value: 'destroyed at the Battle of Yavin', source: A_NEW_HOPE } },
  ],
  realityCheck:
    'Shown with the second Death Star, though in the story they never existed at once. Nothing so large has been built; ' +
    'the largest thing in orbit, the ISS, is 109 m across. ' + GALAXY_LINE,
};

const DEATH_STAR_II: FictionShipRecord = {
  id: 'death-star-ii',
  name: 'Death Star II',
  aliases: ['Second Death Star', 'DS-2'],
  work: STAR_WARS,
  kind: 'ship',
  anchorLine: 'Held over the Forest Moon of Endor, as at the Battle of Endor',
  position: 'invented',
  look: { kind: 'ship', design: 'death-star-ii' },
  lengthM: { value: DEATH_STAR_II_DIAMETER_M, source: ROTJ_JUNIOR, basis: 'its diameter' },
  station: {
    about: 'forest-moon-of-endor',
    mode: 'hold',
    radiusKm: invented(
      FOREST_MOON_RADIUS_KM + 3_000,
      'Canon gives no altitude; it is held in a “stationary orbit” by the shield generator’s field (Ultimate Star Wars, 2015). ' +
        '3,000 km up, so it stands about 4° across in the moon’s sky.',
    ),
    // No aim: turned out from the moon, as in the film it fires on the Rebel fleet, not the moon.
  },
  facts: [
    { label: 'State', value: { value: 'half-completed', source: RETURN_OF_THE_JEDI } },
    { label: 'Diameter, Legends', value: { value: '160 km; 900 km', source: DATABANK_2009 } },
    { label: 'Levels', value: { value: 560, source: ABSOLUTELY_EVERYTHING } },
    { label: 'Aboard', value: { value: '2,471,647', source: ABSOLUTELY_EVERYTHING } },
    { label: 'Fate', value: { value: 'destroyed at the Battle of Endor', source: RETURN_OF_THE_JEDI } },
  ],
  realityCheck:
    'Shown with the first Death Star, though in the story they never existed at once; no orbit holds a station still over one place ' +
    'that close. ' + GALAXY_LINE,
};

/** How far ahead of the Death Star the Falcon is drawn on its circle, km. */
const FALCON_AHEAD_KM = 150;

/**
 * The Millennium Falcon at the Battle of Yavin: on the Death Star's circle, a little ahead of it,
 * its bow turned to Yavin 4 -- the run home to the Rebel base once the station is gone.
 */
const MILLENNIUM_FALCON: FictionShipRecord = {
  id: 'millennium-falcon',
  name: 'Millennium Falcon',
  aliases: ['the Falcon', 'Falcon', 'Han Solo’s ship', 'YT-1300'],
  work: STAR_WARS,
  kind: 'ship',
  anchorLine: 'Beside the Death Star at Yavin, as at the Battle of Yavin',
  position: 'invented',
  look: { kind: 'ship', design: 'millennium-falcon' },
  lengthM: { value: 34.52, source: TFA_CROSS_SECTIONS, basis: 'its length, bow mandibles to stern' },
  station: {
    about: 'yavin-prime',
    mode: 'orbit',
    radiusKm: invented(DEATH_STAR_ORBIT_KM, 'On the Death Star’s own circle about Yavin Prime.'),
    phaseDeg: invented(
      180 + (FALCON_AHEAD_KM / DEATH_STAR_ORBIT_KM) * (180 / Math.PI),
      `In the film it comes back to clear Luke’s run on the Death Star: drawn ${FALCON_AHEAD_KM} km ahead of the station’s centre on its circle, 70 km clear of its surface, so it can be found. Which way it points, this app’s: toward Yavin 4, the Rebel base.`,
    ),
    aim: 'yavin-4',
  },
  facts: [
    { label: 'Captain', value: { value: 'Han Solo, with Chewbacca as co-pilot', source: A_NEW_HOPE } },
    { label: 'Kessel Run', value: { value: 'in less than twelve parsecs, as Han tells it', source: A_NEW_HOPE } },
    { label: 'Width', value: { value: '25.61 m', source: FALCON_ENCYCLOPEDIA } },
    { label: 'At Yavin', value: { value: 'clears the way for Luke’s shot', source: A_NEW_HOPE } },
  ],
  realityCheck:
    'A ship of its size and shape could be built; what no ship can do is cross a galaxy in hours. Light itself takes some 100,000 years. ' +
    GALAXY_LINE,
};

export const STAR_WARS_STATIONS: readonly FictionShipRecord[] = [DEATH_STAR, DEATH_STAR_II, MILLENNIUM_FALCON];
