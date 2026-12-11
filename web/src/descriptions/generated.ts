import { NAMED_SATELLITES } from '@sss/tools/satellites/named';
import type { BodyDefinition, CraftShape } from '@sss/tools/types';

import { DISC_FLATTENING, galaxyLuminosity, galaxyOf, type LocalGroupGalaxy } from '../core/localGroup.ts';
import { nebulaOf, nebulaRadiusKm, type Nebula } from '../core/nebulae.ts';
import { namedSatelliteBodyId } from '../core/satelliteBodies.ts';
import { PARSEC_KM } from '../core/stars3d.ts';
import { structureOf } from '../core/structures.ts';
import { remnantOf, remnantRadiusKm, type SupernovaRemnant } from '../core/supernovaRemnants.ts';
import { BLEND_M, FLAT_AT_DEG, FLAT_FROM_DEG, TERRAIN_SITES } from '../core/terrain.ts';
import { NAMED_WINDOW_DAYS } from '../core/satellites.ts';
import { ESA_MODEL_CREDIT, MODEL_REQUEST_PX } from '../scene/craftModels.ts';
import { drawnTexture } from '../scene/drawnTexture.ts';
import { PATCH_HALF_WIDTH_DEG, PATCH_SHOWN_KM } from '../scene/surfaceGround.ts';
import { facingRule } from '../ui/facing.ts';
import { blackHoleFromData, isCatalogueStarBody, starFromData } from './starsFromData.ts';
import { beyondFromData } from './beyondFromData.ts';
import type { DescriptionPoint } from './types.ts';

/**
 * The part of "how it is drawn here" that is read off the body's own data, so it can never
 * drift from what the app actually does: where its positions come from, the size and shape it
 * is drawn at, how it turns, and whose map covers it. A description's hand-written points add
 * what the data cannot say (an exposure, a colour convention).
 */

/** Who made each surface map, as public/textures/CREDITS.md lists it. */
export const TEXTURE_CREDITS: Readonly<Record<string, string>> = {
  'sun.jpg': 'Solar System Scope (CC BY 4.0)',
  'mercury.jpg': 'Solar System Scope (CC BY 4.0)',
  'venus.jpg': 'Solar System Scope (CC BY 4.0)',
  'earth.jpg': 'Solar System Scope (CC BY 4.0)',
  'mars.jpg': 'Solar System Scope (CC BY 4.0)',
  'jupiter.jpg': 'Solar System Scope (CC BY 4.0)',
  'saturn.jpg': 'Solar System Scope (CC BY 4.0)',
  'uranus.jpg': 'Solar System Scope (CC BY 4.0)',
  'neptune.jpg': 'Solar System Scope (CC BY 4.0)',
  'mars-photometric.jpg': 'NASA 3D Resources, from Viking (public domain)',
  'neptune-truecolour.jpg': 'Solar System Scope (CC BY 4.0), recoloured here to Neptune’s measured colour',
  'moon.jpg': 'NASA’s Scientific Visualization Studio, from LRO’s wide-angle camera (public domain)',
  'io.jpg': 'USGS Astrogeology, Galileo colour merged onto the Voyager–Galileo global mosaic (public domain)',
  'europa.jpg': 'USGS Astrogeology, the Voyager–Galileo global mosaic (public domain)',
  'ganymede.jpg': 'USGS Astrogeology, the Voyager–Galileo global mosaic (public domain)',
  'callisto.jpg': 'USGS Astrogeology, the Voyager–Galileo global mosaic (public domain)',
  'titan.jpg': 'USGS Astrogeology, Cassini’s 938 nm global mosaic, PIA19658 (public domain)',
  'enceladus.jpg': 'USGS Astrogeology, Cassini’s global mosaic, high-pass filtered (public domain)',
  'triton.jpg': 'USGS Astrogeology, Voyager 2’s colour global mosaic with its gaps filled (public domain)',
  'pluto.jpg': 'NASA/JHUAPL/SwRI, New Horizons’ global colour mosaic PIA11707, its unlit south filled (public domain)',
  'charon.jpg': 'USGS Astrogeology, New Horizons’ LORRI/MVIC global mosaic, its unlit south filled (public domain)',
  'ceres.jpg': 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA, Dawn’s clear-filter mosaic assembled by DLR, its gaps filled (public domain)',
  'vesta.jpg': 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA and USGS Astrogeology, Dawn’s clear-filter global mosaic, its unlit north filled (public domain)',
  'phobos.jpg': 'USGS Astrogeology, the Mars Express SRC and Viking global mosaic (public domain)',
  'mimas.jpg': 'NASA/JPL-Caltech/Space Science Institute, Cassini’s global map PIA17214 (public domain)',
  'tethys.jpg': 'USGS Astrogeology, Cassini’s global mosaic (public domain)',
  'dione.jpg': 'USGS Astrogeology, the Cassini–Voyager global mosaic (public domain)',
  'rhea.jpg': 'USGS Astrogeology, the Cassini–Voyager global mosaic (public domain)',
  'iapetus.jpg': 'USGS Astrogeology, the Cassini–Voyager global mosaic (public domain)',
  'miranda.jpg': 'USGS (T. Becker) from Voyager 2, via NASA 3D Resources, its unlit north filled (public domain)',
  'ariel.jpg': 'USGS (T. Becker) from Voyager 2, via NASA 3D Resources, its unlit north filled (public domain)',
  'umbriel.jpg': 'USGS (T. Becker) from Voyager 2, via NASA 3D Resources, its unlit north filled (public domain)',
  'titania.jpg': 'USGS (T. Becker) from Voyager 2, via NASA 3D Resources, its unlit north filled (public domain)',
  'oberon.jpg': 'USGS (T. Becker) from Voyager 2, via NASA 3D Resources, its unlit north filled (public domain)',
};

