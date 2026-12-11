import {
  CLOSE_ORBIT_WINDOW_MONTHS,
  INNER_MOON_PERIOD_DAYS,
  SMALL_MOON_RADIUS_FRACTION,
  SMALL_MOON_TOLERANCE_FLOOR_KM,
  SMALL_MOON_WINDOW_MONTHS,
} from './config.ts';
import { SMALL_MOON_RECORDS } from './moons/smallMoons.ts';
import { MOON_ORIENTATION } from './moonRotation.ts';
import { SMALL_BODIES } from './smallBodies.ts';
import { FAR_BODIES } from './farBodies.ts';
import { EARTH_COMPANIONS } from './earthCompanions.ts';
import { MINOR_PLANET_MOONS } from './moons/minorPlanetMoons.ts';
import { FAMOUS_COMETS } from './famousComets.ts';
import type { BodyDefinition, CraftShape, RingSystem, SurfaceSite, TextureSetId } from './types.ts';

/**
 * Body catalog: the Sun, the eight planets, Pluto, the named small bodies (smallBodies.ts),
 * the famous comets (famousComets.ts), the moons, and the spacecraft.
 *
 * Physical constants are hard-coded rather than scraped from Horizons' OBJ_DATA
 * block, which is free-form prose and differs per body. These values do not change,
 * so a reviewed constant beats a fragile parser.
 *
 * Sources:
 *   - Radii: IAU WGCCRE 2015 report on cartographic coordinates and rotational
 *     elements (Archinal et al., Celest Mech Dyn Astr 130:22, 2018).
 *   - GM: JPL DE440/DE441 planetary ephemeris. For the giant planets these are
 *     system values (planet + satellites), which is how DE44x publishes them.
 *   - Rotation periods and axial tilts: NASA/JPL planetary fact sheets.
 *   - Moons: see MOONS below, which has its own sources and measurements.
 *
 * A moon is an entry with `parent` set and `center` pointing at the parent's Horizons
 * body center, e.g. Io: parent 'jupiter', center '500@599'. The frame tree does the
 * rest; nothing in the renderer knows which bodies are moons except to decide how
 * much of them to show.
 *
 * The web app does NOT read this file at runtime: it reads `bodies.json`, which the
 * generator writes from it, so the published site and the data it ships can never
 * disagree. The `@sss/tools/catalog` export exists for the web tests, which need the
 * real numbers before any data has been generated. It is pure data with no Node
 * imports, so nothing from the generator can reach the browser bundle through it.
 */

/** Solar System barycenter: the frame every top-level state vector is measured against. */
export const SSB_CENTER = '500@0';

/**
 * Sample spacing per body, in days.
 *
 * Measured, not guessed. Each body's daily ephemeris was downloaded over two years,
 * then decimated and re-interpolated with the same cubic Hermite the app uses, to
 * find the widest spacing that still lands well inside the body's own radius:
 *
 *   body      2d      4d      8d     16d     32d     64d     (error in body radii)
 *   Mercury  0.13    2.07   30.94  440.79       -       -
 *   Venus    0.00    0.01    0.12    1.96   30.97  473.34
 *   Earth    0.00    0.00    0.05    0.67    8.34  100.14
 *   Mars     0.00    0.00    0.01    0.17    2.67   41.82
 *   Jupiter  0.00    0.00    0.01    0.01    0.01    0.02
 *   Saturn   0.00    0.00    0.00    0.01    0.01    0.02
 *   Uranus   0.00    0.00    0.00    0.00    0.01    0.02
 *   Neptune  0.00    0.00    0.01    0.01    0.03    0.02
 *   Pluto    0.07    0.86    5.57    7.83    7.05   12.60
 *
 * Two things fall out of that. The outer planets are enormously oversampled at one
 * day — Neptune's 165-year orbit gets 60,000 samples per revolution — while Mercury,
 * at 47 km/s, genuinely needs every one. And Pluto is limited not by its orbit but by
 * Charon: its body center circles their shared barycenter every 6.4 days, so no
 * spacing wider than a couple of days can follow it.
 *
 * Each value below is one notch safer than the measured limit — and the four giants
 * are two notches, at 32 days rather than the 64 their positions tolerate.
 *
 * Position is not the reason: it is 0.02 body radii either way, and Neptune's
 * interpolated position sits 360 km from JPL's on a 4.47e9 km orbit. Velocity is.
 * The orbit ellipse is now derived from the interpolated state, and Hermite velocity
 * error scales as h^3 where position error scales as h^4. Neptune at 32 days carries
 * 1.34 m/s of velocity error out of 5.47 km/s — 2.4e-4 — and that lands amplified in
 * the eccentricity, because at e = 0.01 the eccentricity vector is the difference of
 * two nearly equal terms and magnifies velocity error by roughly 1/e. Halving the
 * step costs 456 samples across the catalog, under 3%.
 */

/**
 * The Sun's body center, used for osculating elements.
 *
 * State vectors want the barycenter, because it is the inertial origin. Orbital
 * elements want the Sun, because a Keplerian ellipse is defined by the dominating
 * mass at its focus. Asking Horizons for barycentric elements gives numbers that
 * look plausible but are wrong: measured against the barycenter, Mercury's
 * semi-major axis comes out 2% off and its period 3% off, because the barycenter
 * is displaced from the Sun by up to ~1.5e6 km (mostly Jupiter's pull) -- a large
 * fraction of Mercury's own 0.39 AU orbit. Against the Sun's center the same
 * request lands within 0.01%.
 */
export const SUN_CENTER = '500@10';

/**
 * IAU rotational elements, carried in each body's `rotation`: `poleRaDeg`,
 * `poleDecDeg`, `primeMeridianDeg` and `rotationRateDegPerDay`.
 *
 * Source: IAU WGCCRE 2015 report (Archinal et al., Celest Mech Dyn Astr 130:22,
 * 2018) -- the same report the radii come from. They answer two questions a bare
 * rotation period cannot: which way the axis points in inertial space, and which
 * face is turned toward you at a given instant. Both become visible the moment a
 * body carries a texture instead of a flat colour.
 *
 * `W = W0 + Wdot * d`, with d in days from J2000 TDB, measured east along the
 * body's equator from its ascending node on the ICRF equator.
 *
 * Three things about these numbers are worth stating rather than discovering later:
 *
 *  - **Only the constant terms are here.** The report also gives per-century rates
 *    for the pole (Earth: -0.641 deg/century in RA) and periodic terms for several
 *    bodies. Over this project's twenty-year window the pole rates amount to under
 *    0.07 deg, and every periodic term is below 0.01 deg -- except Neptune's, which
 *    reaches 0.7 deg. At 2048 px of texture across 360 deg that is 4 pixels on a
 *    body whose surface is a featureless blue disc, so it is dropped along with the
 *    rest. Documented in the README under Known approximations.
 *  - **The giants rotate by their magnetic field.** Jupiter, Saturn, Uranus and
 *    Neptune have no surface to track, so IAU defines W from the rotation of the
 *    magnetic field (System III). That is the convention every published map of
 *    them is drawn against, so it is the right one to use here.
 *  - **`rotationRateDegPerDay` is not a second copy of `rotationPeriodHours`.**
 *    They agree in magnitude to better than 0.01% and a test pins that. They do not
 *    always agree in sign, and that is not a bug -- see Pluto below.
 */

/**
 * The two selectable surface-map sets, and the honest statement of each.
 *
 * There is no single source that is both complete and photometric. That is not a gap
 * in the search -- it is the state of what has been published. Measured mean
 * saturation, source against source:
 *
 *   body      illustrative (SSS)   NASA alternative   better
 *   Mars                   60.8%              49.4%   NASA
 *   Neptune                67.6%              47.7%   neither (see below)
 *   Earth                  52.6%     64.2% (Blue Marble)   Blue Marble, calibrated
 *   Venus                  44.3%              92.7%   SSS (NASA's is radar, tinted)
 *   Jupiter                14.0%              64.7%   SSS (NASA's is enhanced)
 *   Saturn                 21.4%              68.2%   SSS (NASA's is enhanced)
 *
 * Note Earth: Blue Marble is *more* saturated and still the true-colour answer, because
 * deep ocean and vegetation really are that saturated. Saturation was a useful signal
 * for spotting enhancement, never a definition of truth.
 *
 * So `photometric` differs on three bodies out of ten. Presenting it as a complete
 * true-colour set would be the dishonest move; the UI states the count.
 *
 * **Neptune's is made here, not found.** NASA's alternative was pale, and painted: swirls
 * Neptune does not have, a black strip along its south edge, and three times too dark. So
 * Neptune's true-colour map keeps the illustrative map's Voyager 2 clouds and takes its
 * colour and brightness from photometry instead -- see CREDITS.md and
 * textureAlignment.test.ts, which recomputes the colour and measures the file against it.
 *
 * **Which is drawn is per body** (web/src/scene/drawnTexture.ts): Mars and Neptune from this
 * set, everything else from the illustrative one. Earth stays illustrative: Blue Marble's
 * oceans carry painted sea-floor relief and its land December's snow all year.
 */
export const TEXTURE_SETS: readonly {
  readonly id: TextureSetId;
  readonly label: string;
  readonly description: string;
}[] = [
  {
    id: 'illustrative',
    label: 'Illustrative',
    description:
      'Solar System Scope. NASA imagery with colour and contrast added by its ' +
      'authors: complete and vivid, and not a measurement. More saturated than what ' +
      'a camera would record.',
  },
  {
    id: 'photometric',
    label: 'True colour',
    description:
      'Differs on Earth, Mars and Neptune: a calibrated or mission product for Earth and ' +
      'Mars, and for Neptune the illustrative map in its measured colour. The other seven ' +
      'keep the illustrative map because no better source exists -- the NASA maps of ' +
      'Venus, Jupiter and Saturn are more enhanced, not less.',
  },
];

/** Bodies whose map actually changes between the two sets. */
export function bodiesDifferingBySet(): readonly string[] {
  return CATALOG.filter(
    (body) =>
      body.textures !== null &&
      body.textures.illustrative.file !== body.textures.photometric.file,
  ).map((body) => body.id);
}

/**
 * Uranus's rings, as measured: their radii, widths and equivalent depths, drawn into a strip
 * in the app (web/src/scene/ringBands.ts) rather than from a picture.
 *
 * The nine Earth found by stellar occultation in 1977-78 -- 6, 5, 4, alpha, beta, eta, gamma,
 * delta, epsilon -- the lambda ring and the broad dusty zeta Voyager 2 added in 1986, and the
 * broad faint components beside eta and delta. Radii of 6 to epsilon and lambda: Esposito et
 * al. 2002; their widths (a narrow ring's width varies round it; the mean of the published
 * range is used): Karkoschka 2001; equivalent depths: de Pater et al. 2013; zeta and its inward
 * extensions, as Keck saw them in 2004: de Pater et al. 2006. All as tabulated in "Rings of
 * Uranus" (Wikipedia), checked against the papers' values where those were to hand.
 *
 * **Drawn circular.** Most of them are not quite: epsilon's eccentricity is 0.0079 (French et
 * al. 1991), so it lies 406 km nearer Uranus at one end than the other and is 19.7 km wide
 * there, 96.4 km at the far end. The ring model is an annulus of one radial strip, which has
 * no room for a ring off-centre; each ring is drawn at its semi-major axis and mean width.
 *
 * **Not drawn: nu and mu**, the two outer dusty rings Hubble found in 2003 (Showalter &
 * Lissauer 2006), at 66,100-69,900 and 86,000-103,000 km. Their optical depths are 5e-6 and
 * 9e-6 -- seen face-on, they let through all but a hundred-thousandth of the light -- and
 * reaching them would double the strip's span, halving the resolution of the rings that do
 * show. Nor 1986U2R: de Pater et al. 2006 identify it with zeta, which has moved since.
 *
 * Their particles are about as dark as anything in the Solar System: geometric albedo about
 * 0.05 at most, Bond albedo under 0.02 (Ockert et al. 1987, J. Geophys. Res. 92, 14969).
 */
const URANUS_RINGS: RingSystem = {
  texture: null,
  innerRadiusKm: 26840,
  outerRadiusKm: 51200,
  bands: [
    { name: 'zeta (inner extension, zeta cc)', radiusKm: 30865, widthKm: 8050, equivalentDepthKm: 0.8 },
    { name: 'zeta (inner extension, zeta c)', radiusKm: 36370, widthKm: 2960, equivalentDepthKm: 1.5 },
    { name: 'zeta', radiusKm: 39600, widthKm: 3500, equivalentDepthKm: 1 },
    { name: '6', radiusKm: 41837, widthKm: 1.9, equivalentDepthKm: 0.41 },
    { name: '5', radiusKm: 42234, widthKm: 3.4, equivalentDepthKm: 0.91 },
    { name: '4', radiusKm: 42570, widthKm: 3.4, equivalentDepthKm: 0.71 },
    { name: 'alpha', radiusKm: 44718, widthKm: 7.4, equivalentDepthKm: 3.39 },
    { name: 'beta', radiusKm: 45661, widthKm: 8.75, equivalentDepthKm: 2.14 },
    { name: 'eta', radiusKm: 47175, widthKm: 2.3, equivalentDepthKm: 0.42 },
    // Its broad component, 40 km wide just outside it.
    { name: 'eta (broad component)', radiusKm: 47196, widthKm: 40, equivalentDepthKm: 0.85 },
    { name: 'gamma', radiusKm: 47627, widthKm: 4.15, equivalentDepthKm: 3.3 },
    // Its broad component, 10-12 km wide just inside it.
    { name: 'delta (broad component)', radiusKm: 48292, widthKm: 11, equivalentDepthKm: 0.3 },
    { name: 'delta', radiusKm: 48300, widthKm: 5.1, equivalentDepthKm: 2.2 },
    { name: 'lambda', radiusKm: 50023, widthKm: 1.5, equivalentDepthKm: 0.2 },
    { name: 'epsilon', radiusKm: 51149, widthKm: 58.05, equivalentDepthKm: 47 },
  ],
  particleAlbedo: 0.05,
};

/**
 * Neptune's rings, as Voyager 2 measured them in 1989 (Smith et al. 1989; the optical depths
 * of Le Verrier and Adams from its photopolarimeter, Horn et al. 1990), drawn as Uranus's are.
 *
 * **Not drawn: Arago**, a brightening at Lassell's outer edge under 100 km wide, whose depth
 * is not measured. **Nor the Adams ring's arcs** -- Fraternite, Egalite, Liberte, Courage --
 * five clumps within 40 degrees of its circumference where it is three to eight times
 * denser. They are the famous thing about these rings, and placing them is not done yet.
 * Their mean motion is known to about a ten-thousandth of a degree a day, which carried
 * from the last published positions to now would do; but they change from year to year
 * (Courage jumped 8 degrees forward; Liberte had almost gone by 2003: de Pater et al.
 * 2005), so they need the latest positions in their own longitude system, which have not
 * been brought in. Drawn at a guessed place they would be a picture, not a measurement, so
 * the ring is drawn as it is outside them.
 *
 * Their particles are as dark as Uranus's: geometric albedo about 0.05 (Smith et al. 1989).
 */