const formatKm = (km: number): string => `${Math.round(km).toLocaleString('en-US')} km`;

export function drawnFromData(body: BodyDefinition, coverage: Coverage | null = null): DescriptionPoint[] {
  // A spacecraft or an Earth satellite is not a sphere with a map: see craftFromData.
  if (body.kind === 'spacecraft' || body.kind === 'satellite') return craftFromData(body, coverage);
  // Nor a pulsar, a cluster, a mark, a cloud, a planet of another star, a record-holder: beyondFromData.ts.
  const beyond = beyondFromData(body);
  if (beyond !== null) return beyond;
  // Nor is a galaxy, a nebula, a remnant or a structure: a place of no surface (deepSkyFromData).
  if (DEEP_SKY_KINDS.has(body.kind)) return deepSkyFromData(body);
  // Nor is a catalogue star, or a black hole: see starsFromData.ts.
  if (isCatalogueStarBody(body)) return starFromData(body);
  if (body.kind === 'black-hole') return blackHoleFromData(body);
  const points: DescriptionPoint[] = [];

  if (body.horizonsId !== '') {
    const about = body.center === '500@0' ? 'the Solar System’s barycentre' : 'the centre of the body it orbits';
    // A fast moon is sampled more often than once a day: said in hours or minutes, never as
    // a fraction of a day.
    const stepMinutes = Math.round(body.stepDays * 1440);
    const every =
      body.stepDays === 1
        ? 'day'
        : body.stepDays > 1
          ? `${body.stepDays} days`
          : stepMinutes === 60
            ? 'hour'
            : stepMinutes % 60 === 0
              ? `${stepMinutes / 60} hours`
              : `${stepMinutes} minutes`;
    // DE441 integrates the Moon with the Sun and planets; other moons come from their own
    // system's satellite ephemeris (JUP365, SAT441 and the rest), not from DE441.
    // Pluto is Horizons' 999: DE441 carries the Pluto system's barycentre, PLU060 Pluto about
    // it. A small body about the Sun is JPL's own orbit solution for it, integrated by Horizons
    // with the planets pulling on it; for Eris and Haumea that solution is the system's
    // barycentre (moons/minorPlanetMoons.ts).
    // A famous comet too (famousComets.ts): JPL's own solution, with the push of its outgassing.
    const smallBody = body.kind === 'dwarf-planet' || body.kind === 'asteroid' || body.kind === 'comet';
    const ephemeris =
      body.id === 'moon'
        ? 'DE441, which carries the Moon along with the Sun and planets'
        : body.id === 'pluto'
          ? 'DE441 for the Pluto system’s barycentre, and PLU060, the Pluto system’s own ephemeris, for Pluto about it'
          : body.kind === 'moon'
            ? body.parent === 'pluto'
              ? 'PLU060, the Pluto system’s satellite ephemeris'
              : body.id === 'dimorphos'
                ? 'the DART team’s reconstruction of its orbit about Didymos after the impact, merged with Hera’s'
                : // A dwarf planet's or trans-Neptunian's moon (moons/minorPlanetMoons.ts): its vectors
                  // are about the primary's own centre, Horizons 9xxxxxxxx.
                  /^500@9\d{8}$/.test(body.center)
                  ? 'JPL’s satellite orbit solution for its system, fitted to the moons’ measured positions in telescope images'
                  : 'its planet’s satellite ephemeris'
            : smallBody
              ? 'JPL’s own orbit solution for it, integrated with the planets’ pull'
              : 'DE441 for the Sun and planets';
    // Sampled adaptively (the small moons and the small bodies about the Sun): refined until
    // the curve between samples stays within a set distance of JPL's, not at one step.
    const sampled =
      body.sampling === undefined
        ? `sampled every ${every}`
        : `sampled as finely as needed to stay within ${body.sampling.toleranceKm} km of JPL’s path`;
    points.push({
      title: 'Where it is',
      text:
        `From JPL’s ephemeris through Horizons (${ephemeris}), ${sampled} ` +
        `about ${about} and interpolated between samples, so at any moment it is ` +
        `where JPL puts it, to within the sampling’s tolerance.`,
      cite: ['de440'],
    });
  }

  const round = body.radiusEquatorialKm === body.radiusPolarKm && body.triaxialRadiiKm === null;
  const axes = body.triaxialRadiiKm?.map((km) => Math.round(km).toLocaleString('en-US')).join(', ');
  points.push({
    title: 'Its size and shape',
    // A body whose size is measured but whose shape cannot be placed (shapeDrawn false) is a
    // marker, not a sphere or an ellipsoid: see the scene's `sized`.
    // A body whose size nobody has measured (radiusPublished false: most small moons, the belt
    // and cloud bodies made from search, the sednoids) is a marker, and its radius only frames the
    // camera; a region (regions.ts) is a place, of no size at all.
    text:
      body.kind === 'region'
        ? 'A mark, not a body: it is a place, not an object, and has no size; the camera keeps a nominal distance from it.'
        : body.radiusPublished === false
          ? 'A marker only: its size has not been measured, so nothing is drawn its size, and the distance the camera keeps from it is nominal, not a measurement.'
          : body.shapeDrawn === false
            ? `A marker only, not a body: its size is measured${axes === undefined ? '' : ` — semi-axes ${axes} km`} — but its shape is not drawn, so the panel gives its dimensions instead.`
            : round
              ? `A sphere of radius ${formatKm(body.radiusEquatorialKm)}, its real size, never enlarged.`
              : axes !== undefined
                ? `An ellipsoid with three different semi-axes, ${axes} km.`
                : `An ellipsoid, ${formatKm(body.radiusEquatorialKm)} at the equator and ${formatKm(body.radiusPolarKm)} at the poles.`,
  });

  if (body.rotation !== null && body.rotationPeriodHours !== null) {
    // A negative rate is a body turning backwards about the IAU's north pole (Venus, Uranus):
    // said in words, never as a negative period; under two days, in hours.
    const days = 360 / Math.abs(body.rotation.rotationRateDegPerDay);
    const period = days < 2 ? `${(days * 24).toFixed(2)} hours` : `${days.toFixed(2)} days`;
    const backwards = body.rotation.rotationRateDegPerDay < 0 ? ', backwards against that pole' : '';
    points.push({
      title: 'How it turns',
      text:
        `Its pole points to right ascension ${body.rotation.poleRaDeg}°, declination ${body.rotation.poleDecDeg}°, ` +
        `and it turns once in ${period}${backwards}, as the IAU’s rotation model gives it.`,
      cite: ['archinal2018'],
    });
  }

  // The map actually drawn: chosen body by body (scene/drawnTexture.ts).
  const map = drawnTexture(body)?.file ?? null;
  if (map !== null) {
    points.push({
      title: 'Its surface map',
      text: `${map}, by ${TEXTURE_CREDITS[map] ?? 'see public/textures/CREDITS.md'}.`,
    });
  }

  return points;
}