const NEPTUNE_RINGS: RingSystem = {
  texture: null,
  innerRadiusKm: 40900,
  outerRadiusKm: 62960,
  bands: [
    { name: 'Galle', radiusKm: 41900, widthKm: 2000, equivalentDepthKm: 0.15 },
    { name: 'Le Verrier', radiusKm: 53200, widthKm: 113, equivalentDepthKm: 0.7 },
    { name: 'Lassell', radiusKm: 55200, widthKm: 4000, equivalentDepthKm: 0.4 },
    // 15 to 50 km wide; 0.011 deep outside the arcs.
    { name: 'Adams', radiusKm: 62932, widthKm: 35, equivalentDepthKm: 0.4 },
  ],
  particleAlbedo: 0.05,
};

/** A sub-day sample spacing, written the way it is measured. */
function minutes(count: number): number {
  return count / 1440;
}

/** What differs from one moon to the next; everything else follows from it. */
interface MoonSpec {
  readonly id: string;
  readonly name: string;
  readonly horizonsId: string;
  readonly parent: string;
  /** The parent's Horizons body id: the center its vectors and elements are taken at. */
  readonly parentHorizonsId: string;
  readonly stepDays: number;
  readonly vectorWindow: 'full' | 'short';
  readonly gmKm3S2: number;
  readonly rotationPeriodHours: number;
  readonly axialTiltDeg: number | null;
  readonly color: string;
  /**
   * The surface map, or null for a moon drawn in flat colour.
   *
   * One map serves both sets: for no moon is there a calibrated product *and* an
   * illustrative one to choose between, so the choice would be a pretence. Most are
   * greyscale -- clear-filter mission mosaics -- because that is what exists. The origin
   * is measured from the pixels against a named feature, per moon, in
   * textureAlignment.test.ts.
   */
  readonly map: { readonly file: string; readonly longitudeOriginDeg: number } | null;
}

/**
 * A moon: its orbit from JPL, its shape and rotation from the IAU.
 *
 * Shape and rotation come together from moonRotation.ts, and they have to. Most of
 * these moons are triaxial rather than oblate -- Mimas is 207.8 x 196.7 x 190.6 km, its
 * long axis locked toward Saturn -- so drawing the real shape means knowing which way
 * the body faces, and a body stretched along the wrong axis would be a guess dressed as
 * a measurement.
 *
 * `radiusEquatorialKm` is the long axis a, not the mean radius: it is what the camera's
 * closest approach and the marker's size are measured against, and a camera allowed
 * inside Phobos's long end would be inside Phobos.
 *
 * Vectors are requested against the planet's body center, not the barycenter: that
 * makes each table the parent-relative state the frame tree sums, and it is what the
 * osculating elements need at their focus.
 */
function moon(spec: MoonSpec): BodyDefinition {
  const center = `500@${spec.parentHorizonsId}`;
  const orientation = MOON_ORIENTATION[spec.id];
  if (orientation === undefined) {
    throw new Error(`No IAU orientation for ${spec.id}.`);
  }
  const [a, b, c] = orientation.radiiKm;
  return {
    id: spec.id,
    name: spec.name,
    horizonsId: spec.horizonsId,
    stepDays: spec.stepDays,
    vectorWindow: spec.vectorWindow,
    center,
    elementsCenter: center,
    parent: spec.parent,
    kind: 'moon',
    radiusEquatorialKm: a,
    radiusPolarKm: c,
    // A spheroid needs only the two radii above; three are carried only when the
    // equator itself is not round.
    triaxialRadiiKm: a === b ? null : [a, b, c],
    gmKm3S2: spec.gmKm3S2,
    gmBodyOnlyKm3S2: spec.gmKm3S2,
    rotationPeriodHours: spec.rotationPeriodHours,
    axialTiltDeg: spec.axialTiltDeg,
    rotation: orientation.rotation,
    color: spec.color,
    drawOrbit: true,
    textures: spec.map === null ? null : { illustrative: spec.map, photometric: spec.map },
    rings: null,
    mission: null,
  };
}

/**
 * The major moons: the nineteen massive enough to have pulled themselves round, plus
 * Mars's two. Mimas, at 198 km, is the smallest body known to have done so.
 *
 * Sources:
 *   - Horizons ids and GM: JPL SSD planetary satellite physical parameters
 *     (ssd.jpl.nasa.gov/sats/phys_par), GM from each system's own satellite
 *     ephemeris -- DE440, MAR097, JUP365, SAT441, URA111, NEP097, PLU060.
 *   - Shapes: the IAU 2015 triaxial radii, in moonRotation.ts. The error column below
 *     is against the IAU mean radius, R, which the step was chosen by.
 *   - Rotation: every one of these is tidally locked, which Horizons states as
 *     "Rotational period = Synchronous", so the period is the sidereal orbital period.
 *     Negative, as for the planets, where the moon turns backwards against the IAU pole:
 *     Uranus's five, Triton and Charon. The full IAU elements and the shapes are in
 *     moonRotation.ts.
 *   - The Moon's 6.67 deg obliquity: the Horizons physical data sheet.
 *
 * **Sample spacing, measured against JPL.** Each moon's ephemeris was downloaded over
 * three orbits at a fifteenth of the step below, decimated to the step, and
 * re-interpolated with the app's own Hermite. Worst position error:
 *
 *   moon        step   per orbit   error        per year
 *   Moon        1 d       27.3      4.23 km  0.0024 R      365
 *   Phobos     15 m       30.6     0.048 km  0.0044 R   35,064
 *   Deimos     45 m       40.4     0.036 km  0.0057 R   11,688
 *   Io          2 h       21.2      8.62 km  0.0047 R    4,383
 *   Europa      4 h       21.3     14.08 km  0.0090 R    2,192
 *   Ganymede    8 h       21.5     20.68 km  0.0079 R    1,096
 *   Callisto   16 h       25.0     21.94 km  0.0091 R      548
 *   Mimas      45 m       30.2      1.06 km  0.0053 R   11,688
 *   Enceladus  75 m       26.3      2.07 km  0.0082 R    7,013
 *   Tethys      2 h       22.7      4.50 km  0.0085 R    4,383
 *   Dione     150 m       26.3      3.24 km  0.0058 R    3,506
 *   Rhea        4 h       27.1      3.96 km  0.0052 R    2,192
 *   Titan      16 h       23.9     18.84 km  0.0073 R      548
 *   Iapetus   1.5 d       52.9      2.87 km  0.0039 R      244
 *   Miranda    90 m       22.6      2.02 km  0.0086 R    5,844
 *   Ariel       3 h       20.2      4.66 km  0.0081 R    2,922
 *   Umbriel     4 h       24.9      2.90 km  0.0050 R    2,192
 *   Titania     8 h       26.1      3.82 km  0.0048 R    1,096
 *   Oberon     12 h       26.9      4.58 km  0.0060 R      731
 *   Triton      7 h       20.1      8.65 km  0.0064 R    1,252
 *   Charon     12 h       12.8      2.95 km  0.0049 R      731
 *
 * The rule is the planets' own: under a hundredth of the body's radius. What falls
 * out is that about 24 samples an orbit does it for nearly everything, because
 * Hermite error goes as (step x angular rate)^4 and a moon's radius is a similar
 * fraction of its orbit across the whole set. Two need more. Deimos and Phobos are
 * so small against their orbits that 40 and 31 samples are needed to hold 60 m and
 * 50 m. Iapetus needs 53 because the Sun perturbs its distant orbit hard enough to
 * bend it within a revolution. Charon, the other way, gets by on 13: it is large
 * against an orbit only 33 Pluto radii across.
 *
 * That sums to 99,700 samples a year -- six times the entire twenty-year planetary
 * set -- which is why the fast moons carry the short window and ship in chunks. The
 * Moon is the exception: at one sample a day its twenty years cost less than
 * Mercury's, so it takes the full window like a planet.
 */
const MOONS: readonly BodyDefinition[] = [
  moon({
    id: 'moon',
    name: 'Moon',
    horizonsId: '301',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    vectorWindow: 'full',
    gmKm3S2: 4902.800066,
    rotationPeriodHours: 655.7199,
    axialTiltDeg: 6.67,
    color: '#b8b8b8',
    map: { file: 'moon.jpg', longitudeOriginDeg: 180 },
  }),
  moon({
    id: 'phobos',
    name: 'Phobos',
    horizonsId: '401',
    parent: 'mars',
    parentHorizonsId: '499',
    stepDays: minutes(15),
    vectorWindow: 'short',
    gmKm3S2: 0.0007087,
    rotationPeriodHours: 7.6538,
    axialTiltDeg: null,
    color: '#a08a78',
    map: { file: 'phobos.jpg', longitudeOriginDeg: 180 },
  }),
  moon({
    id: 'deimos',
    name: 'Deimos',
    horizonsId: '402',
    parent: 'mars',
    parentHorizonsId: '499',
    stepDays: minutes(45),
    vectorWindow: 'short',
    gmKm3S2: 0.0000962,
    rotationPeriodHours: 30.2986,
    axialTiltDeg: null,
    color: '#b8a48c',
    // Left in flat colour on purpose. The one global map (Stooke, from Viking) cannot
    // be placed: its USGS world file puts longitude 0 at the left edge, the author's
    // own guide puts it in the middle, and Deimos's only named craters -- Voltaire and
    // Swift, 1 to 2 km across -- cannot be picked out of it to settle which. Half a turn
    // wrong would look exactly as plausible as right.
    map: null,
  }),
  moon({
    id: 'io',
    name: 'Io',
    horizonsId: '501',
    parent: 'jupiter',
    parentHorizonsId: '599',
    stepDays: minutes(120),
    vectorWindow: 'short',
    gmKm3S2: 5959.91547,
    rotationPeriodHours: 42.4593,
    axialTiltDeg: null,
    color: '#e6d45c',
    map: { file: 'io.jpg', longitudeOriginDeg: 180 },
  }),
  moon({
    id: 'europa',
    name: 'Europa',
    horizonsId: '502',
    parent: 'jupiter',
    parentHorizonsId: '599',
    stepDays: minutes(240),
    vectorWindow: 'short',
    gmKm3S2: 3202.7121,
    rotationPeriodHours: 85.2283,
    axialTiltDeg: null,
    color: '#d2c2a0',
    map: { file: 'europa.jpg', longitudeOriginDeg: 0 },
  }),
  moon({
    id: 'ganymede',
    name: 'Ganymede',
    horizonsId: '503',
    parent: 'jupiter',
    parentHorizonsId: '599',
    stepDays: minutes(480),
    vectorWindow: 'short',
    gmKm3S2: 9887.83275,
    rotationPeriodHours: 171.7093,
    axialTiltDeg: null,
    color: '#aca296',
    map: { file: 'ganymede.jpg', longitudeOriginDeg: 0 },
  }),
  moon({
    id: 'callisto',
    name: 'Callisto',
    horizonsId: '504',
    parent: 'jupiter',
    parentHorizonsId: '599',
    stepDays: minutes(960),
    vectorWindow: 'short',
    gmKm3S2: 7179.2834,
    rotationPeriodHours: 400.5364,
    axialTiltDeg: null,
    color: '#8a7e70',
    map: { file: 'callisto.jpg', longitudeOriginDeg: 0 },
  }),
  moon({
    id: 'mimas',
    name: 'Mimas',
    horizonsId: '601',
    parent: 'saturn',
    parentHorizonsId: '699',
    stepDays: minutes(45),
    vectorWindow: 'short',
    gmKm3S2: 2.50349,
    rotationPeriodHours: 22.6181,
    axialTiltDeg: null,
    color: '#c4c4c4',
    map: { file: 'mimas.jpg', longitudeOriginDeg: 180 },
  }),
  moon({
    id: 'enceladus',
    name: 'Enceladus',
    horizonsId: '602',
    parent: 'saturn',
    parentHorizonsId: '699',
    stepDays: minutes(75),
    vectorWindow: 'short',
    gmKm3S2: 7.21037,
    rotationPeriodHours: 32.8852,
    axialTiltDeg: null,
    color: '#eef2f6',
    map: { file: 'enceladus.jpg', longitudeOriginDeg: 0 },
  }),
  moon({
    id: 'tethys',
    name: 'Tethys',
    horizonsId: '603',
    parent: 'saturn',
    parentHorizonsId: '699',
    stepDays: minutes(120),
    vectorWindow: 'short',
    gmKm3S2: 41.21353,
    rotationPeriodHours: 45.3072,
    axialTiltDeg: null,
    color: '#dcdcd4',
    map: { file: 'tethys.jpg', longitudeOriginDeg: 180 },
  }),
  moon({
    id: 'dione',
    name: 'Dione',
    horizonsId: '604',
    parent: 'saturn',
    parentHorizonsId: '699',
    stepDays: minutes(150),
    vectorWindow: 'short',
    gmKm3S2: 73.11607,
    rotationPeriodHours: 65.686,
    axialTiltDeg: null,
    color: '#c8c8c0',
    map: { file: 'dione.jpg', longitudeOriginDeg: 180 },
  }),
  moon({
    id: 'rhea',
    name: 'Rhea',
    horizonsId: '605',
    parent: 'saturn',
    parentHorizonsId: '699',
    stepDays: minutes(240),
    vectorWindow: 'short',
    gmKm3S2: 153.94175,
    rotationPeriodHours: 108.42,
    axialTiltDeg: null,
    color: '#bcb8b0',
    map: { file: 'rhea.jpg', longitudeOriginDeg: 180 },
  }),
  moon({
    id: 'titan',
    name: 'Titan',
    horizonsId: '606',
    parent: 'saturn',
    parentHorizonsId: '699',
    stepDays: minutes(960),
    vectorWindow: 'short',
    gmKm3S2: 8978.1371,
    rotationPeriodHours: 382.6908,
    axialTiltDeg: null,
    color: '#dca84e',
    map: { file: 'titan.jpg', longitudeOriginDeg: 0 },
  }),
  moon({
    id: 'iapetus',
    name: 'Iapetus',
    horizonsId: '608',
    parent: 'saturn',
    parentHorizonsId: '699',
    stepDays: 1.5,
    vectorWindow: 'short',
    gmKm3S2: 120.51511,
    rotationPeriodHours: 1903.944,
    axialTiltDeg: null,
    color: '#a8987f',
    map: { file: 'iapetus.jpg', longitudeOriginDeg: 180 },
  }),
  moon({
    id: 'miranda',
    name: 'Miranda',
    horizonsId: '705',
    parent: 'uranus',
    parentHorizonsId: '799',
    stepDays: minutes(90),
    vectorWindow: 'short',
    gmKm3S2: 4.3,
    rotationPeriodHours: -33.9235,
    axialTiltDeg: null,
    color: '#b4b4b4',
    map: { file: 'miranda.jpg', longitudeOriginDeg: 180 },
  }),
  moon({
    id: 'ariel',
    name: 'Ariel',
    horizonsId: '701',
    parent: 'uranus',
    parentHorizonsId: '799',
    stepDays: minutes(180),
    vectorWindow: 'short',
    gmKm3S2: 83.5,
    rotationPeriodHours: -60.4891,
    axialTiltDeg: null,
    color: '#ccc8c2',
    map: { file: 'ariel.jpg', longitudeOriginDeg: 180 },
  }),
  moon({
    id: 'umbriel',
    name: 'Umbriel',
    horizonsId: '702',
    parent: 'uranus',
    parentHorizonsId: '799',
    stepDays: minutes(240),
    vectorWindow: 'short',
    gmKm3S2: 85.1,
    rotationPeriodHours: -99.4602,
    axialTiltDeg: null,
    color: '#8e8a86',
    map: { file: 'umbriel.jpg', longitudeOriginDeg: 180 },
  }),
  moon({
    id: 'titania',
    name: 'Titania',
    horizonsId: '703',
    parent: 'uranus',
    parentHorizonsId: '799',
    stepDays: minutes(480),
    vectorWindow: 'short',
    gmKm3S2: 226.9,
    rotationPeriodHours: -208.9409,
    axialTiltDeg: null,
    color: '#b6aea6',
    map: { file: 'titania.jpg', longitudeOriginDeg: 180 },
  }),
  moon({
    id: 'oberon',
    name: 'Oberon',
    horizonsId: '704',
    parent: 'uranus',
    parentHorizonsId: '799',
    stepDays: minutes(720),
    vectorWindow: 'short',
    gmKm3S2: 205.3,
    rotationPeriodHours: -323.1177,
    axialTiltDeg: null,
    color: '#a69e96',
    map: { file: 'oberon.jpg', longitudeOriginDeg: 180 },
  }),
  moon({
    id: 'triton',
    name: 'Triton',
    horizonsId: '801',
    parent: 'neptune',
    parentHorizonsId: '899',
    stepDays: minutes(420),
    vectorWindow: 'short',
    gmKm3S2: 1428.49546,
    // Negative, like Uranus and its moons: turning backwards against the IAU pole, which
    // is what the sign means across this catalog. A first version made it positive on
    // the grounds that a locked moon turns the way it orbits -- true, and the wrong
    // question. JPL settled it: measured the other way, Triton's sub-Neptune longitude
    // came out 5.5 degrees from Horizons on every date, exactly twice its own value.
    rotationPeriodHours: -141.0445,
    axialTiltDeg: null,
    color: '#d6cac2',
    map: { file: 'triton.jpg', longitudeOriginDeg: 180 },
  }),
  moon({
    id: 'charon',
    name: 'Charon',
    horizonsId: '901',
    parent: 'pluto',
    parentHorizonsId: '999',
    stepDays: minutes(720),
    vectorWindow: 'short',
    gmKm3S2: 106.1,
    // Pluto's own day, within seconds: the two are locked to each other.
    rotationPeriodHours: -153.2935,
    axialTiltDeg: null,
    color: '#aca49a',
    map: { file: 'charon.jpg', longitudeOriginDeg: 180 },
  }),
];

/** What differs from one spacecraft to the next. */
interface SpacecraftSpec {
  readonly id: string;
  readonly name: string;
  readonly horizonsId: string;
  /** Null for a craft in orbit about the Sun; the body id for one tied to a planet. */
  readonly parent: string | null;
  readonly parentHorizonsId: string | null;
  /** The coarse step refinement starts from, days. See `SPACECRAFT` below. */
  readonly stepDays: number;
  /**
   * Largest deployed dimension, metres, or null where none is published: the radius is
   * then UNPUBLISHED_SPAN_M's nominal one, which only frames the camera, and the body says
   * so (radiusPublished false), as a small moon of unknown size does.
   */
  readonly spanM: number | null;
  readonly launchUtc: string;
  readonly operator: string;
  /** See Mission.endUtc: only for a craft that was destroyed. */
  readonly endUtc?: string;
  /** See Mission.windowMonths: only for a craft in close orbit about another body. */
  readonly windowMonths?: number;
  readonly color: string;
  /** See CraftShape, and SHAPES below for where each one comes from. */
  readonly shape: CraftShape | null;
}

/**
 * A spacecraft: its path from JPL, and nothing drawn that is not known.
 *
 * No orbit line, because a spacecraft does not fly a conic -- its path is gravity
 * assists, burns and hand-overs between trajectory files, and an osculating ellipse
 * through it would be a shape it never follows. No sphere either: the radius stands for
 * the craft's size so the camera can frame it, and there is no model yet to put there.
 */
function spacecraft(spec: SpacecraftSpec): BodyDefinition {
  const center = spec.parentHorizonsId === null ? SSB_CENTER : `500@${spec.parentHorizonsId}`;
  const radiusKm = (spec.spanM ?? UNPUBLISHED_SPAN_M) / 2 / 1000;
  return {
    id: spec.id,
    name: spec.name,
    horizonsId: spec.horizonsId,
    stepDays: spec.stepDays,
    vectorWindow: 'mission',
    center,
    elementsCenter: center,
    parent: spec.parent,
    kind: 'spacecraft',
    radiusEquatorialKm: radiusKm,
    radiusPolarKm: radiusKm,
    triaxialRadiiKm: null,
    // A few thousand kilograms is a GM of 1e-16 km^3/s^2: nothing orbits it, and it
    // bends nothing it passes.
    gmKm3S2: 0,
    gmBodyOnlyKm3S2: 0,
    rotationPeriodHours: null,
    axialTiltDeg: null,
    rotation: null,
    color: spec.color,
    drawOrbit: false,
    textures: null,
    rings: null,
    mission: {
      launchUtc: spec.launchUtc,
      operator: spec.operator,
      endUtc: spec.endUtc ?? null,
      windowMonths: spec.windowMonths ?? null,
      site: null,
      shape: spec.shape,
    },
    ...(spec.spanM === null ? { radiusPublished: false } : {}),
  };
}

/**
 * The span a craft of no published size is framed by, metres: a nominal metre, as a small
 * moon of unknown size gets a nominal kilometre. Not a measurement, and nothing is drawn
 * that size: such a craft has no shape either, and is a marker at any range.
 */
const UNPUBLISHED_SPAN_M = 1;

/**
 * What each craft looks like up close, and which way it faces. See CraftShape.
 *
 * **Models.** NASA's own, from NASA 3D Resources (science.nasa.gov/3d-resources and the
 * nasa/NASA-3D-Resources mirror), compressed for the web -- see web/public/models/
 * CREDITS.md for each file's source and how it was processed. NASA's 3D content is
 * "generally not subject to copyright in the United States" and may be used for
 * "computer graphical simulations and Internet Web pages", with NASA acknowledged as
 * the source. None states its units; every one measures in metres against a published
 * dimension, within 10%:
 *
 *   model            measured                      published
 *   Voyager          dish 3.82 m                   3.7 m high-gain antenna
 *   Pioneer 10       dish 2.88 m                   2.74 m
 *   New Horizons     dish 1.94 m                   2.1 m
 *   Parker           shield mount 2.18 m           2.3 m heat shield
 *   JWST             sunshield 21.0 x 12.9 m       21.2 x 14.2 m
 *   Europa Clipper   span 30.50 m                  30.5 m
 *
 * One model serves both Voyagers, and Pioneer 10's serves Pioneer 11: the pairs were
 * built alike, and no model of the second of either was published.
 *
 * **Axes** were read off the geometry, since no model documents them: each dish's
 * opening side by where its feed sits, Parker's shield by its mounting at -Z, JWST's
 * sunshield by the telescope standing on its +Y side, Clipper's cells by their normals
 * (+Z, all 3,200 of them).
 *
 * **Boxes**, where no model may be used, are as long as the craft's solar-array span,
 * as wide as one array and as deep as its body, every figure published, and face the Sun
 * with their broad side, as the arrays they stand for do. Juice, Lucy and Psyche were
 * boxes here once: see ESA_SHAPES and EYES_SHAPES.
 */
const SUN_FACING_BOX = {
  pointsAt: 'sun',
  pointingPart: 'solar-arrays',
  pointingAxis: [0, 0, 1],
  rollAxis: [0, 1, 0],
} as const;
const SHAPES = {
  voyager: {
    model: 'voyager.glb',
    pivot: [0.0025109, 0.92104, 1.5063],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'earth',
    pointingPart: 'dish',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
  pioneer: {
    model: 'pioneer.glb',
    pivot: [-0.067796, 0.16485, 0.59646],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'earth',
    pointingPart: 'dish',
    pointingAxis: [0, 0, -1],
    rollAxis: [0, -1, 0],
  },
  newHorizons: {
    model: 'new-horizons.glb',
    pivot: [0.00035658, 0.13364, -0.021865],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'earth',
    pointingPart: 'dish',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
  parker: {
    model: 'parker-solar-probe.glb',
    pivot: [0.089903, 0.26138, -0.086697],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'heat-shield',
    pointingAxis: [0, 0, -1],
    rollAxis: [0, 1, 0],
  },
  jwst: {
    model: 'jwst.glb',
    pivot: [-0.017468, -0.72433, 0.19388],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'sunshield',
    pointingAxis: [0, -1, 0],
    rollAxis: [1, 0, 0],
  },
  europaClipper: {
    model: 'europa-clipper.glb',
    pivot: [-0.39818, 0.31118, 1.7586],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 0, 1],
    rollAxis: [0, 1, 0],
  },
} as const satisfies Record<string, CraftShape>;

/**
 * NASA's own models from Eyes on the Solar System (eyes.nasa.gov/assets/static/models/),
 * step A5f, credited NASA/JPL-Caltech. No licence is stated in them or around them; NASA
 * Eyes was asked on 2026-10-08 and had not answered when they were added, under NASA's
 * media guidelines, on 2026-10-14. It answered by email on 2026-10-19 (Jason Craig, JPL):
 * "Yes, you may use those models, as long as you continue to give credit to NASA" -- these
 * six only; see web/public/models/CREDITS.md.
 *
 * Two more, Hayabusa2 and Danuri, are NASA's models of JAXA's and KARI's craft. They
 * were added on 2026-10-19 on the basis the six were first added on -- NASA's media
 * guidelines, credited to NASA -- and lie outside that permission, which is to be asked
 * for them separately.
 *
 * Every one is in metres -- Eyes itself loads them at 0.001, to kilometres:
 *
 *   model       measured                       published
 *   Lucy        15.60 m across the arrays      15.8 m (NASA)
 *   Psyche      24.74 m across the arrays      24.76 m (JPL)
 *   IMAP        2.57 m across the body         2.4 m deck; its boom reaches 3.8 m out
 *   ESCAPADE    4.89 m across the arrays       4.88 m (Horizons; NASA SVS)
 *   CAPSTONE    1.43 m across the arrays       the 12U bus only (0.37 m): the arrays'
 *                                              span is NASA's model's, not published
 *   Orion       19.34 m tip to tip, the X      18.9 m (Orion by the numbers)
 *               of its four wings
 *   Hayabusa2   6.00 x 4.24 m, the paddles     6 x 4.23 m paddles deployed (JAXA)
 *   Danuri      6.30 m across the arrays       6.3 m (NASA/KARI launch press kit)
 *
 * **Axes**, from the geometry and which side the cell texture is on: Lucy's arrays and
 * high-gain antenna both face +z; Psyche's cells +y; IMAP spins about +y, its sunward
 * deck; ESCAPADE's cells face (0, 0.643, 0.766), +z tilted 40 degrees; CAPSTONE's -z;
 * Orion's -y, aft, the crew module's apex at +y. Hayabusa2's cells face +y, the dark
 * side of its paddles (the other is tan), with the high-gain antenna, while the sampler
 * horn hangs on -y: JAXA's frame kernel (hyb2_v17.tf) puts the antenna boresight on +Z
 * and the sampler below. Danuri's cells face +z, its arrays spanning x. One model serves
 * both ESCAPADE probes, and one both Orions (Artemis I and II), as in Eyes.
 *
 * **Rules**, as for the boxes they replace: arrays to the Sun; IMAP's spin axis. Danuri,
 * like the other lunar orbiters, really points its instruments at the Moon and turns its
 * arrays; this draws the arrays on the Sun, as LRO's are.
 */
const EYES_SHAPES = {
  lucy: {
    model: 'lucy.glb',
    pivot: [0, -1.2711, 0.010649],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 0, 1],
    rollAxis: [0, 1, 0],
  },
  psyche: {
    model: 'psyche.glb',
    pivot: [-0.11403, 1.4469, 1.2501],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
  imap: {
    model: 'imap.glb',
    pivot: [-0.31871, 0.43419, 0.076169],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'spin-axis',
    pointingAxis: [0, 1, 0],
    rollAxis: [1, 0, 0],
  },
  escapade: {
    model: 'escapade.glb',
    pivot: [-0.066054, 0.56698, -0.084687],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    // The cells' normal, +z tilted 40 degrees toward +y: (0, sin 40, cos 40).
    pointingAxis: [0, 0.6427876096865393, 0.766044443118978],
    rollAxis: [1, 0, 0],
  },
  capstone: {
    model: 'capstone.glb',
    pivot: [0.00091695, -0.13809, 0.040807],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 0, -1],
    rollAxis: [1, 0, 0],
  },
  orion: {
    model: 'orion.glb',
    pivot: [0.014319, -1.791, 0.091866],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, -1, 0],
    rollAxis: [1, 0, 0],
  },
  hayabusa2: {
    model: 'hayabusa2.glb',
    pivot: [-0.3136, -0.31245, -0.02559],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 1, 0],
    // The paddles' 4.24 m width, as the box it replaces held its width to the north.
    rollAxis: [1, 0, 0],
  },
  danuri: {
    model: 'danuri.glb',
    pivot: [0.0286, 0.27301, 0.45477],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 0, 1],
    rollAxis: [0, 1, 0],
  },
} as const satisfies Record<string, CraftShape>;

/**
 * ESA's models, step A5e: used by ESA's written permission, received 2026-10-09, for
 * these six only -- see web/public/models/CREDITS.md. Its conditions: the original
 * geometry preserved (converted and compressed, never simplified: every file keeps its
 * source's triangle count, checked), and "3D models © ESA (European Space Agency)."
 * shown wherever they are used, which `modelOwner` drives.
 *
 * Sources: ESA Sci-Fleet (scifleet.esa.int/data/satellites.json, files under
 * /downloads/<id>/), converted from FBX; where Sci-Fleet has none or it is not to scale,
 * the ESA SPICE Cosmographia parts (spiftp.esac.esa.int/data/SPICE/<MISSION>/misc/cosmo/),
 * assembled as the mission's Cosmographia configuration places them, with its frame and
 * structure kernels:
 *
 *   model          source              unit     measured              published
 *   Juice          SPICE, 34 parts     m        26.76 m tip to tip    27.1 m (ESA specs)
 *   Solar Orbiter  Sci-Fleet           cm       17.91 m across        18 m (factsheet)
 *   BepiColombo    Sci-Fleet, stack    cm       29.99 m across        ~30 m (factsheet)
 *   Hera           SPICE, 16 parts     m        11.45 m across        11.5 m (ESA)
 *   Euclid         Sci-Fleet           cm       5.30 m tall           4.7 m (ESA)
 *   Gaia           Sci-Fleet           note     197.46 units          10.2 m shield (ESA)
 *
 * The SPICE models are cited as the SPICE Service asks, by their datasets' DOIs:
 *   ESA SPICE Service, JUICE Operational SPICE Kernel Dataset, https://doi.org/10.5270/esa-ybmj68p
 *   ESA SPICE Service, Hera Operational SPICE Kernel Dataset, https://doi.org/10.57780/esa-k25x2cv
 *
 * Sci-Fleet's Juice is a stylised 12 m model, not to scale, so the SPICE CAD parts are
 * used instead, booms deployed, arrays and medium-gain antenna at their zero angle.
 * Hera is not on Sci-Fleet at all. Euclid reads as centimetres like its siblings but is
 * 13% taller than ESA's 4.7 m and 8% narrower than its 3.7 m -- the antenna hanging
 * below counts in the height -- and is kept as the file has it. Gaia's file is in no
 * metric unit: its shield, 197.46 units across, is scaled to ESA's 10.2 m.
 *
 * **Axes**, read off the geometry and, for the SPICE models, their frame kernels:
 * Juice's arrays face -x at zero angle, as does its high-gain antenna (the frame kernel:
 * the arrays' zero is "aligned to bus -X, nominal direction of HGA"); Solar Orbiter's
 * heat shield faces +x; BepiColombo's transfer-module wings lie along x with their
 * cells on +-y, which side is not determinable and +y is a choice; Hera's arrays face
 * +-x, with its antenna opening to +x; Euclid's sunshield faces +x; Gaia's shield faces
 * -y, along its spin axis.
 *
 * **Rules**, as before: arrays, heat shield or sunshield to the Sun. Gaia's is a
 * simplification: it spins with its axis 45 degrees from the Sun, the axis precessing
 * every 63 days, and the shield is drawn square on.
 */