/** The span of time a body's path covers, TDB Julian days: EphemerisStore.coverage's. */
export interface Coverage {
  readonly startJd: number;
  readonly stopJd: number;
}

/**
 * Who made each craft model this app draws, as public/models/CREDITS.md lists it. Only the
 * craft with descriptions are here; any other falls back to that file.
 */
export const MODEL_CREDITS: Readonly<Record<string, string>> = {
  'voyager.glb': 'NASA Visualization Technology Applications and Development (VTAD), from NASA’s Voyager 3D model page — one model for both Voyagers, which were built alike',
  'new-horizons.glb': 'NASA VTAD, from NASA’s New Horizons 3D model page',
  'parker-solar-probe.glb': 'NASA VTAD, from NASA’s Parker Solar Probe 3D model page',
  'jwst.glb': 'NASA, from NASA 3D Resources (its “James Webb Space Telescope (B)”)',
  'iss.glb': 'NASA VTAD, from NASA’s Space Station 3D model page; it shows the station as it was about 2020',
  'hubble.glb': 'NASA VTAD, from NASA’s Hubble 3D model page',
  'roman.glb': 'NASA, from NASA 3D Resources (its “Nancy Grace Roman Space Telescope (B)”)',
  'curiosity.glb': 'NASA/JPL-Caltech, from NASA’s Curiosity 3D model page (its static model)',
  'perseverance.glb': 'NASA/JPL, from NASA 3D Resources (its Mars 2020 Perseverance Rover), posed with its mast raised as it drives',
  'insight.glb': 'NASA/JPL-Caltech, from NASA’s InSight 3D model page (deployed), lifted onto its feet',
};