const ESA_SHAPES = {
  juice: {
    model: 'juice.glb',
    pivot: [1.0942, 3.1561, 0.093976],
    modelOwner: 'ESA',
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [-1, 0, 0],
    rollAxis: [0, 1, 0],
  },
  solarOrbiter: {
    model: 'solar-orbiter.glb',
    pivot: [114.66, 327.1, -55.003],
    modelOwner: 'ESA',
    metresPerUnit: 0.01,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'heat-shield',
    pointingAxis: [1, 0, 0],
    rollAxis: [0, 1, 0],
  },
  bepicolombo: {
    model: 'bepicolombo.glb',
    pivot: [18.06, 353.24, 89.878],
    modelOwner: 'ESA',
    metresPerUnit: 0.01,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
  hera: {
    model: 'hera.glb',
    pivot: [0.010667, 1.2753, -0.0083835],
    modelOwner: 'ESA',
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [1, 0, 0],
    rollAxis: [0, 1, 0],
  },
  euclid: {
    model: 'euclid.glb',
    pivot: [13.235, 13.72, 3.4906],
    modelOwner: 'ESA',
    metresPerUnit: 0.01,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'sunshield',
    pointingAxis: [1, 0, 0],
    rollAxis: [0, 1, 0],
  },
  gaia: {
    model: 'gaia.glb',
    pivot: [0, 4.965, -8.1452],
    modelOwner: 'ESA',
    // 197.46 units across the shield in the file; 10.2 m deployed (ESA, sci.esa.int).
    metresPerUnit: 0.051656,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'sunshield',
    pointingAxis: [0, -1, 0],
    rollAxis: [1, 0, 0],
  },
} as const satisfies Record<string, CraftShape>;

/**
 * The interplanetary spacecraft.
 *
 * Sources:
 *   - Paths: JPL Horizons, each craft's own reconstructed and predicted trajectory.
 *     What Horizons covers is asked each run rather than written here, because it moves:
 *     a mission still flying gets a new predicted trajectory every few weeks.
 *   - Launch instants: the Horizons object summary for each craft, except Voyager 1,
 *     whose summary lists the date of the 6th in its timeline; the launch was
 *     1977-09-05 12:56 UTC, which is also where its trajectory begins.
 *   - Spans: Horizons' summary where it gives one (New Horizons 2.5 m, JWST's
 *     21.197 m sunshield, Europa Clipper 30.5 m, Lucy 14.25 m, Psyche 24.76 m);
 *     otherwise NASA's mission pages (Voyager's 13 m magnetometer boom, Pioneer's
 *     6.6 m one, Parker's 3 m height) and ESA's Juice specifications (27.1 m across
 *     the solar arrays).
 *
 * **Sampling.** Not one step per craft, which is what the planets and moons get: no
 * single step can follow Juice through a year of cruise and through its Earth flyby
 * both. `stepDays` is where the adaptive refinement starts, and it refines down to a
 * minute wherever the interpolation would miss by more than SPACECRAFT_TOLERANCE_KM.
 * The step is only a starting guess, so a wrong one costs requests rather than
 * accuracy. The five coasting out of the Solar System start at 32 days, and there the
 * Voyagers and Pioneers need no refinement at all -- worst estimate 2 m -- so each is
 * one request and 229 samples for twenty years. That matters more than for the others,
 * because a table this small ships whole and is waited for at startup: at eight days
 * the five cost 190 KB compressed, at 32 they cost 58. New Horizons refines only at
 * its trajectory seams. The rest start at one day.
 *
 * Measured over the twenty-year window, 2026-09-25:
 *
 *   craft               samples   refinements   chunks
 *   Voyager 1, 2, Pioneer 10, 11   229 each     0      1
 *   New Horizons             465        53       1
 *   Parker Solar Probe    92,947       120      63
 *   JWST                   3,789        22       3
 *   Juice                  4,545        48       4
 *   Europa Clipper        32,317       285      22
 *   Lucy                   5,035        61       4
 *   Psyche                 3,019       252       3
 *
 * Parker is most of it, and for the reason it exists: twenty-odd perihelia at up to
 * 190 km/s, each needing minutes. Psyche's many short refinements are most likely its
 * electric thrusters switching on and off, each one a kink in the path -- not verified.
 * Against JPL at off-grid instants inside the hardest stretches -- two Earth flybys, a
 * Mars flyby, a perihelion -- the worst miss is 110 m; see spacecraftJpl.test.ts.
 *
 * JWST hangs off Earth rather than the Sun, because that is what it moves with: it
 * circles the Sun-Earth L2 point 1.5 million km beyond Earth, and against Earth its
 * six-month halo orbit is what the samples have to follow.
 */
const SPACECRAFT: readonly BodyDefinition[] = [
  spacecraft({
    id: 'voyager-1',
    shape: SHAPES.voyager,
    name: 'Voyager 1',
    horizonsId: '-31',
    parent: null,
    parentHorizonsId: null,
    stepDays: 32,
    spanM: 13,
    launchUtc: '1977-09-05T12:56:00Z',
    operator: 'NASA',
    color: '#c9b37a',
  }),
  spacecraft({
    id: 'voyager-2',
    shape: SHAPES.voyager,
    name: 'Voyager 2',
    horizonsId: '-32',
    parent: null,
    parentHorizonsId: null,
    stepDays: 32,
    spanM: 13,
    launchUtc: '1977-08-20T14:29:00Z',
    operator: 'NASA',
    color: '#b8a36c',
  }),
  spacecraft({
    id: 'pioneer-10',
    shape: SHAPES.pioneer,
    name: 'Pioneer 10',
    horizonsId: '-23',
    parent: null,
    parentHorizonsId: null,
    stepDays: 32,
    spanM: 6.6,
    launchUtc: '1972-03-03T01:49:00Z',
    operator: 'NASA',
    color: '#a8a8b8',
  }),
  spacecraft({
    id: 'pioneer-11',
    shape: SHAPES.pioneer,
    name: 'Pioneer 11',
    horizonsId: '-24',
    parent: null,
    parentHorizonsId: null,
    stepDays: 32,
    spanM: 6.6,
    launchUtc: '1973-04-06T02:11:00Z',
    operator: 'NASA',
    color: '#9898a8',
  }),
  spacecraft({
    id: 'new-horizons',
    shape: SHAPES.newHorizons,
    name: 'New Horizons',
    horizonsId: '-98',
    parent: null,
    parentHorizonsId: null,
    stepDays: 32,
    spanM: 2.5,
    launchUtc: '2006-01-19T19:00:00Z',
    operator: 'NASA',
    color: '#d8c8a0',
  }),
  spacecraft({
    id: 'parker-solar-probe',
    shape: SHAPES.parker,
    name: 'Parker Solar Probe',
    horizonsId: '-96',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 3,
    launchUtc: '2018-08-12T07:31:00Z',
    operator: 'NASA',
    color: '#e0a060',
  }),
  spacecraft({
    id: 'jwst',
    shape: SHAPES.jwst,
    name: 'James Webb Space Telescope',
    horizonsId: '-170',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: 21.197,
    launchUtc: '2021-12-25T12:20:00Z',
    operator: 'NASA / ESA / CSA',
    color: '#e8c860',
  }),
  spacecraft({
    id: 'juice',
    shape: ESA_SHAPES.juice,
    name: 'Juice',
    horizonsId: '-28',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 27.1,
    launchUtc: '2023-04-14T12:14:36Z',
    operator: 'ESA',
    color: '#7fb0e0',
  }),
  spacecraft({
    id: 'europa-clipper',
    shape: SHAPES.europaClipper,
    name: 'Europa Clipper',
    horizonsId: '-159',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 30.5,
    launchUtc: '2024-10-14T16:06:00Z',
    operator: 'NASA',
    color: '#80c8c0',
  }),
  spacecraft({
    id: 'lucy',
    shape: EYES_SHAPES.lucy,
    name: 'Lucy',
    horizonsId: '-49',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 14.25,
    launchUtc: '2021-10-16T09:34:00Z',
    operator: 'NASA',
    color: '#c0a0d8',
  }),
  spacecraft({
    id: 'psyche',
    shape: EYES_SHAPES.psyche,
    name: 'Psyche',
    horizonsId: '-255',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 24.76,
    launchUtc: '2023-10-13T14:19:43Z',
    operator: 'NASA',
    color: '#a0c890',
  }),
];

/**
 * The shapes of the second batch, step A5. Same rules as SHAPES; see web/public/models/
 * CREDITS.md for the files.
 *
 * **Scale.** Four NASA models are in metres (Cassini, Dawn, Kepler, Spitzer, each within
 * 7% of a published dimension). Nine are in arbitrary units and are scaled by one
 * published dimension against the same extent measured in the file:
 *
 *   model        extent in the file        published                       metres/unit
 *   OSIRIS-REx   34.65 along z (arrays)    6.2 m with arrays deployed      0.17893
 *   STEREO       3142.19 along x (arrays)  6.47 m deployed (Horizons)      0.0020591
 *   ACE          1345.30 along z           8.3 m wingspan (Caltech ASC)    0.0061697
 *   DSCOVR       79.7 across the bus (x)   72 in (NOAA: "54 by 72 inches") 0.02296
 *   SOHO         43.27 along x (arrays)    9.5 m span (SOHO fact sheet)    0.21955
 *   Roman        411.92 along x (tube)     12.8 m tall, cover open (SVS)   0.031074
 *   TESS         37.10 along x (arrays)    3.9 m deployed                  0.10512
 *   Wind         3.06 across the drum      2.4 m (Wind CMAD)               0.784
 *   DART         40.34 along x (arrays)    18.3 m: two 8.5 m arrays (APL)  0.4537
 *                                          on a 1.3 m bus, summed
 *
 * Wind's model draws its 100 m wire antennas a few metres long; they are 0.38 mm thick
 * and would not show at any length. DART's is NASA's printable STL, converted to GLB:
 * one untextured mesh, its arrays' cell side not determinable from a closed print
 * shell, so the sign of its pointing axis is a choice.
 *
 * TESS's 3.9 m is the manufacturer's figure as carried by spaceflight101 -- no NASA page
 * states it -- and SOHO's model is longer for its height than the craft is, so it is
 * scaled by its span, the dimension that frames it.
 *
 * **Axes**, read off each model's geometry: Cassini's dish opens to +y; Dawn's and
 * Kepler's cells by their normals, z and x, the sign Dawn's by its dish on +z and
 * Kepler's -- not determinable from geometry alone -- by its cells' majority facing +x;
 * Spitzer's flat solar panel and shield on -z; OSIRIS-REx's dish and arrays face -y;
 * STEREO's arrays face +y, its radio antennas trailing on -y; ACE spins about y (which
 * end faces the Sun is not determinable from the model, and does not show on a spinning
 * craft); DSCOVR's dish and EPIC look along +z, toward Earth; SOHO's arrays lie in xz
 * with the payload rising on +y; Roman's solar-array sunshield is on +y; TESS's
 * cameras look along +y, away from the Sun.
 *
 * **Boxes**, every figure published (L x W x D, metres; the broad face to the Sun):
 *
 *   LICIACube      0.3 x 0.2 x 0.1   a 6U CubeSat (Horizons)
 *   Akatsuki       5.1 x 1.4 x 1.0   5.1 m across the paddles; body 1.5 x 1.0 x 1.4
 *                                    (JAXA ISAS)
 *   Carruthers     1.72 x 1.08 x 0.97  the craft whole (Horizons); its arrays are fixed,
 *                                    so its span is the box's length
 *
 * **No size** for SWFO-L1: NOAA, NASA and BAE give its mass, 377 kg, and its ESPA Grande
 * class, nothing more (rechecked 2026-11-17), so it is drawn as a marker with a nominal
 * span (UNPUBLISHED_SPAN_M) that only frames the camera, and its panel says the size is
 * unpublished.
 *
 * **No shape** for Aditya-L1: ISRO publishes only its 6 m magnetometer boom, and a box
 * needs three dimensions. Its marker stays at any range. The figures quoted elsewhere --
 * a 0.89 x 0.89 x 0.615 m cuboid and one wing of two 1.20 x 0.81 m panels (eoPortal,
 * whence Space.com) -- are eoPortal's own words for "Aditya-1", the 400 kg, 400 W concept
 * the mission grew out of; the craft that flew has 1,481 kg and about 1,820 W on a
 * modified Mars Orbiter Mission bus (Prasad et al. 2025, Solar Physics 300, 128), far
 * beyond two panels of a square metre each. Rechecked 2026-10-19: ISRO's mission page,
 * brochure and booklet, the Horizons summary and the instrument papers give no other.
 * Euclid, Gaia, Solar Orbiter,
 * BepiColombo and Hera, boxes here once, are ESA's own models now: see ESA_SHAPES; IMAP,
 * Artemis I and II, CAPSTONE and ESCAPADE are NASA's, from Eyes, and so are Hayabusa2's
 * and Danuri's: see EYES_SHAPES.
 */
const BOX = { model: null, metresPerUnit: 1, ...SUN_FACING_BOX } as const;
const MORE_SHAPES = {
  wind: {
    model: 'wind.glb',
    pivot: [0.012575, -0.15971, 0.000063682],
    // The drum is 3.06 units across in the file and 2.4 m in the CMAD.
    metresPerUnit: 0.784,
    boxM: null,
    pointsAt: 'ecliptic-south',
    pointingPart: 'spin-axis',
    pointingAxis: [0, 1, 0],
    rollAxis: [1, 0, 0],
  },
  ace: {
    model: 'ace.glb',
    pivot: [2.6687, 31.716, 7.8418],
    metresPerUnit: 0.0061697,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'spin-axis',
    pointingAxis: [0, 1, 0],
    rollAxis: [1, 0, 0],
  },
  dscovr: {
    model: 'dscovr.glb',
    pivot: [0.68235, -5.9166, 4.8345],
    metresPerUnit: 0.02296,
    boxM: null,
    pointsAt: 'earth',
    pointingPart: 'dish',
    pointingAxis: [0, 0, 1],
    rollAxis: [0, 1, 0],
  },
  soho: {
    model: 'soho.glb',
    pivot: [-0.08121, 5.8378, -2.0078],
    metresPerUnit: 0.21955,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
  roman: {
    model: 'roman.glb',
    pivot: [138.91, 3.2855, 0],
    metresPerUnit: 0.031074,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'sunshield',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
  tess: {
    model: 'tess.glb',
    pivot: [0.038496, 4.2025, 0.043025],
    metresPerUnit: 0.10512,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, -1, 0],
    rollAxis: [0, 0, 1],
  },
  stereo: {
    model: 'stereo.glb',
    pivot: [-36.92, 74.623, 68.039],
    metresPerUnit: 0.0020591,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
  osirisApex: {
    model: 'osiris-rex.glb',
    pivot: [-0.58751, -0.69961, -0.023793],
    metresPerUnit: 0.17893,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, -1, 0],
    rollAxis: [0, 0, 1],
  },
  dart: {
    model: 'dart.glb',
    pivot: [-0.06403, 1.5789, -0.38501],
    // 40.34 units across the arrays in the file; 18.3 m, two 8.5 m ROSA wings on a
    // 1.3 m bus (APL).
    metresPerUnit: 0.4537,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
  liciacube: { ...BOX, boxM: [0.3, 0.2, 0.1] },
  cassini: {
    model: 'cassini.glb',
    pivot: [-0.029293, 0.1474, -0.013459],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'earth',
    pointingPart: 'dish',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, -1],
  },
  dawn: {
    model: 'dawn.glb',
    pivot: [0.00029985, -0.36889, -0.0084164],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 0, 1],
    rollAxis: [0, 1, 0],
  },
  kepler: {
    model: 'kepler.glb',
    pivot: [-0.25154, -1.6507, -0.14107],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [1, 0, 0],
    rollAxis: [0, 1, 0],
  },
  spitzer: {
    model: 'spitzer.glb',
    pivot: [0.0024968, -0.077404, -0.1486],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 0, -1],
    rollAxis: [0, 1, 0],
  },
  akatsuki: { ...BOX, boxM: [5.1, 1.4, 1.0] },
  carruthers: { ...BOX, boxM: [1.72, 1.08, 0.97] },
} as const satisfies Record<string, CraftShape>;

/**
 * The second batch of spacecraft, step A5: the missions at the Lagrange points, in deep
 * space and around the Moon, and five that ended inside the window.
 *
 * Sources, for each launch instant, operator and span: the mission's own NASA, ESA,
 * JAXA, ISRO or APL page, its press kit or fact sheet, or its Horizons object summary.
 * The research is recorded in the plan, step A5, with every URL.
 *
 * **Frames.** What a craft moves with is what it hangs off, as JWST does from Earth:
 * the L1 and L2 observatories, TESS and the Artemis flights from Earth; CAPSTONE, in its
 * orbit about the Moon, from the Moon; Cassini from Saturn and Akatsuki from Venus. The
 * rest orbit the Sun.
 *
 * **Sampling** follows SPACECRAFT_ANGULAR_TOLERANCE: a kilometre near a body, an angle
 * away from one. Without that the L1 group alone cost thousands of requests a run,
 * chasing the few-kilometre seams JPL's trajectory files leave about weekly.
 *
 * Left out for now: the Tesla Roadster, whose Horizons object is the Falcon upper stage with
 * the car on it, whose size is not published.
 *
 * Added 2026-11-16: LISA Pathfinder, STEREO-B, MMX, Herschel and Planck. Added 2026-11-17:
 * SWFO-L1 and the Carruthers Geocorona Observatory, launched with IMAP. Not in Horizons at
 * all, so not here: Queqiao and Queqiao-2, Chang'e 2 and 5, Tianwen-2, Spektr-RG and IKAROS
 * (rechecked 2026-11-17: Horizons' only Chang'e objects are three spent boosters).
 * WMAP is, but its trajectory ends on 2009-04-07, before the window; WISE is, to its re-entry
 * on 2024-11-02, but in low Earth orbit from TLEs, eight years of 95-minute orbits a close
 * orbiter's few months could not hold.
 */
const MORE_SPACECRAFT: readonly BodyDefinition[] = [
  // Near Earth: the Sun-Earth L1 point.
  spacecraft({
    id: 'wind',
    shape: MORE_SHAPES.wind,
    name: 'Wind',
    horizonsId: '-8',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: 2.4,
    launchUtc: '1994-11-01T09:31:00Z',
    operator: 'NASA',
    color: '#b8c4d0',
  }),
  spacecraft({
    id: 'ace',
    shape: MORE_SHAPES.ace,
    name: 'ACE',
    horizonsId: '-92',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: 8.3,
    launchUtc: '1997-08-25T14:39:00Z',
    operator: 'NASA',
    color: '#c8b890',
  }),
  spacecraft({
    id: 'dscovr',
    shape: MORE_SHAPES.dscovr,
    name: 'DSCOVR',
    horizonsId: '-78',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    // Across the arrays, from the model at its published bus width.
    spanM: 6.1,
    launchUtc: '2015-02-11T23:03:02Z',
    operator: 'NOAA / NASA',
    color: '#90b8d8',
  }),
  spacecraft({
    id: 'soho',
    shape: MORE_SHAPES.soho,
    name: 'SOHO',
    horizonsId: '-21',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: 9.5,
    launchUtc: '1995-12-02T08:08:01Z',
    operator: 'ESA / NASA',
    color: '#e0c070',
  }),
  spacecraft({
    id: 'imap',
    shape: EYES_SHAPES.imap,
    name: 'IMAP',
    horizonsId: '-43',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: 2.4,
    launchUtc: '2025-09-24T11:30:00Z',
    operator: 'NASA',
    color: '#a8d0b0',
  }),
  spacecraft({
    id: 'aditya-l1',
    shape: null,
    name: 'Aditya-L1',
    horizonsId: '-156',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: 6,
    launchUtc: '2023-09-02T06:20:00Z',
    operator: 'ISRO',
    color: '#e8a878',
  }),
  // NOAA's space-weather monitor, renamed SOLAR-1 on reaching L1. Launch and path from the
  // Horizons summary: 73 files from launch, tracked to 2026-10-27, predicted to 2028-04-21.
  spacecraft({
    id: 'swfo-l1',
    shape: null,
    name: 'SOLAR-1 (SWFO-L1)',
    horizonsId: '-231',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: null,
    launchUtc: '2025-09-24T11:30:00Z',
    operator: 'NOAA',
    color: '#d0b8a0',
  }),
  // Launch, size and path from the Horizons summary: UC Berkeley SSL's trajectory, tracked to
  // 2026-10-27, predicted to 2028-03-19.
  spacecraft({
    id: 'carruthers',
    shape: MORE_SHAPES.carruthers,
    name: 'Carruthers Geocorona Observatory',
    horizonsId: '-171',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: 1.72,
    launchUtc: '2025-09-24T11:30:00Z',
    operator: 'NASA',
    color: '#b0c0e0',
  }),
  // Near Earth: the Sun-Earth L2 point, and beyond.
  spacecraft({
    id: 'euclid',
    shape: ESA_SHAPES.euclid,
    name: 'Euclid',
    horizonsId: '-680',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: 4.7,
    launchUtc: '2023-07-01T15:12:00Z',
    operator: 'ESA',
    color: '#9ab0e8',
  }),
  spacecraft({
    id: 'gaia',
    shape: ESA_SHAPES.gaia,
    name: 'Gaia',
    horizonsId: '-139479',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: 10,
    launchUtc: '2013-12-19T09:12:00Z',
    operator: 'ESA',
    color: '#c0a8e0',
  }),
  spacecraft({
    id: 'roman',
    shape: MORE_SHAPES.roman,
    name: 'Roman Space Telescope',
    horizonsId: '-211',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: 12.8,
    launchUtc: '2026-08-30T11:26:00Z',
    operator: 'NASA',
    color: '#d8d0a0',
  }),
  // LISA Pathfinder at L1, from ESA's trajectory of 2016-04-14, a nominal prediction after
  // it that ends on 2017-06-30 (the Horizons summary): the craft is absent after that,
  // although it flew to its passivation on 2017-07-18. Launch from the same summary. The
  // science spacecraft, its propulsion module dropped, is 2.1 m across (ESA, CNES); no
  // model, and its attitude is not published, so no shape.
  spacecraft({
    id: 'lisa-pathfinder',
    shape: null,
    name: 'LISA Pathfinder',
    horizonsId: '-141043',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: 2.1,
    launchUtc: '2015-12-03T04:04:00Z',
    operator: 'ESA',
    color: '#c0b0d8',
  }),
  // Herschel and Planck, launched together on 2009-05-14 (Horizons summaries), sent from L2
  // into orbits about the Sun at their ends in 2013 and silent since: ESA's predictions made
  // then, extending to 2050 -- Herschel's from its drain burn, with no tracking after it.
  // Herschel 7.5 m high, 4 x 4 m across; Planck 3.8 m high, 4.5 m wide (the summaries). No
  // shape: both tumble or spin unattended.
  spacecraft({
    id: 'herschel',
    shape: null,
    name: 'Herschel Space Observatory',
    horizonsId: '-486',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 7.5,
    launchUtc: '2009-05-14T13:12:02Z',
    operator: 'ESA',
    color: '#c8b8a0',
  }),
  spacecraft({
    id: 'planck',
    shape: null,
    name: 'Planck',
    horizonsId: '-489',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 4.5,
    launchUtc: '2009-05-14T13:12:02Z',
    operator: 'ESA',
    color: '#a8b8c8',
  }),
  spacecraft({
    id: 'tess',
    shape: MORE_SHAPES.tess,
    name: 'TESS',
    horizonsId: '-95',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: 3.9,
    launchUtc: '2018-04-18T22:51:00Z',
    operator: 'NASA',
    color: '#88c8c8',
  }),
  // Near Earth: the Moon.
  spacecraft({
    id: 'artemis-1',
    shape: EYES_SHAPES.orion,
    name: 'Artemis I',
    horizonsId: '-1023',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: 18.9,
    launchUtc: '2022-11-16T06:47:44Z',
    operator: 'NASA',
    color: '#d0d0d0',
  }),
  spacecraft({
    id: 'artemis-2',
    shape: EYES_SHAPES.orion,
    name: 'Artemis II',
    horizonsId: '-1024',
    parent: 'earth',
    parentHorizonsId: '399',
    stepDays: 1,
    spanM: 18.9,
    launchUtc: '2026-04-01T22:35:00Z',
    operator: 'NASA',
    color: '#e8e8e8',
  }),
  spacecraft({
    id: 'capstone',
    shape: EYES_SHAPES.capstone,
    name: 'CAPSTONE',
    horizonsId: '-1176',
    parent: 'moon',
    parentHorizonsId: '301',
    stepDays: 1,
    // Across the arrays in NASA's model; the span itself is not published (the bus is 0.37 m).
    spanM: 1.43,
    launchUtc: '2022-06-28T09:55:00Z',
    operator: 'NASA / Advanced Space',
    color: '#b0b8a0',
  }),
  // Interplanetary.
  spacecraft({
    id: 'solar-orbiter',
    shape: ESA_SHAPES.solarOrbiter,
    name: 'Solar Orbiter',
    horizonsId: '-144',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 18,
    launchUtc: '2020-02-10T04:03:00Z',
    operator: 'ESA / NASA',
    color: '#f0b080',
  }),
  spacecraft({
    id: 'stereo-a',
    shape: MORE_SHAPES.stereo,
    name: 'STEREO-A',
    horizonsId: '-234',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 6.47,
    launchUtc: '2006-10-26T00:52:00Z',
    operator: 'NASA',
    color: '#c8a0a0',
  }),
  // STEREO-B, silent since 2016-09-23 and spinning out of control: its path after 2016-09-12
  // is JPL's long-term prediction, updated in 2023 for a search (Horizons summary). It ends on
  // 2024-10-26, and where the 2023 prediction takes over, 2020-10-27, the two disagree by
  // about 1.6 million km (fetched 2026-11-16): a seam, published as one. 6.47 m
  // deployed, as STEREO-A. No shape: its attitude is unknown, so drawing it Sun-facing as
  // STEREO-A is drawn would be invented.
  spacecraft({
    id: 'stereo-b',
    shape: null,
    name: 'STEREO-B',
    horizonsId: '-235',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 6.47,
    launchUtc: '2006-10-26T00:52:00Z',
    operator: 'NASA',
    color: '#a0a0c8',
  }),
  spacecraft({
    id: 'bepicolombo',
    shape: ESA_SHAPES.bepicolombo,
    name: 'BepiColombo',
    horizonsId: '-121',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 30,
    launchUtc: '2018-10-20T01:45:28Z',
    operator: 'ESA / JAXA',
    color: '#a0b8c8',
  }),
  spacecraft({
    id: 'osiris-apex',
    shape: MORE_SHAPES.osirisApex,
    name: 'OSIRIS-APEX',
    horizonsId: '-64',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 6.2,
    launchUtc: '2016-09-08T23:05:00Z',
    operator: 'NASA',
    color: '#d0b890',
  }),
  spacecraft({
    id: 'hayabusa2',
    shape: EYES_SHAPES.hayabusa2,
    name: 'Hayabusa2',
    horizonsId: '-37',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 6,
    launchUtc: '2014-12-03T04:22:04Z',
    operator: 'JAXA',
    color: '#b8a8c8',
  }),
  spacecraft({
    id: 'hera',
    shape: ESA_SHAPES.hera,
    name: 'Hera',
    horizonsId: '-91',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 11.5,
    launchUtc: '2024-10-07T14:52:00Z',
    operator: 'ESA',
    color: '#a8c8e0',
  }),
  spacecraft({
    id: 'dart',
    shape: MORE_SHAPES.dart,
    name: 'DART',
    horizonsId: '-135',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 18.3,
    launchUtc: '2021-11-24T06:21:02Z',
    // Impact into Dimorphos, from its Horizons summary.
    endUtc: '2022-09-26T23:14:24.183Z',
    operator: 'NASA',
    color: '#c0c0b0',
  }),
  spacecraft({
    id: 'liciacube',
    shape: MORE_SHAPES.liciacube,
    name: 'LICIACube',
    horizonsId: '-210',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 0.3,
    launchUtc: '2021-11-24T06:21:02Z',
    operator: 'ASI',
    color: '#a8b8a8',
  }),
  spacecraft({
    id: 'escapade-blue',
    shape: EYES_SHAPES.escapade,
    name: 'ESCAPADE Blue',
    horizonsId: '-9',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 4.88,
    launchUtc: '2025-11-13T20:55:01Z',
    operator: 'NASA',
    color: '#80a8e0',
  }),
  // MMX, JAXA's Martian Moons eXploration, launched 2026-10-19 19:41:03 UTC for Phobos in
  // 2027: JAXA's trajectory, tracked to 2026-11-09 and predicted after, its files ending on
  // 2026-12-21 for now. 9 m long, 5 m high (Horizons summary); no model, no shape.
  spacecraft({
    id: 'mmx',
    shape: null,
    name: 'MMX',
    horizonsId: '-239',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 9,
    launchUtc: '2026-10-19T19:41:03Z',
    operator: 'JAXA',
    color: '#d0a8a0',
  }),
  spacecraft({
    id: 'escapade-gold',
    shape: EYES_SHAPES.escapade,
    name: 'ESCAPADE Gold',
    horizonsId: '-10',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 4.88,
    launchUtc: '2025-11-13T20:55:01Z',
    operator: 'NASA',
    color: '#e0c060',
  }),
  // In orbit about Ceres since 2015, and still: the mission ended on 2018-10-31 with the
  // hydrazine, and the orbit was chosen to last decades, so JPL's dawn_final file carries
  // it on as prediction. Hung off Ceres and given the close orbiters' window rather than
  // the full twenty years, because since step B1a Ceres is a reference body and a craft
  // beside it is held to a kilometre: Dawn's low orbits, a few hours a turn, then cost
  // over five thousand one-minute requests and ran the full fetch of 2026-10-19 into the
  // ground. The price is its active years, 2016-2018, which fall outside the window.
  spacecraft({
    id: 'dawn',
    shape: MORE_SHAPES.dawn,
    name: 'Dawn',
    horizonsId: '-203',
    parent: 'ceres',
    // Ceres by its SPK id: Horizons takes no '1;' for a centre.
    parentHorizonsId: '2000001',
    stepDays: 1,
    windowMonths: CLOSE_ORBIT_WINDOW_MONTHS,
    spanM: 20,
    launchUtc: '2007-09-27T11:34:00Z',
    operator: 'NASA',
    color: '#b0a0d0',
  }),
  spacecraft({
    id: 'kepler',
    shape: MORE_SHAPES.kepler,
    name: 'Kepler',
    horizonsId: '-227',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 4.7,
    launchUtc: '2009-03-07T03:49:57Z',
    operator: 'NASA',
    color: '#a0c0a8',
  }),
  spacecraft({
    id: 'spitzer',
    shape: MORE_SHAPES.spitzer,
    name: 'Spitzer',
    horizonsId: '-79',
    parent: null,
    parentHorizonsId: null,
    stepDays: 1,
    spanM: 4.5,
    launchUtc: '2003-08-25T05:35:39Z',
    operator: 'NASA',
    color: '#d0a8a8',
  }),
  // At other planets.
  spacecraft({
    id: 'cassini',
    shape: MORE_SHAPES.cassini,
    name: 'Cassini',
    horizonsId: '-82',
    parent: 'saturn',
    parentHorizonsId: '699',
    stepDays: 1,
    spanM: 13,
    launchUtc: '1997-10-15T08:43:00Z',
    operator: 'NASA / ESA / ASI',
    color: '#d8c898',
  }),
  spacecraft({
    id: 'akatsuki',
    shape: MORE_SHAPES.akatsuki,
    name: 'Akatsuki',
    horizonsId: '-5',
    parent: 'venus',
    parentHorizonsId: '299',
    stepDays: 1,
    spanM: 5.1,
    launchUtc: '2010-05-20T21:58:22Z',
    operator: 'JAXA',
    color: '#e0b8a0',
  }),
];