/** A TDB Julian day as a calendar date in words, e.g. "5 September 1977". */
function dateInWords(jd: number): string {
  return new Date((jd - 2440587.5) * 86_400_000).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

const formatMetres = (m: number): string => `${Number(m.toFixed(2)).toLocaleString('en-US')} m`;

/**
 * "How it is drawn here" for a spacecraft or a named Earth satellite, read off its own data
 * and the code that draws it: where its path comes from and how it is sampled, what stands
 * in its place up close and whose that is, its size, the rule it is turned by, and its trail.
 * `coverage`, when the app passes it, gives the dates the data's path runs between.
 */
function craftFromData(body: BodyDefinition, coverage: Coverage | null): DescriptionPoint[] {
  const points: DescriptionPoint[] = [];
  const satellite = body.kind === 'satellite';
  const site = body.mission?.site ?? null;

  if (satellite) {
    const entry = NAMED_SATELLITES.find((named) => namedSatelliteBodyId(named.id) === body.id);
    points.push({
      title: 'Where it is',
      text:
        `From the element set the US Space Force publishes for it${entry === undefined ? '' : ` (NORAD ${entry.noradId})`}, ` +
        'as CelesTrak serves it, propagated in the browser with SGP4 — the model the elements are fitted with — ' +
        'through satellite.js, and turned from SGP4’s TEME frame into the scene’s. The elements are refreshed with ' +
        'each day’s data, and the panel gives their age; elements carried further drift, so it is drawn only within ' +
        `${NAMED_WINDOW_DAYS} days either side of their epoch, where SGP4 stayed within about 40 km of JPL’s own track ` +
        'even for the ISS, the worst case among the named satellites.',
      cite: ['vallado2006'],
    });
    points.push({
      title: 'Its orbit line',
      text:
        'The ellipse drawn is the two-body orbit it is on at this instant, worked out again as it moves — not the path ' +
        'it will trace: Earth’s equatorial bulge turns a low orbit’s plane by several degrees a day, and the ellipse ' +
        'follows that as it happens.',
    });
  } else if (site !== null) {
    // What it stands on: the Moon, for a site there, or the planet.
    const onMoon = body.parent === 'moon';
    const world = onMoon ? 'the Moon’s' : 'its planet’s';
    // A craft on another body's ground (catalog SURFACE_CRAFT, core/surface.ts): no ephemeris,
    // a place on the ground turned with its host.
    points.push({
      title: 'Where it is',
      text:
        (site.kind === 'traverse'
          ? 'Where NASA’s mission map (MMGIS) puts the end of each of its drives — latitude, longitude and heading, ' +
            'planetocentric — held from the sol of that drive until the next: never in between, since the file says ' +
            'where it stopped, not the way it went. Not JPL Horizons, whose files do not follow the rover’s drives.'
          : site.kind === 'flights'
            ? 'Where NASA’s mission map (MMGIS) puts the end of each of its flights, planetocentric, held from the sol of ' +
              'that flight until the next: it is never drawn in the air. Before its first flight it stands where it took ' +
              `off from, from sol ${site.deployedSol}, when it was set down. Its last flight broke its rotors, and it has stood ` +
              'where that flight ended ever since.'
            : `At its published coordinates, ${Math.abs(site.latitudeDeg)}° ${site.latitudeDeg < 0 ? 'S' : 'N'}, ` +
            `${site.longitudeDeg}° E, planetocentric; it has not moved since it landed.`) +
        (GROUND_AS_IT_IS[body.id] === undefined
          ? ` It is placed on ${world} reference ellipsoid`
          : ` It is placed on the ground as it is, below, raised off ${world} reference ellipsoid,`) +
        ` and turned every frame by the same IAU rotation ${onMoon ? 'the Moon' : 'the planet'} is ` +
        `drawn with, so it cannot drift off its ground. It is there from its landing on ${dateInWords(Date.parse(site.landingUtc) / 86_400_000 + 2440587.5)}.`,
    });
    const patch =
      `${onMoon ? 'The Moon' : 'The planet'} is drawn as a sphere of flat faces that sag kilometres inside the ellipsoid, so within ` +
      `${PATCH_SHOWN_KM} km of the craft a patch of the true ellipsoid ${PATCH_HALF_WIDTH_DEG * 2}° across is drawn under it, ` +
      'with the same map and the same light.';
    const asItIs = GROUND_AS_IT_IS[body.id];
    points.push({
      title: 'The ground under it',
      text:
        asItIs === undefined
          ? `The ellipsoid itself, with no terrain: real ground is above or below it. ${patch}`
          : `${asItIs} The craft stands on it. About the box the ground is drawn from ${groundAbout(body).about}, ` +
            "and the box's own heights are blended into it over their last " +
            `${BLEND_M} m. ${groundAbout(body).host} is drawn as a smooth ellipsoid, so all of it is drawn relative to the box's mean ` +
            `height, which is put on the ellipsoid, and brought down to the ellipsoid between ${FLAT_FROM_DEG}° and ` +
            `${FLAT_AT_DEG}° from the box's middle. ${patch} ` +
            'The ground is loaded when the camera comes within that distance.',
    });
  } else if (body.horizonsId !== '') {
    const about =
      body.parent === null
        ? 'the Solar System’s barycentre'
        : body.parent === 'earth'
          ? 'Earth’s centre, since it moves with Earth'
          : 'the centre of the body it moves with';
    const every = body.stepDays === 1 ? 'day' : `${body.stepDays} days`;
    const launchJd =
      body.mission === null || body.mission.launchUtc === ''
        ? null
        : Date.parse(body.mission.launchUtc) / 86_400_000 + 2440587.5;
    let span =
      ' The data cover a window around the day they were built, from launch at the earliest to wherever JPL’s latest trajectory ends.';
    if (coverage !== null) {
      span = ` In this build of the data JPL’s path runs from ${dateInWords(coverage.startJd)} to ${dateInWords(coverage.stopJd)}`;
      span +=
        launchJd !== null && launchJd < coverage.startJd - 1
          ? `; it was launched on ${dateInWords(launchJd)}, and what it did before the window is not in the data, nor drawn.`
          : '.';
    }
    const ended =
      typeof body.mission?.endUtc === 'string'
        ? ` Its path is cut on ${dateInWords(Date.parse(body.mission.endUtc) / 86_400_000 + 2440587.5)}, when it ended.`
        : '';
    points.push({
      title: 'Where it is',
      text:
        `From JPL Horizons, spacecraft ${body.horizonsId}: the trajectory its navigators reconstructed and, while it flies, ` +
        `their latest prediction, about ${about}. Sampled at first every ${every}, and refined down to a minute ` +
        'wherever interpolating between samples would stray from JPL’s path by more than ten millionths of the ' +
        `distance to the nearest body, and never by more than a kilometre close to one.${span}${ended}`,
    });
  }

  const shape: CraftShape | null = body.mission?.shape ?? null;
  if (shape === null) {
    points.push({
      title: 'What stands in its place',
      text: 'A marker, at every distance: no dimensions of it have been published, so nothing is drawn its size.',
    });
  } else if (shape.model !== null) {
    const credit =
      shape.modelOwner === 'ESA'
        ? `ESA, by its written permission (${ESA_MODEL_CREDIT})`
        : (MODEL_CREDITS[shape.model] ?? 'NASA; see public/models/CREDITS.md');
    const scale =
      shape.metresPerUnit === 1
        ? 'authored in metres and drawn at that size'
        : `scaled at ${shape.metresPerUnit} m to each of its units, from a published dimension`;
    points.push({
      title: 'What stands in its place',
      text:
        `A 3D model of it, ${shape.model}, by ${credit}: compressed, every triangle kept, ${scale}. ` +
        `It is fetched once the craft is ${MODEL_REQUEST_PX * 2} pixels across on the screen; farther off it is a marker.`,
    });
  } else if (shape.boxM !== null) {
    const [x, y, z] = shape.boxM;
    points.push({
      title: 'What stands in its place',
      text:
        `A box marked NO MODEL, ${formatMetres(x)} × ${formatMetres(y)} × ${formatMetres(z)}, its published dimensions: ` +
        'no model of it may be used here.',
    });
  }

  points.push({
    title: 'Its size',
    text:
      body.radiusPublished === false
        ? 'No size of it is published: the camera frames it as if it were a metre or so across, and nothing is drawn that size.'
        : `${formatMetres(body.radiusEquatorialKm * 2000)} across at its widest, deployed: the panel’s Span, and what the camera frames it by.`,
  });

  if (shape !== null && site !== null) {
    points.push({
      title: 'Which way it faces',
      text:
        'Deck to the zenith, perpendicular to the ellipsoid, not tilted with the real slope it stands on; ' +
        (site.kind === 'traverse'
          ? 'its front along the heading NASA’s traverse gives for each stop, which is measured.'
          : site.kind === 'flights' || site.headingDeg === null
            ? 'its heading is not published, so it is drawn facing north.'
            : `its front at ${site.headingDeg}° from north, as published.`),
    });
  } else if (shape !== null) {
    points.push({
      title: 'Which way it faces',
      text:
        `${facingRule(shape)}: a rule for how it flies, not its measured attitude, which no data here carry.` +
        (shape.facingNote === undefined ? '' : ` ${shape.facingNote}`),
    });
  }

  if (site !== null) {
    if (site.kind === 'flights') {
      points.push({
        title: 'Its tracks',
        text:
          `In the Trails layer: a white line through every place it has landed so far, draped on ${drapedOn(body)}. It joins ` +
          'where the flights ended; it flew its own way between them.',
      });
    } else if (site.kind === 'traverse') {
      points.push({
        title: 'Its tracks',
        text:
          `In the Trails layer: a white line through every stop so far, draped on ${drapedOn(body)}. It joins where the drives ended; the drives ` +
          'themselves went their own way between them.',
      });
    }
  } else if (!satellite) {
    const around = body.parent === null ? 'the Sun' : body.parent === 'earth' ? 'Earth' : 'what it orbits';
    points.push({
      title: 'Its trail',
      text:
        'In the Trails layer, on by default: the way it came, drawn from the same JPL samples and white, as NASA Eyes ' +
        `draws trails. On a closed orbit about ${around} it reaches one turn of that orbit back, fading with age; on ` +
        'none — leaving for good, or on a path no single body’s orbit describes, as a halo orbit about a Lagrange point ' +
        'is — it is all of the path the data hold. Where JPL’s trajectory files meet and disagree, ' +
        'the trail has a gap: nothing flew across it.',
    });
  }

  return points;
}

/**
 * The rovers whose ground is drawn as it is (core/terrain.ts), and where it comes from: see
 * models-source/mars-terrain/SOURCE.md.
 */
const GALE_GROUND =
  'Within the box from 4.556° to 4.875° S and 137.327° to 137.478° E, 18.9 by 8.9 km about its drives, the ground is ' +
  'drawn as it is: its heights every 20 m, from USGS’s merged elevation model of Gale crater (HiRISE, CTX and HRSC, ' +
  'tied to MOLA; Calef and Parker, 2016), and over them the colour mosaic of HiRISE’s images, about 5 m a pixel.';
const JEZERO_GROUND =
  'Within the box from 18.395° to 18.530° N and 77.19° to 77.49° E, 16.9 by 8 km, the ground is drawn as it is: its ' +
  'heights every 20 m, from the elevation model USGS made of HiRISE’s images for Perseverance’s landing, and west of ' +
  'where that ends, past the crater’s rim, from the CTX one made with it; over them HiRISE’s mosaic, about 4 m a ' +
  'pixel, and CTX’s west of it. HiRISE’s is its red band alone, coloured with the planet’s own map there.';
/**
 * The Moon's sites, from the LRO camera team's NAC terrain models (models-source/moon-terrain/
 * SOURCE.md): the model's product and the orthophoto's, and its pixel.
 */
const MOON_GROUND: Readonly<Record<string, readonly [string, string, number]>> = {
  'apollo-11': ['NAC_DTM_APOLLO11_E008N0234', 'M150361817', 2],
  'apollo-12': ['NAC_DTM_APOLLO12_E030S3365', 'M120005333', 2],
  'apollo-14': ['NAC_DTM_APOLLO14_E034S3425', 'M150633128', 2],
  'apollo-15': ['NAC_DTM_APOLLO15_E261N0036', 'M111571816', 2],
  'apollo-16': ['NAC_DTM_APOLLO16_E091S0155', 'a mosaic of NAC images', 2],
  'apollo-17': ['NAC_DTM_APOLLO17_E203N0308', 'a mosaic of NAC images', 1.2],
  'lunokhod-2': ['NAC_DTM_LUNOKHOD2_E258N0307', 'a mosaic of NAC images', 1.5],
  'change-3': ['NAC_DTM_CHANGE3_E444N3406', 'M1144922100', 1.6],
  'change-4': ['NAC_DTM_CHANGE4_E458S1775', 'M1303619844', 1.4],
  'change-6': ['NAC_DTM_CHANGE6_E421S2060', 'M1487691414', 1.1],
};

function moonGround(id: string): string {
  const site = TERRAIN_SITES.find((candidate) => candidate.id === id)!;
  const [model, image, pixelM] = MOON_GROUND[id]!;
  const ns = (lat: number): string => `${Math.abs(lat).toFixed(3)}° ${lat < 0 ? 'S' : 'N'}`;
  const ew = (lon: number): string => (lon > 180 ? `${(360 - lon).toFixed(3)}° W` : `${lon.toFixed(3)}° E`);
  const kmPerDeg = (1737.4 * Math.PI) / 180;
  const heightKm = (site.latMaxDeg - site.latMinDeg) * kmPerDeg;
  const widthKm =
    (site.lonMaxDeg - site.lonMinDeg) * kmPerDeg * Math.cos((((site.latMinDeg + site.latMaxDeg) / 2) * Math.PI) / 180);
  return (
    `Within the box from ${ns(site.latMinDeg)} to ${ns(site.latMaxDeg)} and ${ew(site.lonMinDeg)} to ${ew(site.lonMaxDeg)}, ` +
    `${widthKm.toFixed(1)} by ${heightKm.toFixed(1)} km, the ground is drawn as it is: its heights every 10 m, from the ` +
    `LRO camera team's terrain model ${model}, made from pairs of its narrow-angle images, 2 m apart; over them the ` +
    `orthophoto made with it from ${image === 'a mosaic of NAC images' ? image : `NAC image ${image}`}, about ` +
    `${pixelM} m a pixel, in which what landed can be made out. The camera's brightness alone, coloured with the Moon's ` +
    'own map there. Where the model\'s strip ends inside the box, LOLA\'s heights and the Moon\'s map stand in.'
  );
}

/**
 * Spirit's, Opportunity's and InSight's, from the HiRISE team's terrain models
 * (models-source/mars-terrain/hirise.mjs): the model's product and the orthophoto's image.
 */
const HIRISE_GROUND: Readonly<Record<string, readonly [string, string, string]>> = {
  spirit: ['DTEEC_001513_1655_001777_1650_U01', 'PSP_001513_1655', 'site-spirit'],
  opportunity: ['DTEEC_018701_1775_018846_1775_U01', 'ESP_018701_1775', 'site-opportunity'],
  insight: ['DTEEC_037262_1845_036761_1845_U01', 'ESP_037262_1845', 'insight'],
};

function hiriseGround(id: string): string {
  const site = TERRAIN_SITES.find((candidate) => candidate.id === id)!;
  const [model, image] = HIRISE_GROUND[id]!;
  const ns = (lat: number): string => `${Math.abs(lat).toFixed(3)}° ${lat < 0 ? 'S' : 'N'}`;
  const ew = (lon: number): string => (lon > 180 ? `${(360 - lon).toFixed(3)}° W` : `${lon.toFixed(3)}° E`);
  const kmPerDeg = (3396.19 * Math.PI) / 180;
  const heightKm = (site.latMaxDeg - site.latMinDeg) * kmPerDeg;
  const widthKm =
    (site.lonMaxDeg - site.lonMinDeg) * kmPerDeg * Math.cos((((site.latMinDeg + site.latMaxDeg) / 2) * Math.PI) / 180);
  return (
    `Within the box from ${ns(site.latMinDeg)} to ${ns(site.latMaxDeg)} and ${ew(site.lonMinDeg)} to ${ew(site.lonMaxDeg)}, ` +
    `${widthKm.toFixed(1)} by ${heightKm.toFixed(1)} km, the ground is drawn as it is: its heights every 10 m, from the ` +
    `HiRISE team's terrain model ${model}, made from a stereo pair of its images, 1 m apart; over them the ` +
    `orthophoto made with it from HiRISE image ${image}, about 1.2 m a pixel. Its red band alone, coloured with the ` +
    "planet's own map. Where the model's strip ends inside the box, the global heights and the planet's map stand in."
  );
}

const GROUND_AS_IT_IS: Partial<Record<string, string>> = {
  curiosity: GALE_GROUND,
  perseverance: JEZERO_GROUND,
  ingenuity: JEZERO_GROUND,
  ...Object.fromEntries(Object.entries(HIRISE_GROUND).map(([id, [, , body]]) => [body, hiriseGround(id)])),
  ...Object.fromEntries(Object.keys(MOON_GROUND).map((id) => [`site-${id}`, moonGround(id)])),
};

/** The ground about a site's box, and the body it is on, in words. */
function groundAbout(body: BodyDefinition): { readonly about: string; readonly host: string } {
  return body.parent === 'moon'
    ? { about: "LOLA's global elevation model, every 300 m", host: 'The Moon' }
    : { about: "the global blend of MOLA's and HRSC's elevation models, every 600 m", host: 'The planet' };
}

/** What a craft's tracks lie on. */
function drapedOn(body: BodyDefinition): string {
  return GROUND_AS_IT_IS[body.id] === undefined ? 'the ellipsoid' : 'the ground as it is, within its box';
}

// ---------------------------------------------------------------------------------------
// A galaxy, a nebula, a supernova remnant, a structure

/** The kinds that are places of no surface, read off their own catalogues (deepSkyFromData). */
const DEEP_SKY_KINDS: ReadonlySet<string> = new Set(['galaxy', 'nebula', 'supernova-remnant', 'structure']);

/** Light years in a parsec (IAU 2015: the parsec from the astronomical unit, the light year Julian). */
const LY_PER_PC = 3.261564;

/**
 * A distance in parsecs as people say it: in parsecs, kiloparsecs or megaparsecs, its
 * uncertainty after it where one is given, and in light years.
 */
export function distanceInWords(pc: number, up: number | null = null, down: number | null = null): string {
  const ly = pc * LY_PER_PC;
  const lyText =
    ly >= 1e9
      ? `${Number((ly / 1e9).toPrecision(3))} billion`
      : ly >= 1e6
        ? `${Number((ly / 1e6).toPrecision(3))} million`
        : Number(ly.toPrecision(3)).toLocaleString('en-US');
  const pcText =
    pc >= 1e6
      ? `${Number((pc / 1e6).toPrecision(3))} Mpc`
      : pc >= 1e4
        ? `${Number((pc / 1e3).toPrecision(3))} kpc`
        : `${Math.round(pc).toLocaleString('en-US')} pc`;
  return `${pcText}${plusMinus(up, down)}, ${lyText} light years`;
}

/** A distance's uncertainty either way, or nothing where none is given. */
function plusMinus(up: number | null, down: number | null): string {
  if (up === null || down === null) return '';
  const say = (pc: number): string => (pc >= 1000 ? `${Number((pc / 1000).toPrecision(2))} kpc` : `${Math.round(pc)} pc`);
  return say(up) === say(down) ? ` ± ${say(up)}` : ` (+${say(up)} −${say(down)})`;
}

const kpc = (pc: number): string => `${Number((pc / 1000).toPrecision(3))} kpc`;

/**
 * "How it is drawn here" for a place of no surface -- a galaxy, a nebula, a supernova remnant,
 * a structure of Laniakea's catalogue -- read off its catalogue entry and the code that draws it:
 * where it is and whose distance that is, and what stands in its place: never a sphere, never a
 * picture pasted on the sky. A structure is known only once Laniakea's catalogue is loaded;
 * before, nothing is said of it here, and its description's own points say the rest.
 */
function deepSkyFromData(body: BodyDefinition): DescriptionPoint[] {
  const galaxy = galaxyOf(body.id);
  if (galaxy !== null) return galaxyFromData(galaxy);
  const nebula = nebulaOf(body.id);
  if (nebula !== null) return nebulaFromData(nebula);
  const remnant = remnantOf(body.id);
  if (remnant !== null) return remnantFromData(remnant);
  const landmark = structureOf(body.id);
  if (landmark === null) return [];
  const points: DescriptionPoint[] = [
    {
      title: 'Where it is',
      text:
        `Its mark is ${distanceInWords(landmark.distancePc)} from the Sun, by ${landmark.distanceMethod}` +
        `${landmark.distanceEstimated ? ' — an estimate, not a measured distance' : ''}.`,
    },
  ];
  if (landmark.radiusPc !== null) {
    points.push({
      title: 'Its size',
      text: `Framed as ${kpc(landmark.radiusPc)} — ${distanceInWords(landmark.radiusPc).split(', ')[1]} — in radius. ${landmark.sizeNote ?? ''}`.trimEnd(),
    });
  }
  return points;
}

function galaxyFromData(galaxy: LocalGroupGalaxy): DescriptionPoint[] {
  const points: DescriptionPoint[] = [
    {
      title: 'Where it is',
      text:
        `${distanceInWords(galaxy.distancePc, galaxy.distanceUpPc, galaxy.distanceDownPc)} from the Sun (${galaxy.distanceSource})` +
        `${galaxy.giant ? ', at the place on the sky McConnachie’s catalogue of the Local Group gives' : ''}. ` +
        'It stands still: its own motion, across the sky and toward or away from us, is not drawn.',
    },
  ];
  const luminosity = galaxyLuminosity(galaxy);
  if (galaxy.vMag !== null && luminosity !== null) {
    points.push({
      title: 'How bright',
      text:
        `Its measured visual magnitude, ${Number(galaxy.vMag.toFixed(2))} once the dimming by our own galaxy’s dust is taken off, ` +
        `at its distance: ${luminosity >= 1e9 ? `${Number((luminosity / 1e9).toPrecision(2))} billion` : luminosity >= 1e6 ? `${Number((luminosity / 1e6).toPrecision(2))} million` : Number(luminosity.toPrecision(2)).toLocaleString('en-US')} times the Sun’s light in V, all of it in what is drawn.`,
    });
  }
  const model = galaxy.model;
  if (model === null) {
    points.push({ title: 'What stands in its place', text: 'Its mark alone: its size is not catalogued.' });
  } else if (model.kind === 'disc') {
    const bulge =
      model.bulge === null
        ? ''
        : ` Its bulge is drawn apart, a ball holding ${Math.round(model.bulge.share * 100)}% of the light, which seen from any side is a Sérsic profile of index ${model.bulge.sersicN} and half-light radius ${kpc(model.bulge.effectiveRadiusPc)}.`;
    points.push({
      title: 'What stands in its place',
      text:
        'A volume of light the camera can go round and into, not a picture: a disc whose glow falls off exponentially, by a factor of e every ' +
        `${kpc(model.scaleLengthPc)} outward, and ${DISC_FLATTENING} times thinner than that, ${Math.round(model.scaleHeightPc)} pc — ` +
        'the mean of the edge-on discs Kregel, van der Kruit and de Grijs measured, for the thickness of its own light is not measured. ' +
        `Tilted ${model.inclinationDeg}° from face-on, its major axis at ${model.positionAngleDeg}° east of north; its shape after ${galaxy.shapeSource}.` +
        (model.faceOnMap === null
          ? ''
          : ' Across it, its old stars, its young stars and its dust lie where its face-on map puts them — made by undoing its tilt in surveys of the real galaxy — each a sheet of its own thickness, the dust dimming the light behind it.') +
        bulge,
    });
  } else if (model.kind === 'exponential-ellipsoid') {
    points.push({
      title: 'What stands in its place',
      text:
        `A volume of light, not a picture. Its smooth model is an ellipsoid whose glow falls off exponentially, by a factor of e every ${kpc(model.majorPc)} and ${kpc(model.minorPc)} ` +
        `across the sky and ${kpc(model.depthPc)} along our line of sight, after ${galaxy.shapeSource}. Where it has maps of the sky, they take its place once they load.`,
    });
  } else {
    points.push({
      title: 'What stands in its place',
      text: `A volume of light, not a picture: a ${model.kind === 'plummer' ? 'Plummer' : 'Sérsic'} ellipsoid of its measured size and shape, after ${galaxy.shapeSource}.`,
    });
  }
  points.push({
    title: 'The exposure',
    text:
      'Every galaxy is drawn through one exposure, a long photograph’s rather than an eye’s: a pixel shows all the light along its line of sight, ' +
      'through a soft shoulder that a surface brightness of 21 magnitudes per square arcsecond brings to two-thirds of white, so a bright centre never cuts off. ' +
      'Too small for a pixel, a galaxy becomes a point that holds all of its light.',
  });
  return points;
}

/** A distance method after "from": "the Gaia parallaxes of …", and not "the the parallax of its pulsar" or "the its central star's". */
export function theMethod(method: string): string {
  return /^(the|its|a|an)\b/.test(method) ? method : `the ${method}`;
}

function nebulaFromData(nebula: Nebula): DescriptionPoint[] {
  const [major, minor] = nebula.sizeArcmin;
  const radiusPc = nebulaRadiusKm(nebula) / PARSEC_KM;
  return [
    {
      title: 'Where it is',
      text:
        `${distanceInWords(nebula.distancePc, nebula.distanceUpPc, nebula.distanceDownPc)} from the Sun, from ${theMethod(nebula.distanceMethod)}: ` +
        `${nebula.reference}.${nebula.note === null ? '' : ` ${nebula.note}`} It stands still.`,
    },
    {
      title: 'What stands in its place',
      text:
        `A volume of glowing gas the camera can go round and into, not a picture: ${major === minor ? `${major}′` : `${major}′ by ${minor}′`} across the sky, ` +
        `${radiusPc.toFixed(1)} pc in radius at its distance — ${nebula.sizeReference}. Its 3D shape is ${nebula.shapeReference === null ? 'an estimate' : `from ${nebula.shapeReference}`}; ` +
        `modelled, not measured: ${nebula.modelled}. Its colours are those of its spectral lines, hydrogen’s red and doubly ionised oxygen’s teal; its brightness is a long exposure’s.`,
    },
  ];
}

function remnantFromData(remnant: SupernovaRemnant): DescriptionPoint[] {
  const [major, minor] = remnant.sizeArcmin;
  const radiusPc = remnantRadiusKm(remnant) / PARSEC_KM;
  const points: DescriptionPoint[] = [
    {
      title: 'Where it is',
      text:
        `${distanceInWords(remnant.distancePc, remnant.distanceUpPc, remnant.distanceDownPc)} from the Sun, from ${theMethod(remnant.distanceMethod)}: ` +
        `${remnant.reference}. On the sky where Green’s catalogue of Galactic supernova remnants puts it, ${remnant.green}.` +
        `${remnant.note === null ? '' : ` ${remnant.note}`} It stands still: its expansion is not drawn.`,
    },
    {
      title: 'Its size',
      text: `${major === minor ? `${major}′` : `${major}′ by ${minor}′`} across the sky in Green’s catalogue: ${radiusPc.toFixed(1)} pc in mean radius at its distance, the ring that marks it from afar.`,
    },
  ];
  if (remnant.map !== null) {
    points.push({
      title: 'What stands in its place',
      text:
        `Up close, a volume of its light made from a photograph of it — ${remnant.map.light}, by ${remnant.map.credit} (${remnant.map.licence}) — ` +
        'its stars taken out and each point’s light spread along its line of sight through the remnant, so that from Earth it adds up to the photograph and from anywhere else it has depth. ' +
        (remnant.map.points === null
          ? 'How deep along the line of sight each part lies is a model’s, not measured.'
          : `How deep its light lies is measured: ${remnant.map.points.method} (${remnant.map.points.reference}).`) +
        (remnant.axis === null ? '' : ` Its shape is a spheroid stretched along its measured axis: ${remnant.axis.reference}.`),
    });
  }
  return points;
}