/**
 * The shapes of the close orbiters, step A5c. Same rules as SHAPES.
 *
 * **Models**, NASA 3D Resources, every one in metres in the file except MAVEN's:
 *
 *   model          measured              published
 *   MRO (C)        13.18 m across        13.6 m array span (MRO press kit)
 *   Odyssey        5.67 m across         5.7 m array, tip to tip (press kit)
 *   LRO (B)        5.45 x 3.66 x 5.51    array 4.27 x 3.20 m, HGA boom 2.59 m
 *   Juno (A)       18.54 m across        "over 20 m" (NASA mission page)
 *   THEMIS         7.21 m, axial booms   6.9 m axial booms (Angelopoulos et al.)
 *   MAVEN (B)      13.13 units           11.4 m wingspan (NASA) -> 0.868 m/unit
 *
 * MAVEN (B) is the textured variant; it lacks the wire booms, which (A) has, untextured,
 * at 1.75 million triangles. THEMIS's model is all five probes', and serves ARTEMIS P1
 * and P2, two of them.
 *
 * **Axes**, read off the geometry: MRO's dish opens to -y, MAVEN's to +y, Juno's to +y
 * along its spin axis with the three arrays at 120 degrees in xz; THEMIS spins about y,
 * its wire booms in xz. Odyssey's arrays lie in xy and LRO's in xz; which side carries
 * the cells is not determinable from the models, and is a choice.
 *
 * **Rules**: MRO and MAVEN keep their dishes on Earth, Juno its spin axis; Odyssey and
 * LRO their arrays on the Sun. The real rule for the Mars and lunar orbiters is nadir --
 * instruments on the surface below -- with arrays and dish gimballed; this draws the
 * dish or the arrays, not the body's nadir, and says so. ARTEMIS's spin axis is held
 * near the ecliptic pole.
 *
 * **ESA's models** of Mars Express and the Trace Gas Orbiter, by ESA's second written
 * permission (2026-10-13, all of ESA's models; see web/public/models/CREDITS.md), from
 * Sci-Fleet (mars_express.fbx, trace_gas_orbiter.fbx), converted, not simplified:
 *
 *   model          unit   measured                       published
 *   Mars Express   cm     12.26 m across the arrays      12 m (ESA)
 *                         42.7 m across MARSIS           two 20 m dipole booms (ESA)
 *   ExoMars TGO    m      17.69 m across the arrays      17.5 m (Horizons summary)
 *
 * Mars Express's span is MARSIS's now that the antenna is drawn. Both models' arrays
 * lie with their cells on +-y -- Mars Express's along x, TGO's along z -- and which side
 * carries the cells is not determinable from the files: +y is a choice.
 *
 * **Boxes**, every figure published (L x W x D, metres):
 *
 *   Hope           7.9 x 3.0 x 2.9   7.9 m across; bus 2.37 x 2.90 (Horizons)
 *   Chandrayaan-2  5.8 x 3.2 x 2.1   (ISRO GSLV Mk III-M1 brochure)
 */
const CLOSE_SHAPES = {
  mro: {
    model: 'mro.glb',
    pivot: [-0.046258, 1.0482, 0.85516],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'earth',
    pointingPart: 'dish',
    pointingAxis: [0, -1, 0],
    rollAxis: [0, 0, 1],
  },
  maven: {
    model: 'maven.glb',
    pivot: [0.10724, 0.47224, 0.082479],
    metresPerUnit: 0.868,
    boxM: null,
    pointsAt: 'earth',
    pointingPart: 'dish',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
  odyssey: {
    model: 'odyssey.glb',
    pivot: [0.11309, -0.019433, -0.43392],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 0, -1],
    rollAxis: [0, 1, 0],
  },
  juno: {
    model: 'juno.glb',
    pivot: [0.071865, 0.12539, 0.0051623],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'earth',
    pointingPart: 'spin-axis',
    pointingAxis: [0, 1, 0],
    rollAxis: [1, 0, 0],
  },
  lro: {
    model: 'lro.glb',
    pivot: [0.35377, -0.9448, -0.13986],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
  themis: {
    model: 'themis.glb',
    pivot: [0.00014094, -0.0056682, -0.014302],
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'ecliptic-south',
    pointingPart: 'spin-axis',
    pointingAxis: [0, 1, 0],
    rollAxis: [1, 0, 0],
  },
  marsExpress: {
    model: 'mars-express.glb',
    pivot: [72.798, -605.63, -73.953],
    modelOwner: 'ESA',
    metresPerUnit: 0.01,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 1, 0],
    rollAxis: [1, 0, 0],
  },
  tgo: {
    model: 'exomars-tgo.glb',
    pivot: [0.065815, 0.21771, 0.057327],
    modelOwner: 'ESA',
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'sun',
    pointingPart: 'solar-arrays',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
  hope: { ...BOX, boxM: [7.9, 3.0, 2.9] },
  chandrayaan2: { ...BOX, boxM: [5.8, 3.2, 2.1] },
} as const satisfies Record<string, CraftShape>;

/**
 * The close orbiters, step A5c: the craft circling Mars, the Moon and Jupiter.
 *
 * Each hangs off the body it orbits, so its path is followed in that body's frame and
 * its trail is one turn of its own orbit -- two hours for MRO. Near a body the tolerance
 * is the kilometre floor, which is what makes them costly: every one but Juno covers only
 * CLOSE_ORBIT_WINDOW_MONTHS either side of the build. Juno's orbit is cheap enough to
 * follow for the whole window: 52.8 days until 2021, 32.7 since 2024, measured from
 * perijove to perijove in the run of 2026-10-08.
 *
 * Sources for each launch instant, operator and span: the Horizons object summaries, the
 * MRO, Odyssey and Danuri press kits, NASA's mission pages, ESA's Mars Express fact
 * sheet, ISRO's Chandrayaan-2 brochure; recorded in the plan, step A5c.
 *
 * Left out: Tianwen-1, whose Horizons path stops at its arrival in 2021. MAVEN's ends on
 * 2026-03-01, two months before NASA declared the mission over, and is left out of a run
 * whose window does not reach it -- see fetchSpacecraft.
 */
const CLOSE_ORBITERS: readonly BodyDefinition[] = [
  spacecraft({
    id: 'mro',
    shape: CLOSE_SHAPES.mro,
    name: 'Mars Reconnaissance Orbiter',
    horizonsId: '-74',
    parent: 'mars',
    parentHorizonsId: '499',
    stepDays: 1,
    windowMonths: CLOSE_ORBIT_WINDOW_MONTHS,
    spanM: 13.6,
    launchUtc: '2005-08-12T11:43:00Z',
    operator: 'NASA',
    color: '#d8b090',
  }),
  spacecraft({
    id: 'maven',
    shape: CLOSE_SHAPES.maven,
    name: 'MAVEN',
    horizonsId: '-202',
    parent: 'mars',
    parentHorizonsId: '499',
    stepDays: 1,
    windowMonths: CLOSE_ORBIT_WINDOW_MONTHS,
    spanM: 11.4,
    launchUtc: '2013-11-18T18:28:00Z',
    operator: 'NASA',
    color: '#c8a8c8',
  }),
  spacecraft({
    id: 'mars-odyssey',
    shape: CLOSE_SHAPES.odyssey,
    name: 'Mars Odyssey',
    horizonsId: '-53',
    parent: 'mars',
    parentHorizonsId: '499',
    stepDays: 1,
    windowMonths: CLOSE_ORBIT_WINDOW_MONTHS,
    spanM: 6,
    launchUtc: '2001-04-07T15:02:00Z',
    operator: 'NASA',
    color: '#d0c090',
  }),
  spacecraft({
    id: 'mars-express',
    shape: CLOSE_SHAPES.marsExpress,
    name: 'Mars Express',
    horizonsId: '-41',
    parent: 'mars',
    parentHorizonsId: '499',
    stepDays: 1,
    windowMonths: CLOSE_ORBIT_WINDOW_MONTHS,
    // MARSIS, 40 m tip to tip, deployed 2005: the craft's largest dimension.
    spanM: 40,
    launchUtc: '2003-06-02T17:45:26Z',
    operator: 'ESA',
    color: '#e0a080',
  }),
  spacecraft({
    id: 'exomars-tgo',
    shape: CLOSE_SHAPES.tgo,
    name: 'ExoMars TGO',
    horizonsId: '-143',
    parent: 'mars',
    parentHorizonsId: '499',
    stepDays: 1,
    windowMonths: CLOSE_ORBIT_WINDOW_MONTHS,
    spanM: 17.5,
    launchUtc: '2016-03-14T09:31:00Z',
    operator: 'ESA / Roscosmos',
    color: '#b8c0d8',
  }),
  spacecraft({
    id: 'hope',
    shape: CLOSE_SHAPES.hope,
    name: 'Hope',
    horizonsId: '-62',
    parent: 'mars',
    parentHorizonsId: '499',
    stepDays: 1,
    windowMonths: CLOSE_ORBIT_WINDOW_MONTHS,
    spanM: 7.9,
    launchUtc: '2020-07-19T21:58:14Z',
    operator: 'UAE Space Agency / MBRSC',
    color: '#e8c8a0',
  }),
  spacecraft({
    id: 'juno',
    shape: CLOSE_SHAPES.juno,
    name: 'Juno',
    horizonsId: '-61',
    parent: 'jupiter',
    parentHorizonsId: '599',
    stepDays: 1,
    spanM: 20,
    launchUtc: '2011-08-05T16:25:00Z',
    operator: 'NASA',
    color: '#d0b8a0',
  }),
  spacecraft({
    id: 'lro',
    shape: CLOSE_SHAPES.lro,
    name: 'LRO',
    horizonsId: '-85',
    parent: 'moon',
    parentHorizonsId: '301',
    stepDays: 1,
    windowMonths: CLOSE_ORBIT_WINDOW_MONTHS,
    spanM: 4.27,
    launchUtc: '2009-06-18T21:32:00Z',
    operator: 'NASA',
    color: '#c0c0c8',
  }),
  spacecraft({
    id: 'danuri',
    shape: EYES_SHAPES.danuri,
    name: 'Danuri',
    horizonsId: '-155',
    parent: 'moon',
    parentHorizonsId: '301',
    stepDays: 1,
    windowMonths: CLOSE_ORBIT_WINDOW_MONTHS,
    spanM: 6.3,
    launchUtc: '2022-08-04T23:08:00Z',
    operator: 'KARI',
    color: '#a8c0e0',
  }),
  spacecraft({
    id: 'artemis-p1',
    shape: CLOSE_SHAPES.themis,
    name: 'ARTEMIS P1',
    horizonsId: '-192',
    parent: 'moon',
    parentHorizonsId: '301',
    stepDays: 1,
    windowMonths: CLOSE_ORBIT_WINDOW_MONTHS,
    spanM: 6.9,
    launchUtc: '2007-02-17T23:01:00Z',
    operator: 'NASA',
    color: '#b0d0b8',
  }),
  spacecraft({
    id: 'artemis-p2',
    shape: CLOSE_SHAPES.themis,
    name: 'ARTEMIS P2',
    horizonsId: '-193',
    parent: 'moon',
    parentHorizonsId: '301',
    stepDays: 1,
    windowMonths: CLOSE_ORBIT_WINDOW_MONTHS,
    spanM: 6.9,
    launchUtc: '2007-02-17T23:01:00Z',
    operator: 'NASA',
    color: '#a0c8a8',
  }),
  spacecraft({
    id: 'chandrayaan-2',
    shape: CLOSE_SHAPES.chandrayaan2,
    name: 'Chandrayaan-2',
    horizonsId: '-152',
    parent: 'moon',
    parentHorizonsId: '301',
    stepDays: 1,
    windowMonths: CLOSE_ORBIT_WINDOW_MONTHS,
    spanM: 5.8,
    launchUtc: '2019-07-22T09:13:00Z',
    operator: 'ISRO',
    color: '#e0c0a8',
  }),
];

/**
 * The craft on the surface of Mars, step A5d: two rovers, a helicopter and a lander. See surface.ts
 * for where they stand and from when.
 *
 * **Models**, NASA/JPL-Caltech (credit as JPL asks), every one in metres, +y up and
 * +z forward:
 *
 *   model          measured, length x width x height       published
 *   Curiosity      3.00 x 2.78 x 2.22 without the arm       3 x 2.7 x 2.2 m, "not including
 *                                                           the arm" (NASA mission page)
 *   Perseverance   3.11 x 2.71 x 2.23, mast raised          3 x 2.7 x 2.2 m (NASA)
 *   InSight        6.14 m across the arrays                 6 m "wingspan" (NASA)
 *   Ingenuity      1.22 m across the rotors, 0.56 m tall    1.2 m rotor span, 0.49 m tall
 *                                                           (NASA's Ingenuity fact sheet)
 *
 * Ingenuity's is NASA 3D Resources' "Ingenuity Mars Helicopter", its rotors stowed as in the
 * file, its feet at its origin.
 *
 * Curiosity's is science.nasa.gov's Curiosity_static; no GLB of it is in NASA 3D
 * Resources. Perseverance's ships with its mast stowed and an animation that raises it,
 * then works the arm: it is baked at 3 s, mast up and arm stowed, as it drives. InSight's
 * origin is at its deck, so the file is lifted 0.664 m, onto its feet and the
 * instruments it set down. Axes: the mast stands at -x, which with +y up and +z forward
 * is the rover's right, where the real masts are.
 *
 * **Rules**: deck to the zenith -- perpendicular to the ellipsoid -- and the front along
 * the heading NASA reports for each stop. That is measured, not modelled: the traverse
 * files give it. InSight's heading is not published, and it is drawn facing north.
 */
const SURFACE_SHAPES = {
  curiosity: {
    model: 'curiosity.glb',
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'zenith',
    pointingPart: 'deck',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
  perseverance: {
    model: 'perseverance.glb',
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'zenith',
    pointingPart: 'deck',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
  ingenuity: {
    model: 'ingenuity.glb',
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'zenith',
    pointingPart: 'deck',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
  insight: {
    model: 'insight.glb',
    metresPerUnit: 1,
    boxM: null,
    pointsAt: 'zenith',
    pointingPart: 'deck',
    pointingAxis: [0, 1, 0],
    rollAxis: [0, 0, 1],
  },
} as const satisfies Record<string, CraftShape>;

/** A craft standing on another body: a spacecraft with a site and no state vectors. */
function surfaceCraft(spec: SpacecraftSpec & { readonly site: SurfaceSite }): BodyDefinition {
  const body = spacecraft(spec);
  return { ...body, vectorWindow: 'surface', mission: { ...body.mission!, site: spec.site } };
}

/**
 * NASA's mission maps (MMGIS): one GeoJSON point per drive, east longitude and latitude
 * on the 3,396.19 km Mars sphere -- planetocentric -- the sol, and the rover's yaw,
 * degrees clockwise from north (the PDS SITE frame: x north, y east).
 */
const MMGIS = 'https://mars.nasa.gov/mmgis-maps';

/**
 * Landing instants are spacecraft event time, touchdown at Mars:
 *
 *   Curiosity     05:17:57.3 UTC, JPL's landing timeline.
 *   Perseverance  20:55 UTC received, less the 11 min 22 s light time in the landing
 *                 press kit; NASA states no seconds for it.
 *   InSight       19:44:52 UTC, the Horizons object summary; 19:52:59 received less
 *                 8 min 7 s, as JPL gives both.
 *
 * Ingenuity counts Perseverance's sols, from Perseverance's touchdown: it was set down on
 * sol 43 (3 April 2021), where its first flight took off, and it flew 72 times, the last on
 * sol 1036 (18 January 2024), which broke its rotors. Where each flight landed is the end of
 * that flight's line in the mission map's flight-path file. It cannot fly again, so it is
 * known to the window's end, as a lander is. It has no Horizons object of its own -- JPL's
 * -168 is Perseverance with it aboard -- so no Horizons id.
 *
 * InSight's site is the HiRISE fix, 4.502384 N 135.623447 E (Golombek et al. 2020,
 * Nature Communications 11:1014). Its mission ended with last contact on 2022-12-15;
 * the lander is still there, and it is drawn there.
 */
const SURFACE_CRAFT: readonly BodyDefinition[] = [
  surfaceCraft({
    id: 'curiosity',
    shape: SURFACE_SHAPES.curiosity,
    name: 'Curiosity',
    horizonsId: '-76',
    parent: 'mars',
    parentHorizonsId: '499',
    stepDays: 1,
    spanM: 3,
    launchUtc: '2011-11-26T15:02:00Z',
    operator: 'NASA',
    color: '#e0b090',
    site: {
      kind: 'traverse',
      host: 'mars',
      landingUtc: '2012-08-06T05:17:57Z',
      traverseUrl: `${MMGIS}/MSL/Layers/json/MSL_waypoints.json`,
    },
  }),
  surfaceCraft({
    id: 'perseverance',
    shape: SURFACE_SHAPES.perseverance,
    name: 'Perseverance',
    horizonsId: '-168',
    parent: 'mars',
    parentHorizonsId: '499',
    stepDays: 1,
    spanM: 3,
    launchUtc: '2020-07-30T11:50:00Z',
    operator: 'NASA',
    color: '#e8c8a8',
    site: {
      kind: 'traverse',
      host: 'mars',
      landingUtc: '2021-02-18T20:43:38Z',
      traverseUrl: `${MMGIS}/M20/Layers/json/M20_waypoints.json`,
    },
  }),
  surfaceCraft({
    id: 'ingenuity',
    shape: SURFACE_SHAPES.ingenuity,
    name: 'Ingenuity',
    horizonsId: '',
    parent: 'mars',
    parentHorizonsId: '499',
    stepDays: 1,
    spanM: 1.2,
    launchUtc: '2020-07-30T11:50:00Z',
    operator: 'NASA',
    color: '#d8d0c0',
    site: {
      kind: 'flights',
      host: 'mars',
      landingUtc: '2021-02-18T20:43:38Z',
      deployedSol: 43,
      flightsUrl: `${MMGIS}/M20/Layers/json/m20_heli_flight_path.json`,
    },
  }),
  surfaceCraft({
    id: 'insight',
    shape: SURFACE_SHAPES.insight,
    name: 'InSight',
    horizonsId: '-189',
    parent: 'mars',
    parentHorizonsId: '499',
    stepDays: 1,
    spanM: 6,
    launchUtc: '2018-05-05T11:05:00Z',
    operator: 'NASA',
    color: '#c8b8a0',
    site: {
      kind: 'fixed',
      host: 'mars',
      landingUtc: '2018-11-26T19:44:52Z',
      latitudeDeg: 4.502384,
      longitudeDeg: 135.623447,
      headingDeg: null,
    },
  }),
];

/** Each planet's Horizons body id: the centre its small moons are fetched about. */
const PLANET_HORIZONS_IDS: Record<string, string> = {
  mars: '499',
  jupiter: '599',
  saturn: '699',
  uranus: '799',
  neptune: '899',
  pluto: '999',
};

/**
 * Names as the IAU spells them, where JPL's elements table does not: its name column
 * stops at twelve characters, and it carries one misspelling.
 */
const NAME_CORRECTIONS: Record<string, string> = {
  Philophrosyn: 'Philophrosyne',
  Magaclite: 'Megaclite',
};

/** A provisional designation as it is written: S2004_S31 -> "S/2004 S 31". */
export function smallMoonName(jplName: string): string {
  const provisional = /^S(\d{4})_([A-Z])_?(\d+)$/.exec(jplName);
  if (provisional !== null) {
    return `S/${provisional[1]} ${provisional[2]} ${provisional[3]}`;
  }
  return NAME_CORRECTIONS[jplName] ?? jplName;
}

/** The id a small moon goes by here: its name, lower-cased, words joined by hyphens. */
export function smallMoonId(jplName: string): string {
  return smallMoonName(jplName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * The coarse step a small moon's sampling starts from: a fortieth of its period, in
 * whole minutes, at most four days. The refinement goes finer wherever the curve needs
 * it -- see refine.ts -- so this only has to be fine enough to see the orbit at all.
 */
function smallMoonStepDays(periodDays: number): number {
  const minutes = Math.max(1, Math.min(4 * 1440, Math.floor((periodDays * 1440) / 40)));
  return minutes / 1440;
}

/**
 * The small moons, step A6: every natural satellite JPL publishes beyond the major ones
 * -- 438 of them, 2026-10-13, Saturn's 284 among them after 2025's 128 discoveries. Read
 * from moons/smallMoons.ts, which buildMoonList.ts writes from JPL's satellite tables.
 *
 * What is known of most of them is an orbit and nothing else. **Radius**: 25 have one in
 * JPL's physical-parameter table, 27 more an estimate in their Horizons summary, and the
 * other 386 none at all; those are drawn as a marker and never as a sphere, with a
 * nominal kilometre for the camera (radiusPublished: false). **GM**: where measured, and
 * otherwise nothing -- they move nothing here. No rotation and no maps exist, so they are
 * flat grey, the dark grey of the irregular moons' measured albedos (0.04 to 0.06).
 *
 * **Sampling**: adaptive, as the spacecraft are, to a hundredth of the radius but never
 * finer than a kilometre (SMALL_MOON_TOLERANCE_FLOOR_KM), and far from the planet to the
 * spacecraft's ten microradians seen from it; three months either side of
 * the build for the inner moons, a year for the rest. Their tables are JPL's satellite
 * ephemerides, which for the irregular moons are themselves uncertain by hundreds of
 * kilometres. Outside the window they are propagated from their elements and flagged
 * approximate, like every moon outside its table.
 */
const SMALL_MOONS: readonly BodyDefinition[] = SMALL_MOON_RECORDS.map((record) => {
  const parentHorizonsId = PLANET_HORIZONS_IDS[record.parent];
  if (parentHorizonsId === undefined) {
    throw new Error(`No Horizons id for ${record.parent}, parent of ${record.name}.`);
  }
  const center = `500@${parentHorizonsId}`;
  const published = record.radiusKm !== null;
  const radiusKm = record.radiusKm ?? 1;
  const gm = record.gmKm3S2 ?? 0;
  const inner = record.periodDays < INNER_MOON_PERIOD_DAYS;
  return {
    id: smallMoonId(record.name),
    name: smallMoonName(record.name),
    horizonsId: record.horizonsId,
    stepDays: smallMoonStepDays(record.periodDays),
    vectorWindow: 'short',
    center,
    elementsCenter: center,
    parent: record.parent,
    kind: 'moon',
    radiusEquatorialKm: radiusKm,
    radiusPolarKm: radiusKm,
    triaxialRadiiKm: null,
    gmKm3S2: gm,
    gmBodyOnlyKm3S2: gm,
    rotationPeriodHours: null,
    axialTiltDeg: null,
    rotation: null,
    color: '#8a8580',
    drawOrbit: true,
    textures: null,
    rings: null,
    mission: null,
    sampling: {
      toleranceKm: Math.max(
        SMALL_MOON_TOLERANCE_FLOOR_KM,
        SMALL_MOON_RADIUS_FRACTION * (record.radiusKm ?? 0),
      ),
      windowMonths: inner ? CLOSE_ORBIT_WINDOW_MONTHS : SMALL_MOON_WINDOW_MONTHS,
    },
    ...(published ? {} : { radiusPublished: false }),
  } satisfies BodyDefinition;
});

export const CATALOG: readonly BodyDefinition[] = [
  {
    id: 'sun',
    name: 'Sun',
    horizonsId: '10',
    // reference for every heliocentric distance, so kept tight
    stepDays: 8,
    vectorWindow: 'full',
    center: SSB_CENTER,
    // Never used: drawOrbit is false, since the Sun's barycentric motion is a
    // wobble rather than an orbit.
    elementsCenter: SSB_CENTER,
    parent: null,
    kind: 'star',
    radiusEquatorialKm: 695700,
    radiusPolarKm: 695700,
    triaxialRadiiKm: null,
    gmKm3S2: 132712440041.279419,
    gmBodyOnlyKm3S2: 132712440041.279419,
    rotationPeriodHours: 609.12,
    axialTiltDeg: 7.25,
    rotation: {
      poleRaDeg: 286.13,
      poleDecDeg: 63.87,
      poleRaRateDegPerCentury: 0,
      poleDecRateDegPerCentury: 0,
      primeMeridianDeg: 84.176,
      rotationRateDegPerDay: 14.1844,
      primeMeridianAccelDegPerDay2: 0,
      periodicTerms: [],
    },
    color: '#ffd24a',
    // The Sun's motion about the barycenter is a small wobble, not an orbit worth
    // drawing as a conic.
    drawOrbit: false,
    textures: {
      illustrative: { file: 'sun.jpg', longitudeOriginDeg: 180 },
      // Kept: No true-colour global map exists. The photosphere is white in visible light;
      // every published map of it, including this one, is a false-colour convention.
      photometric: { file: 'sun.jpg', longitudeOriginDeg: 180 },
    },
    rings: null,
    mission: null,
  },
  {
    id: 'mercury',
    name: 'Mercury',
    horizonsId: '199',
    // fastest body at 47 km/s; anything wider is visibly off
    stepDays: 1,
    vectorWindow: 'full',
    center: SSB_CENTER,
    elementsCenter: SUN_CENTER,
    parent: null,
    kind: 'planet',
    radiusEquatorialKm: 2440.53,
    radiusPolarKm: 2438.26,
    triaxialRadiiKm: null,
    gmKm3S2: 22031.868551,
    gmBodyOnlyKm3S2: 22031.868551,
    rotationPeriodHours: 1407.6,
    axialTiltDeg: 0.034,
    rotation: {
      poleRaDeg: 281.0103,
      poleDecDeg: 61.4155,
      poleRaRateDegPerCentury: -0.0328,
      poleDecRateDegPerCentury: -0.0049,
      primeMeridianDeg: 329.5988,
      rotationRateDegPerDay: 6.1385108,
      primeMeridianAccelDegPerDay2: 0,
      periodicTerms: [],
    },
    color: '#a98cd8',
    drawOrbit: true,
    textures: {
      illustrative: { file: 'mercury.jpg', longitudeOriginDeg: 180 },
      // Kept: The MESSENGER global mosaic is 759 MB and the readily available version is
      // *enhanced* colour, which is further from true than this.
      photometric: { file: 'mercury.jpg', longitudeOriginDeg: 180 },
    },
    rings: null,
    mission: null,
  },
  {
    id: 'venus',
    name: 'Venus',
    horizonsId: '299',
    stepDays: 4,
    vectorWindow: 'full',
    center: SSB_CENTER,
    elementsCenter: SUN_CENTER,
    parent: null,
    kind: 'planet',
    radiusEquatorialKm: 6051.8,
    radiusPolarKm: 6051.8,
    triaxialRadiiKm: null,
    gmKm3S2: 324858.592,
    gmBodyOnlyKm3S2: 324858.592,
    // Retrograde rotation, hence the negative period.
    rotationPeriodHours: -5832.5,
    axialTiltDeg: 177.36,
    rotation: {
      poleRaDeg: 272.76,
      poleDecDeg: 67.16,
      poleRaRateDegPerCentury: 0,
      poleDecRateDegPerCentury: 0,
      primeMeridianDeg: 160.2,
      rotationRateDegPerDay: -1.4813688,
      primeMeridianAccelDegPerDay2: 0,
      periodicTerms: [],
    },
    color: '#e8a33d',
    drawOrbit: true,
    textures: {
      illustrative: { file: 'venus.jpg', longitudeOriginDeg: 180 },
      // Kept: NASA's map is the Magellan *radar* mosaic tinted orange -- 93% mean saturation
      // against this one's 44%. Radar is real data and is not what Venus looks like.
      photometric: { file: 'venus.jpg', longitudeOriginDeg: 180 },
    },
    rings: null,
    mission: null,
  },
  {
    id: 'earth',
    name: 'Earth',
    horizonsId: '399',
    stepDays: 4,
    vectorWindow: 'full',
    center: SSB_CENTER,
    elementsCenter: SUN_CENTER,
    parent: null,
    kind: 'planet',
    radiusEquatorialKm: 6378.1366,
    radiusPolarKm: 6356.7519,
    triaxialRadiiKm: null,
    gmKm3S2: 398600.435507,
    // Already Earth alone: DE440 publishes Earth and the Moon separately.
    gmBodyOnlyKm3S2: 398600.435507,
    rotationPeriodHours: 23.9344695,
    axialTiltDeg: 23.4392911,
    rotation: {
      poleRaDeg: 0.0,
      poleDecDeg: 90.0,
      poleRaRateDegPerCentury: -0.641,
      poleDecRateDegPerCentury: -0.557,
      primeMeridianDeg: 190.147,
      rotationRateDegPerDay: 360.9856235,
      primeMeridianAccelDegPerDay2: 0,
      periodicTerms: [],
    },
    color: '#3aa8e0',
    drawOrbit: true,
    textures: {
      illustrative: { file: 'earth.jpg', longitudeOriginDeg: 180 },
      // NASA Blue Marble Next Generation: calibrated MODIS radiance, so true
      // colour by construction rather than by adjustment.
      photometric: { file: 'earth-photometric.jpg', longitudeOriginDeg: 180 },
    },
    rings: null,
    mission: null,
  },
  {
    id: 'mars',
    name: 'Mars',
    horizonsId: '499',
    stepDays: 8,
    vectorWindow: 'full',
    center: SSB_CENTER,
    elementsCenter: SUN_CENTER,
    parent: null,
    kind: 'planet',
    radiusEquatorialKm: 3396.19,
    radiusPolarKm: 3376.2,
    triaxialRadiiKm: null,
    gmKm3S2: 42828.375816,
    // The planet alone, as Horizons publishes it; the value above includes its moons.
    gmBodyOnlyKm3S2: 42828.375662,
    rotationPeriodHours: 24.622962,
    axialTiltDeg: 25.19,
    rotation: {
      poleRaDeg: 317.68143,
      poleDecDeg: 52.8865,
      poleRaRateDegPerCentury: -0.1061,
      poleDecRateDegPerCentury: -0.0609,
      primeMeridianDeg: 176.63,
      rotationRateDegPerDay: 350.891982443297,
      primeMeridianAccelDegPerDay2: 0,
      periodicTerms: [],
    },
    color: '#d96c3f',
    drawOrbit: true,
    textures: {
      illustrative: { file: 'mars.jpg', longitudeOriginDeg: 180 },
      // NASA 3D Resources, Viking-derived. Butterscotch rather than orange-red, which is the
      // colour Mars actually is. The one drawn (web/src/scene/drawnTexture.ts).
      photometric: { file: 'mars-photometric.jpg', longitudeOriginDeg: 180 },
    },
    rings: null,
    mission: null,
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    horizonsId: '599',
    // a 12-year orbit needs nothing finer
    stepDays: 32,
    vectorWindow: 'full',
    center: SSB_CENTER,
    elementsCenter: SUN_CENTER,
    parent: null,
    kind: 'planet',
    radiusEquatorialKm: 71492,
    radiusPolarKm: 66854,
    triaxialRadiiKm: null,
    gmKm3S2: 126712764.1,
    // The planet alone, as Horizons publishes it; the value above includes its moons.
    gmBodyOnlyKm3S2: 126686531.9,
    rotationPeriodHours: 9.92496,
    axialTiltDeg: 3.13,
    rotation: {
      poleRaDeg: 268.056595,
      poleDecDeg: 64.495303,
      poleRaRateDegPerCentury: -0.006499,
      poleDecRateDegPerCentury: 0.002413,
      primeMeridianDeg: 284.95,
      rotationRateDegPerDay: 870.536,
      primeMeridianAccelDegPerDay2: 0,
      periodicTerms: [],
    },
    color: '#d8a05a',
    drawOrbit: true,
    textures: {
      illustrative: { file: 'jupiter.jpg', longitudeOriginDeg: 180 },
      // Kept: NASA's Cassini map is an enhanced-colour product at 65% saturation against
      // this one's 14%. Ours is already the paler, less processed option.
      photometric: { file: 'jupiter.jpg', longitudeOriginDeg: 180 },
    },
    rings: null,
    mission: null,
  },
  {
    id: 'saturn',
    name: 'Saturn',
    horizonsId: '699',
    stepDays: 32,
    vectorWindow: 'full',
    center: SSB_CENTER,
    elementsCenter: SUN_CENTER,
    parent: null,
    kind: 'planet',
    radiusEquatorialKm: 60268,
    radiusPolarKm: 54364,
    triaxialRadiiKm: null,
    gmKm3S2: 37940584.8418,
    // The planet alone, as Horizons publishes it; the value above includes its moons.
    gmBodyOnlyKm3S2: 37931206.234,
    rotationPeriodHours: 10.656,
    axialTiltDeg: 26.73,
    rotation: {
      poleRaDeg: 40.589,
      poleDecDeg: 83.537,
      poleRaRateDegPerCentury: -0.036,
      poleDecRateDegPerCentury: -0.004,
      primeMeridianDeg: 38.9,
      rotationRateDegPerDay: 810.7939024,
      primeMeridianAccelDegPerDay2: 0,
      periodicTerms: [],
    },
    color: '#e0c060',
    drawOrbit: true,
    textures: {
      illustrative: { file: 'saturn.jpg', longitudeOriginDeg: 180 },
      // Kept: Same as Jupiter: the NASA map is enhanced, at 68% saturation against 21%.
      photometric: { file: 'saturn.jpg', longitudeOriginDeg: 180 },
    },
    /**
     * The radii are the *calibration of the texture*, not a quotation of the ring
     * system, and they were measured rather than guessed.
     *
     * Solar System Scope publishes the ring map as a radial strip and does not say
     * which radii its edges correspond to. So the alpha profile was read off the file
     * and its structural boundaries -- the C ring's inner edge, the C-to-B step, the
     * Cassini Division either side, and the A ring's outer edge -- were fitted by
     * least squares against their surveyed radii, giving
     *
     *   r(u) = 69942 + 71938 * u
     *
     * with an RMS residual of 1365 km, corroborated independently by the Encke Gap
     * landing 747 km from its true 133589 km.
     *
     * Worth being blunt about what that means: 1365 km is *wider than the Encke Gap
     * itself*, which is 325 km. Every division is present and roughly placed, and
     * none is at a surveyed radius. Either the strip is not exactly linear in radius
     * or it was drawn approximately; either way the image cannot support better, and
     * quoting 74658 and 136780 here would look more precise while putting every
     * feature further from where it belongs.
     */
    rings: {
      texture: 'saturn-rings.png',
      innerRadiusKm: 69942,
      outerRadiusKm: 141880,
      bands: [],
      particleAlbedo: null,
    },
    mission: null,
  },
  {
    id: 'uranus',
    name: 'Uranus',
    horizonsId: '799',
    stepDays: 32,
    vectorWindow: 'full',
    center: SSB_CENTER,
    elementsCenter: SUN_CENTER,
    parent: null,
    kind: 'planet',
    radiusEquatorialKm: 25559,
    radiusPolarKm: 24973,
    triaxialRadiiKm: null,
    gmKm3S2: 5794556.4,
    // The planet alone, as Horizons publishes it; the value above includes its moons.
    gmBodyOnlyKm3S2: 5793950.6103,
    rotationPeriodHours: -17.24,
    axialTiltDeg: 97.77,
    rotation: {
      poleRaDeg: 257.311,
      poleDecDeg: -15.175,
      poleRaRateDegPerCentury: 0,
      poleDecRateDegPerCentury: 0,
      primeMeridianDeg: 203.81,
      rotationRateDegPerDay: -501.1600928,
      primeMeridianAccelDegPerDay2: 0,
      periodicTerms: [],
    },
    color: '#7fd8d8',
    drawOrbit: true,
    textures: {
      illustrative: { file: 'uranus.jpg', longitudeOriginDeg: 180 },
      // Kept: No global map exists in either set. There is almost nothing to map: it is a
      // featureless disc.
      photometric: { file: 'uranus.jpg', longitudeOriginDeg: 180 },
    },
    rings: URANUS_RINGS,
    mission: null,
  },
  {
    id: 'neptune',
    name: 'Neptune',
    horizonsId: '899',
    stepDays: 32,
    vectorWindow: 'full',
    center: SSB_CENTER,
    elementsCenter: SUN_CENTER,
    parent: null,
    kind: 'planet',
    radiusEquatorialKm: 24764,
    radiusPolarKm: 24341,
    triaxialRadiiKm: null,
    gmKm3S2: 6836527.10058,
    // The planet alone, as Horizons publishes it; the value above includes its moons.
    gmBodyOnlyKm3S2: 6835099.97,
    // 16.11 hours is System III, the magnetic field, and it is what a person means by
    // "how long is a day on Neptune" -- so it is what the interface shows. The map turns
    // at the System II rate above instead, because the map is of clouds. The two are a
    // fact about Neptune rather than a disagreement in the catalog; see the note on
    // `primeMeridianDeg`.
    rotationPeriodHours: 16.11,
    axialTiltDeg: 28.32,
    rotation: {
      poleRaDeg: 299.36,
      poleDecDeg: 43.46,
      poleRaRateDegPerCentury: 0,
      poleDecRateDegPerCentury: 0,
      // **Neptune has two rotations, and the map turns with the wrong one if you take
      // the obvious set.** The IAU publishes System III for it -- the 16.11 hour rotation
      // of the magnetic field, which is the interior -- and that is what the fact sheets
      // quote and what this catalog carried at first: W = 253.18 + 536.3128492 d.
      //
      // But a surface map of Neptune is a map of *clouds*, and clouds do not turn with the
      // magnetic field. For cartography the IAU 2015 report gives **System II**, the
      // rotation of optically observed features: W = 249.978 + 541.1397757 d. Horizons
      // says so in the header of every Neptune ephemeris it prints, and it is the only
      // body of the four giants where the two differ -- Jupiter, Saturn and Uranus are all
      // cartographed in System III.
      //
      // The cost of the wrong one is not subtle: 4.83 deg/day, a full turn every 75 days,
      // which put the Great Dark Spot a quarter of the planet away from where NASA draws
      // it. Measured against Horizons across the whole ephemeris window with the light
      // time taken out, these values land within 0.011 deg and the old ones were 90 deg
      // out on average. See `orientationSky.test.ts`.
      primeMeridianDeg: 249.978,
      rotationRateDegPerDay: 541.1397757,
      primeMeridianAccelDegPerDay2: 0,
      // The only planet whose periodic term is large enough to see. Leaving it out
      // puts the sub-solar latitude 0.278 deg from JPL's; including it lands within
      // 0.004 deg. Measured against Horizons across 2026, not assumed.
      periodicTerms: [
        {
          angleDeg: 357.85,
          rateDegPerCentury: 52.316,
          accelDegPerCentury2: 0,
          raSinCoeffDeg: 0.7,
          decCosCoeffDeg: -0.51,
          wSinCoeffDeg: -0.48,
        },
      ],
    },
    color: '#5a7fd8',
    drawOrbit: true,
    textures: {
      illustrative: { file: 'neptune.jpg', longitudeOriginDeg: 180 },
      // The illustrative map's Voyager 2 clouds, in Neptune's measured colour and brightness:
      // every pixel the disc's colour, from Mallama et al. 2017's band albedos, times its own
      // brightness against the map's mean (web/public/textures/CREDITS.md). Pale blue, a little
      // bluer than Uranus, as Irwin et al. 2024 found. Same pixels' places, so the same origin.
      photometric: { file: 'neptune-truecolour.jpg', longitudeOriginDeg: 180 },
    },
    rings: NEPTUNE_RINGS,
    mission: null,
  },
  {
    id: 'pluto',
    name: 'Pluto',
    horizonsId: '999',
    // limited by Charon, not by its 248-year orbit
    stepDays: 2,
    vectorWindow: 'full',
    center: SSB_CENTER,
    elementsCenter: SUN_CENTER,
    parent: null,
    kind: 'dwarf-planet',
    radiusEquatorialKm: 1188.3,
    radiusPolarKm: 1188.3,
    triaxialRadiiKm: null,
    gmKm3S2: 869.613817,
    // Pluto alone, from PLU060 as Horizons publishes it. The value above is Pluto
    // alone too, from an older solution -- not the system, which would be ~975 -- and
    // the two differ by 0.03%. This one is the current fit, and it is what Charon's
    // orbit is drawn about, plus Charon's own mass.
    gmBodyOnlyKm3S2: 869.326,
    rotationPeriodHours: -153.2928,
    // 119.591, not the 122.53 the NASA fact sheet publishes. That figure comes from
    // Pluto's pre-2009 IAU pole, which sits 2.9 deg from the one adopted since --
    // and 2.9 deg is exactly the gap between the two numbers. The pole below is the
    // current one, and it reproduces JPL's own sub-solar latitude for Pluto to five
    // decimal places, so this is the tilt that matches what is drawn.
    axialTiltDeg: 119.591,
    // The one body where the period's sign and W's sign disagree, and both are
    // right. For planets the IAU north pole is the one north of the invariable
    // plane, so a body turning backwards gets a negative Wdot -- Venus and Uranus.
    // For dwarf planets it is the positive pole by the right-hand rule instead, so
    // Pluto's W always increases. It is still retrograde in the sense the fact
    // sheets mean: its 122.53 deg obliquity tips the axis past its orbit normal, so
    // it spins against its own orbital motion. Both statements describe the same
    // rotation. The texture below is drawn against this same IAU pole, so using it
    // is what puts Sputnik Planitia where Sputnik Planitia is.
    rotation: {
      poleRaDeg: 132.993,
      poleDecDeg: -6.163,
      poleRaRateDegPerCentury: 0,
      poleDecRateDegPerCentury: 0,
      primeMeridianDeg: 302.695,
      rotationRateDegPerDay: 56.3625225,
      primeMeridianAccelDegPerDay2: 0,
      periodicTerms: [],
    },
    color: '#b0a090',
    drawOrbit: true,
    textures: {
      illustrative: { file: 'pluto.jpg', longitudeOriginDeg: 0 },
      // Kept: Already the NASA New Horizons mosaic, so both sets point at the same mission
      // product.
      photometric: { file: 'pluto.jpg', longitudeOriginDeg: 0 },
    },
    rings: null,
    mission: null,
  },
  ...SMALL_BODIES,
  ...FAR_BODIES,
  ...EARTH_COMPANIONS,
  ...FAMOUS_COMETS,
  ...MOONS,
  ...SMALL_MOONS,
  ...MINOR_PLANET_MOONS,
  ...SPACECRAFT,
  ...MORE_SPACECRAFT,
  ...CLOSE_ORBITERS,
  ...SURFACE_CRAFT,
];

/** Look up a body by id. Throws rather than returning undefined: ids are ours. */
export function getBody(id: string): BodyDefinition {
  const body = CATALOG.find((candidate) => candidate.id === id);
  if (!body) {
    throw new Error(`Unknown body id: ${id}`);
  }
  return body;
}
