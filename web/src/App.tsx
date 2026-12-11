import type { BodyDefinition, BodyId } from '@sss/tools/types';
import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react';

import type { DistanceMode, EphemerisStore } from './core/ephemerisStore.ts';
import { addNamedSatellitesWhenIdle } from './core/satelliteBodies.ts';
import { chipShown, SATELLITE_CHIPS, satelliteChipLayer } from './core/satelliteGroups.ts';
import type { Signal } from './core/signal.ts';
import { useSignal } from './core/useSignal.ts';
import { useSimulation } from './core/useSimulation.ts';
import { useStoreVersion } from './core/useStoreVersion.ts';
import { DETAIL_RELEASE_MS } from './scene/detailRelease.ts';
import { isShown, SMALL_MOON_LAYER, systemOf } from './scene/floatingOrigin.ts';
import { SolarSystemCanvas } from './scene/SolarSystemCanvas.tsx';
import { setFocusFraming, useViewStore } from './state/store.ts';
import {
  ALPHA_CEN_FRAMING_KM,
  ALPHA_CEN_MEMBERS,
  alphaCenEntries,
  alphaCenView,
  ensureAlphaCenBodies,
  type AlphaCenKey,
} from './core/alphaCenBodies.ts';
import {
  ensurePlanetarySystems,
  PLANETARY_SYSTEMS,
  registeredSystem,
  systemFramingKm,
  systemView,
} from './core/planetarySystems.ts';
import { ensureArchiveSystem } from './core/archiveSystems.ts';
import { archivePlanetId, CURATED_HOSTS } from './core/exoplanetArchive.ts';
import { addStarBody } from './core/starBodies.ts';
import { ensureBlackHoles } from './core/blackHoles.ts';
import { ensureSupernovaRemnants, remnantEarthView, remnantOf, remnantRadiusKm } from './core/supernovaRemnants.ts';
import { ensureNebulae, nebulaFraming } from './core/nebulae.ts';
import { ensureMessierObjects, messierFraming } from './core/messier.ts';
import { ensureNotableStars, notableStarFraming, notableStarOf } from './core/notableStars.ts';
import { markGroupMembers, stellarGroupOf } from './core/stellarGroups.ts';
import { MESSIER_MARK_KIND, NOTABLE_STAR_KIND } from './core/deepSky.ts';
import { regionOf } from './core/regions.ts';
import { ensureLagrangePoints } from './core/lagrange.ts';
import { ensureHeliosphereBodies } from './core/heliosphere.ts';
import { ensureMagnetosphereBodies } from './core/magnetosphere.ts';
import { ensureAuroraBodies } from './core/aurora.ts';
import { ensureMeteorShowers } from './core/meteorShowers.ts';
import { ensureInterstellarClouds } from './core/interstellarClouds.ts';
import { julianDayToDate, tdbToUtc } from './core/time.ts';
import { ensureLandingSites, landingSiteFraming, surfaceCraftFraming } from './core/landingSites.ts';
import { stationFraming } from './core/hailMary.ts';
import { placedFraming } from './core/fictionPlacement.ts';
import { FICTION_COLOR, FICTION_LAYER, fictionEntryOfBody, fictionTag, overlayOf } from './core/fiction.ts';
import { blackHoleFraming, ensureFictionStars } from './core/fictionBodies.ts';
import { ensurePulsarBody, pulsarFramingKm } from './core/pulsars.ts';
import { ensureSirius } from './core/siriusBodies.ts';
import { clusterFramingKm, ensureClusterBody } from './core/globularClusters.ts';
import {
  ensureGalaxyBody,
  ensureLocalGroupGiants,
  galaxyEarthView,
  galaxyFramingKm,
  galaxyOf,
} from './core/localGroup.ts';
import { ensureNamedVolumeGalaxies } from './core/localVolume.ts';
import {
  ensureStructureBodies,
  laniakeaGalaxy,
  structureEarthView,
  structureFramingKm,
  structureOf,
} from './core/laniakea.ts';
import { renderDemand } from './core/renderDemand.ts';
import { whenIdle } from './core/idle.ts';
import {
  ensureRecordHolders,
  recordHolderFramingKm,
  RECORD_HOLDER_LAYER,
  recordHolderEarthView,
  recordHolderOf,
} from './core/recordHolders.ts';
import { BodyPicker, goToAnyLevel, goToLevel, type AlphaCenNavigator, type PlanetSystemsNavigator } from './ui/BodyPicker.tsx';
import type { SystemPlace } from './core/systemSearch.ts';
import { CasedName } from './ui/casedName.tsx';
import { ScaleBar, type ScaleBarElements } from './ui/ScaleBar.tsx';
import {
  CENSUS_EDGE_COLOR,
  CENSUS_EDGE_LABEL,
  DISTANCE_RINGS_LY,
  ringLabel,
} from './scene/distanceRings.ts';
import { GALAXY_LABELS, isHomeName } from './scene/MilkyWay.tsx';
import { HORIZON_SCALE_RINGS } from './scene/HorizonScale.tsx';
import { InfoPanel } from './ui/InfoPanel.tsx';
import { LayersPanel } from './ui/LayersPanel.tsx';
import { LoadingLine } from './ui/LoadingLine.tsx';
import { LightingPanel } from './ui/LightingPanel.tsx';
import { Presence } from './ui/Presence.tsx';
import { ReadoutPanel } from './ui/ReadoutPanel.tsx';
import { SearchPanel } from './ui/SearchPanel.tsx';
import { TimeControls } from './ui/TimeControls.tsx';
import { Toolbar } from './ui/Toolbar.tsx';

// The About is a chunk of its own, a fifth of the code and none of it in the first view:
// fetched once the first view is up (below), or the first time it is opened if that is sooner.
const loadAboutPanel = () => import('./ui/AboutPanel.tsx');
const AboutPanel = lazy(() => loadAboutPanel().then((module) => ({ default: module.AboutPanel })));
// A body's description (descriptions/), read from its panel: its own chunk, as the About is.
const DescriptionView = lazy(() => import('./ui/DescriptionView.tsx').then((module) => ({ default: module.DescriptionView })));

// A supernova remnant is gone to from Earth's side of it, as its photographs show it, six of its
// radii out -- all of it in view: whichever way it is focused. A galaxy of the Local Group the
// same way, as its photographs show it, all of it in view (localGroup.ts).
setFocusFraming((id) => {
  // A record-holder from a billion light years on our side of it, looking out (recordHolders.ts).
  const holder = recordHolderOf(id);
  if (holder !== null) {
    return { km: recordHolderFramingKm(holder), view: recordHolderEarthView(holder) };
  }
  const structure = structureOf(id);
  if (structure !== null) {
    return { km: structureFramingKm(structure), view: structureEarthView(structure) };
  }
  const remnant = remnantOf(id);
  if (remnant !== null) {
    return { km: 6 * remnantRadiusKm(remnant), view: remnantEarthView(remnant) };
  }
  const nebula = nebulaFraming(id) ?? messierFraming(id) ?? notableStarFraming(id);
  if (nebula !== null) {
    return nebula;
  }
  // A landing site from straight above it, north up, the ground about it in view (landingSites.ts).
  const site = landingSiteFraming(id);
  if (site !== null) {
    return site;
  }
  // A rover or lander from above its horizon, never from under the ground (landingSites.ts).
  const onGround = surfaceCraftFraming(id);
  if (onGround !== null) {
    return onGround;
  }
  // A Death Star from its lit side, its star behind the camera (core/hailMary.ts Station).
  const station = stationFraming(id) ?? placedFraming(id) ?? blackHoleFraming(id);
  if (station !== null) {
    return station;
  }
  // A Lagrange point or a boundary's mark, from far enough to see what it is about (regions.ts).
  const region = regionOf(id);
  if (region !== null) {
    return { km: region.framingKm, view: null };
  }
  const galaxy = galaxyOf(id);
  return galaxy === null ? null : { km: galaxyFramingKm(galaxy), view: galaxyEarthView(galaxy) };
});

/**
 * Step 4 -- the interface.
 *
 * Layout follows NASA Eyes: breadcrumb top-left, time controls bottom-left, tool
 * rail on the right, panels sliding out beside it. Labels are HTML positioned by the
 * scene each frame rather than sprites, which keeps them crisp and clickable.
 *
 * This component re-renders when something it lays out changes -- the store arriving,
 * a layer, the focus -- and not with the clock. What shows a number that moves with time
 * is wrapped in `OnReadout`, which re-renders just that on the readout beat. See signal.ts
 * for what it cost when all of this re-rendered ten times a second.
 */

/**
 * The longest the named satellites wait for an idle moment, each slice of them, ms: they are
 * on screen within a few frames even while something keeps the page busy.
 */
const NAMED_SATELLITES_WAIT_MS = 250;

/** Which catalog `kind` values each layer switch controls. */
const LAYER_KINDS: Record<string, readonly string[]> = {
  // The black holes are always drawn, as another star is; their names go with the stars'.
  planets: ['planet', 'star', 'black-hole'],
  dwarfPlanets: ['dwarf-planet'],
  asteroids: ['asteroid'],
  // The comet dots (see CometField), and a comet made a body from search (cometBodies.ts).
  comets: ['comet'],
  moons: ['moon'],
  smallMoons: [SMALL_MOON_LAYER],
  spacecraft: ['spacecraft'],
  // The named satellites as bodies, the rest as dots (see SatelliteSwarm), each also
  // under its chip -- see visibleKinds.
  satellites: ['satellite'],
  // A pulsar gone to (pulsars.ts): its name goes with the markers it was chosen from.
  pulsars: ['neutron-star'],
  globularClusters: ['globular-cluster'],
  // The supernova remnants are bodies from the start (supernovaRemnants.ts): their names and
  // rings go with their layer.
  supernovaRemnants: ['supernova-remnant'],
  // The nebulae, bodies from the start (nebulae.ts), and the Messier objects drawn as nothing
  // else (messier.ts) and the notable stars (notableStars.ts), marks of their own: 'deep-sky'
  // for the label pass, and each layer's pseudo-kind (floatingOrigin.ts isShown).
  nebulae: ['nebula'],
  messier: ['deep-sky', MESSIER_MARK_KIND],
  notableStars: ['deep-sky', NOTABLE_STAR_KIND],
  // The four big galaxies are bodies from the start, a dwarf once gone to (localGroup.ts).
  localGroup: ['galaxy'],
  // The named clusters, superclusters, basins, voids and walls, bodies once loaded (laniakea.ts).
  laniakea: ['structure'],
  // The record-holders, structures by kind but this layer's (floatingOrigin.ts isShown); the
  // CMB's sphere is drawn by the same switch.
  observableUniverse: [RECORD_HOLDER_LAYER],
  // The regions (regions.ts): each layer its pseudo-kind, and 'region' with it for the label pass.
  lagrangePoints: ['region', 'lagrange-point'],
  heliosphere: ['region', 'heliosphere'],
  magnetosphere: ['region', 'magnetosphere'],
  aurora: ['region', 'aurora'],
  meteorShowers: ['region', 'meteor-shower'],
  // The interstellar clouds (interstellarClouds.ts), places made bodies as the regions are.
  interstellarClouds: ['region', 'interstellar-cloud'],
  landingSites: ['region', 'landing-site'],
  // The fictional worlds, planets and moons by kind but this layer's too (floatingOrigin.ts isShown).
  fiction: [FICTION_LAYER],
};

export function App() {
  const {
    store,
    stars,
    stars3d,
    starNames,
    belt,
    comets,
    names,
    satellites,
    satelliteNames,
    exoplanets,
    pulsars,
    globularClusters,
    localGroup,
    localVolume,
    laniakea,
    laniakeaNames,
    cosmicWeb,
    clock,
    error,
    readout,
  } = useSimulation();
  const [distanceMode, setDistanceMode] = useState<DistanceMode>('center');

  const focus = useViewStore((state) => state.focus);
  const selectedLevel = useViewStore((state) => state.selectedLevel);
  const setFocus = useViewStore((state) => state.setFocus);
  const requestFraming = useViewStore((state) => state.requestFraming);
  const layers = useViewStore((state) => state.layers);
  const lighting = useViewStore((state) => state.lighting);
  const openPanel = useViewStore((state) => state.openPanel);
  const setLayer = useViewStore((state) => state.setLayer);
  const beltTiers = useViewStore((state) => state.beltTiers);
  const beltFamilies = useViewStore((state) => state.beltFamilies);
  const basinChips = useViewStore((state) => state.basinChips);
  const satelliteChips = useViewStore((state) => state.satelliteChips);
  const inSolarSystem = useViewStore((state) => state.inSolarSystem);

  const labelElements = useRef<Map<BodyId, HTMLElement | null>>(new Map());
  const ringLabels = useRef<(HTMLElement | null)[]>([]);

  // Alpha Centauri on the breadcrumb (D3b): a star of it made a body when chosen, from the
  // star names, then focused -- framed from farther out when the system itself is asked for.
  const alphaCen = useMemo<AlphaCenNavigator | null>(() => {
    if (store === null || stars3d === null || starNames === null) {
      return null;
    }
    const names = Object.fromEntries(ALPHA_CEN_MEMBERS.map((member) => [member.key, member.shown])) as Record<
      AlphaCenKey,
      string
    >;
    return {
      names,
      go: (key, framingKm) => {
        // Its light is drawn by the 3D stars: asked for now, as search does.
        void stars3d.request();
        starNames
          .request()
          .then(async () => {
            const index = starNames.value;
            const entries = index === null ? null : alphaCenEntries(index.names);
            if (index === null || entries === null) {
              return;
            }
            const id = await addStarBody(store, stars3d, index, entries[key], useViewStore.getState().focus, true);
            // The system, not one star: framed from out of the pair's orbital plane.
            if (framingKm !== undefined) {
              requestFraming(framingKm, alphaCenView());
            }
            setFocus(id);
            renderDemand.request();
          })
          .catch((error: unknown) => {
            console.error(`Could not go to ${names[key]}`, error);
          });
      },
    };
  }, [stars3d, starNames, store, requestFraming, setFocus]);

  // The planetary systems on the breadcrumb (D4a): a system's star -- a body from the start,
  // made one now if it is not yet -- focused and framed with its planets' orbits.
  const planetSystems = useMemo<PlanetSystemsNavigator | null>(() => {
    if (store === null || stars3d === null || starNames === null) {
      return null;
    }
    return {
      go: (key) => {
        // One of the Archive's, gone to before: its star is a body already.
        const archived = registeredSystem(key);
        if (archived !== null) {
          requestFraming(systemFramingKm(archived.system), systemView(archived.system, archived.host));
          setFocus(archived.host);
          renderDemand.request();
          return;
        }
        const system = PLANETARY_SYSTEMS.find((candidate) => candidate.key === key);
        if (system === undefined) {
          return;
        }
        void stars3d.request();
        starNames
          .request()
          .then(async () => {
            const index = starNames.value;
            if (index === null) {
              return;
            }
            const host = (await ensurePlanetarySystems(store, stars3d, index, useViewStore.getState().focus)).get(key);
            if (host === undefined) {
              return;
            }
            requestFraming(systemFramingKm(system), systemView(system, host));
            setFocus(host);
            renderDemand.request();
          })
          .catch((error: unknown) => {
            console.error(`Could not go to ${system.name}`, error);
          });
      },
    };
  }, [stars3d, starNames, store, requestFraming, setFocus]);

  // The NASA Exoplanet Archive's systems (D4b): a host clicked on the map, or found by
  // search, made a body with its planets about it (archiveSystems.ts) and framed as a
  // system -- or, with `planet`, that planet gone to. A host whose system is drawn from its
  // papers goes to that system instead (CURATED_HOSTS).
  const goToArchive = useCallback(
    (host: number, planet: number | null = null): void => {
      if (store === null) {
        return;
      }
      exoplanets
        .request()
        .then(async () => {
          const archive = exoplanets.value;
          if (archive === null) {
            return;
          }
          const curated = CURATED_HOSTS[archive.catalog.hosts.name[host]!];
          if (curated !== undefined) {
            if (curated === 'alpha-centauri') {
              alphaCen?.go('Proxima');
            } else {
              planetSystems?.go(curated);
            }
            return;
          }
          // Its light is drawn by the 3D stars, where it is one: asked for now.
          void stars3d?.request();
          const made = await ensureArchiveSystem(store, archive, host, stars3d, useViewStore.getState().focus);
          if (made === null) {
            return;
          }
          const planetId = planet === null ? null : archivePlanetId(planet);
          if (planetId !== null && made.system.planets.some((candidate) => candidate.id === planetId)) {
            setFocus(planetId);
          } else {
            requestFraming(systemFramingKm(made.system), systemView(made.system, made.host));
            setFocus(made.host);
          }
          renderDemand.request();
        })
        .catch((error: unknown) => {
          console.error('Could not go to that planetary system', error);
        });
    },
    [store, exoplanets, stars3d, alphaCen, planetSystems, requestFraming, setFocus],
  );

  // A star system or a breadcrumb level found by search (core/systemSearch.ts): framed whole, as
  // its breadcrumb entry frames it -- the Solar System as its level, Alpha Centauri from out of the
  // pair's plane, the Milky Way as its crumb does.
  const goToSystem = useCallback(
    (place: SystemPlace): void => {
      if (place.kind === 'solar-system') {
        goToLevel('solar-system', setFocus);
      } else if (place.kind === 'alpha-centauri') {
        alphaCen?.go('A', ALPHA_CEN_FRAMING_KM);
      } else if (place.kind === 'level') {
        // A breadcrumb level, as its crumb goes (BodyPicker.tsx goToAnyLevel).
        if (store !== null) goToAnyLevel(place.level, store, { localVolume, laniakea }, setFocus);
      } else {
        planetSystems?.go(place.key);
      }
    },
    [alphaCen, planetSystems, setFocus, store, localVolume, laniakea],
  );

  // A pulsar clicked on the map or found by search (D6a): made a neutron star of its real
  // size (pulsars.ts) and framed whole.
  const goToPulsar = useCallback(
    (k: number): void => {
      if (store === null) {
        return;
      }
      pulsars
        .request()
        .then(() => {
          const archive = pulsars.value;
          if (archive === null) {
            return;
          }
          const id = ensurePulsarBody(store, archive, k);
          requestFraming(pulsarFramingKm(store.body(id).radiusEquatorialKm));
          setFocus(id);
          renderDemand.request();
        })
        .catch((error: unknown) => {
          console.error('Could not go to that pulsar', error);
        });
    },
    [store, pulsars, requestFraming, setFocus],
  );

  // A globular cluster clicked on the map or found by search (D6d): made a place and framed
  // from four half-light radii out (globularClusters.ts).
  const goToCluster = useCallback(
    (k: number): void => {
      if (store === null) {
        return;
      }
      globularClusters
        .request()
        .then(() => {
          const archive = globularClusters.value;
          if (archive === null) {
            return;
          }
          const id = ensureClusterBody(store, archive, k);
          requestFraming(clusterFramingKm(archive.catalog, k));
          setFocus(id);
          renderDemand.request();
        })
        .catch((error: unknown) => {
          console.error('Could not go to that cluster', error);
        });
    },
    [store, globularClusters, requestFraming, setFocus],
  );

  // A galaxy of the Local Group clicked or found by search (G1): made a place, and framed from
  // Earth's side by its focus framing above.
  const goToGalaxy = useCallback(
    (k: number): void => {
      if (store === null) {
        return;
      }
      localGroup
        .request()
        .then(() => {
          const galaxy = localGroup.value?.galaxies[k];
          if (galaxy === undefined) {
            return;
          }
          setFocus(ensureGalaxyBody(store, galaxy));
          renderDemand.request();
        })
        .catch((error: unknown) => {
          console.error('Could not go to that galaxy', error);
        });
    },
    [store, localGroup, setFocus],
  );

  // A galaxy beyond the Local Group (G2), its mark clicked or found by search: the same.
  const goToVolumeGalaxy = useCallback(
    (k: number): void => {
      if (store === null) {
        return;
      }
      localVolume
        .request()
        .then(() => {
          const galaxy = localVolume.value?.galaxies[k];
          if (galaxy === undefined) {
            return;
          }
          setFocus(ensureGalaxyBody(store, galaxy));
          renderDemand.request();
        })
        .catch((error: unknown) => {
          console.error('Could not go to that galaxy', error);
        });
    },
    [store, localVolume, setFocus],
  );

  // A galaxy of Laniakea's catalogue (G3), its mark clicked or found by search: made a body
  // with its names, which come with the first one gone to.
  const goToLaniakeaGalaxy = useCallback(
    (k: number): void => {
      if (store === null) {
        return;
      }
      Promise.all([laniakea.request(), laniakeaNames.request()])
        .then(() => {
          const catalogue = laniakea.value;
          if (catalogue === null || k < 0 || k >= catalogue.count) {
            return;
          }
          const names = laniakeaNames.value;
          const galaxy = laniakeaGalaxy(catalogue, k, names?.names.name[k] ?? `Galaxy ${k}`, names?.others.get(k) ?? []);
          setFocus(ensureGalaxyBody(store, galaxy));
          renderDemand.request();
        })
        .catch((error: unknown) => {
          console.error('Could not go to that galaxy', error);
        });
    },
    [store, laniakea, laniakeaNames, setFocus],
  );

  // The named structures are bodies once the catalogue arrives: named and marked on the sky.
  const laniakeaCatalogue = useSyncExternalStore(laniakea.subscribe, () => laniakea.value);
  useEffect(() => {
    if (store !== null && laniakeaCatalogue !== null) {
      ensureStructureBodies(store, laniakeaCatalogue.info.landmarks);
      renderDemand.request();
    }
  }, [store, laniakeaCatalogue]);

  // The brightest beyond the Local Group are bodies once they arrive: named on the sky and
  // listed, as the four big ones of the Local Group are (localVolume.ts NAMED_V).
  const volumeArchive = useSyncExternalStore(localVolume.subscribe, () => localVolume.value);
  useEffect(() => {
    if (store !== null && volumeArchive !== null) {
      ensureNamedVolumeGalaxies(store, volumeArchive);
      renderDemand.request();
    }
  }, [store, volumeArchive]);

  // The black holes, and the stars about them, are bodies from the start: nothing to fetch,
  // every number is in blackHoles.ts.
  useEffect(() => {
    if (store !== null) {
      ensureBlackHoles(store);
      ensureSupernovaRemnants(store);
      ensureNebulae(store);
      ensureMessierObjects(store);
      ensureNotableStars(store);
      ensureLocalGroupGiants(store);
      // The Lagrange points, the heliosphere's marks and the magnetosphere's: computed, no data.
      ensureLagrangePoints(store);
      ensureHeliosphereBodies(store);
      ensureMagnetosphereBodies(store);
      // The auroral ovals' marks, and where Earth crosses each meteor shower: no data to wait for.
      ensureAuroraBodies(store, tdbToUtc);
      ensureMeteorShowers(store);
      ensureInterstellarClouds(store);
      // The landing sites on the Moon and Mars: published coordinates, turned with the ground.
      ensureLandingSites(store, () => clock.tdbJulianDay);
      renderDemand.request();
      // The record-holders, billions of light years off, are drawn only from far out: placed once
      // the first view is up -- their redshifts' integrals were a tenth of a second before it.
      const cancelHolders = whenIdle(() => {
        ensureRecordHolders(store);
        renderDemand.request();
      });
      // The About's chunk, so that opening it is not a wait: in a later idle moment still.
      const cancelAbout = whenIdle(() => void loadAboutPanel().catch(() => undefined), 10_000);
      return () => {
        cancelHolders();
        cancelAbout();
      };
    }
    return undefined;
  }, [store, clock]);

  // Alpha Centauri's three are bodies from the start, pinned: named on the sky from
  // anywhere, and a click on a name goes there, as for the planets (alphaCenBodies.ts).
  // So are the planetary systems' stars, with their planets (planetarySystems.ts).
  useEffect(() => {
    if (store === null || stars3d === null || starNames === null) {
      return;
    }
    let cancelled = false;
    starNames
      .request()
      .then(async () => {
        const index = starNames.value;
        if (cancelled || index === null) {
          return;
        }
        await ensureAlphaCenBodies(store, stars3d, index, useViewStore.getState().focus);
        await ensurePlanetarySystems(store, stars3d, index, useViewStore.getState().focus);
        // And Sirius A and its white dwarf (sirius.ts).
        await ensureSirius(store, stars3d, index, useViewStore.getState().focus);
        renderDemand.request();
      })
      .catch((error: unknown) => {
        console.error('Could not place Alpha Centauri', error);
      });
    return () => {
      cancelled = true;
    };
  }, [store, stars3d, starNames]);

  // With the Fiction layer on, the stars fiction is anchored to by catalogue are bodies too --
  // 40 Eridani A and its two companions, for Erid and Vulcan -- so the layer can place its worlds
  // about them (core/fictionBodies.ts ensureFictionStars). Off, nothing is asked for.
  const fictionOn = layers.fiction;
  useEffect(() => {
    if (!fictionOn || store === null || stars3d === null || starNames === null) {
      return;
    }
    let cancelled = false;
    // Their light is drawn by the 3D stars: asked for now, as search does.
    void stars3d.request();
    starNames
      .request()
      .then(async () => {
        const index = starNames.value;
        if (cancelled || index === null) {
          return;
        }
        await ensureFictionStars(store, stars3d, index, useViewStore.getState().focus);
        renderDemand.request();
      })
      .catch((error: unknown) => {
        console.error('Could not place the stars of fiction', error);
      });
    return () => {
      cancelled = true;
    };
  }, [fictionOn, store, stars3d, starNames]);

  // A star group gone to -- the Hyades, the Ursa Major moving group -- has its named members
  // made star bodies: marked and named on screen (stellarGroups.ts).
  useEffect(() => {
    const group = stellarGroupOf(notableStarOf(focus)?.key ?? null);
    if (store === null || stars3d === null || starNames === null || group === null) {
      return;
    }
    let cancelled = false;
    // Their light is drawn by the 3D stars: asked for now, as search does.
    void stars3d.request();
    starNames
      .request()
      .then(async () => {
        const index = starNames.value;
        if (cancelled || index === null) {
          return;
        }
        await markGroupMembers(store, stars3d, index, group, focus);
        renderDemand.request();
      })
      .catch((error: unknown) => {
        console.error(`Could not mark the members of ${group.key}`, error);
      });
    return () => {
      cancelled = true;
    };
  }, [store, stars3d, starNames, focus]);
  const galaxyLabels = useRef<(HTMLElement | null)[]>([]);
  const horizonScaleLabels = useRef<(HTMLElement | null)[]>([]);
  const cmbLabel = useRef<HTMLElement | null>(null);
  const scaleBar = useRef<ScaleBarElements | null>(null);

  // The breadcrumb's list names the record-holders from the start, before the idle moment that
  // makes them bodies (above): one chosen before then is made one first.
  const focusFromPicker = useCallback(
    (id: BodyId): void => {
      if (store !== null) ensureRecordHolders(store);
      setFocus(id);
    },
    [store, setFocus],
  );

  // The Sun is a 'star' but rides along with the Planets switch: nobody expects to
  // turn off the Sun separately, and NASA Eyes does not offer that either.
  // From inside the Solar System the nebulae and remnants are not drawn (inSolarSystem.ts),
  // names and marks with them -- unless one is the focus, flown to from home.
  const focusKind = store === null ? null : store.body(focus).kind;
  const galacticHidden = inSolarSystem && focusKind !== 'nebula' && focusKind !== 'supernova-remnant';
  // The same set as long as the same kinds are in it: a switch that changes no kind -- the orbits,
  // the icons, the Milky Way -- leaves every body list worked out from it (the scene's, the
  // labels', what is on screen) as it was, instead of each worked out again over every body.
  const lastKinds = useRef<ReadonlySet<string>>(new Set());
  const visibleKinds = useMemo(() => {
    const kinds = new Set<string>();
    for (const [layerId, kindList] of Object.entries(LAYER_KINDS)) {
      if (galacticHidden && (layerId === 'nebulae' || layerId === 'supernovaRemnants')) continue;
      if (layers[layerId as keyof typeof layers]) {
        for (const kind of kindList) {
          kinds.add(kind);
        }
      }
    }
    // The satellites' chips, as kinds of their own: a named satellite is shown only while
    // its chip is on, as its group's dots are (see isShown).
    SATELLITE_CHIPS.forEach((_, index) => {
      if (chipShown(satelliteChips, index)) {
        kinds.add(satelliteChipLayer(index));
      }
    });
    const last = lastKinds.current;
    if (kinds.size === last.size && [...kinds].every((kind) => last.has(kind))) {
      return last;
    }
    lastKinds.current = kinds;
    return kinds;
  }, [layers, satelliteChips, galacticHidden]);

  // A planet's small moons are fetched when its system is entered -- the planet, one of
  // its moons or a craft about it in focus -- and not a moment before. The labels below
  // list every body, so the app redraws when they arrive.
  const version = useStoreVersion(store);
  useEffect(() => {
    // Nothing is fetched while the Small Moons layer is off.
    if (store !== null && visibleKinds.has('moon') && visibleKinds.has(SMALL_MOON_LAYER)) {
      void store.loadSmallMoons(systemOf(store, focus));
    }
  }, [store, focus, visibleKinds]);

  // The belt likewise: asked for once the ephemerides are in -- never in the way of the
  // first view -- and only if the Asteroids layer is on, as many tiers as the viewer chose.
  // Switched off, its GPU copies go at once (see AsteroidBelt) and every tier past the
  // first half a minute later, as a body's maps do once it has been small that long: up to
  // 54 MB is not worth holding for a layer nobody is looking at, and a quick look without
  // it should not cost the download again. The first tier, 3 MB, is kept.
  useEffect(() => {
    if (store === null) {
      return;
    }
    if (visibleKinds.has('asteroid')) {
      void belt.request(beltTiers);
      return;
    }
    const timer = setTimeout(() => belt.release(1), DETAIL_RELEASE_MS);
    return () => clearTimeout(timer);
  }, [store, belt, visibleKinds, beltTiers]);

  // The comets likewise, once, 150 KB, the first time their layer is on.
  useEffect(() => {
    if (store !== null && visibleKinds.has('comet')) {
      void comets.request();
    }
  }, [store, comets, visibleKinds]);

  // And the satellites, once, the first time their layer is on -- or search asks. The named
  // ones become bodies as soon as the page is idle after they arrive, a few at a time and
  // added together (see satelliteBodies.ts addNamedSatellitesWhenIdle): not in the task the
  // data came in, which builds the swarm and draws the app again already.
  useEffect(() => {
    if (store !== null && visibleKinds.has('satellite')) {
      void satellites.request();
    }
  }, [store, satellites, visibleKinds]);
  const satelliteData = useSyncExternalStore(satellites.subscribe, () => satellites.value);
  useEffect(() => {
    if (store === null || satelliteData === null) {
      return undefined;
    }
    return addNamedSatellitesWhenIdle(store, satelliteData, (work) => whenIdle(work, NAMED_SATELLITES_WAIT_MS));
  }, [store, satelliteData]);

  // Switching a layer off while standing on one of its bodies would leave the camera
  // orbiting something that is no longer drawn. Step back to what it orbits.
  useEffect(() => {
    if (store === null) {
      return;
    }
    const body = store.body(focus);
    if (!isShown(body, visibleKinds) && (body.parent !== null || body.kind === 'spacecraft')) {
      setFocus(body.parent ?? 'sun');
    }
  }, [store, focus, visibleKinds, setFocus]);

  // A spacecraft can also stop existing under the camera: run the clock back past its
  // launch, or forward past the end of its trajectory, and it has no position at all --
  // and neither, measured from it, does anything else. So it steps back too, to what it
  // flies with.
  //
  // Checked on the readout beat, as it was when this whole component re-rendered on it,
  // but by listening rather than re-rendering: asking the question draws nothing.
  useEffect(() => {
    if (store === null) {
      return;
    }
    // Chosen just now, a craft or site that is not there at the clock's instant is not stepped
    // back from: the clock is taken to the nearest moment it is -- Cassini's last day at Saturn,
    // Artemis II's flight, a landing -- and paused there, so choosing it shows it (Maxi,
    // 2026-11-21: "fijate todos los que sean así porque no los puedo ver"). Only once the clock
    // then runs past its span does the camera step back, as before.
    let fresh = true;
    const check = (): void => {
      const body = store.body(focus);
      const chosenNow = fresh;
      fresh = false;
      // And a famous comet on an open orbit: with no ellipse to carry it on, it is not placed
      // outside its table either (see the elements in ephemerisStore.ts).
      // And a satellite outside the days its elements are good for (see satelliteBodies.ts).
      // And a landing site before its landing (landingSites.ts): the only regions with a span.
      const unplaceable =
        body.kind === 'spacecraft' ||
        body.kind === 'satellite' ||
        (body.kind === 'region' && store.coverage(focus) !== null) ||
        (body.kind === 'comet' && !store.isPropagatedBody(focus) && store.elementsFor(focus) === null);
      if (unplaceable && !store.isCoveredAt(focus, clock.tdbJulianDay)) {
        const span = store.coverage(focus);
        if (chosenNow && span !== null) {
          // A day inside the span, so a craft whose path ends at an impact or a plunge is seen
          // just before it; a tenth of the span for a short one.
          const margin = Math.min(1, (span.stopJd - span.startJd) / 10);
          const target = clock.tdbJulianDay > span.stopJd ? span.stopJd - margin : span.startJd + margin;
          clock.setDate(julianDayToDate(tdbToUtc(target)));
          clock.pause();
          return;
        }
        setFocus(body.parent ?? 'sun');
      }
    };
    check();
    return readout.subscribe(check);
  }, [store, focus, clock, readout, setFocus]);

  // What is on screen, for the exactness flag: worked out when that changes, rather than
  // on every beat of the readout that shows it.
  const shownIds = useMemo(
    () =>
      store === null
        ? []
        : (void version,
          store.bodies.filter((body) => isShown(body, visibleKinds)).map((body) => body.id)),
    [store, visibleKinds, version],
  );

  if (error !== null) {
    return (
      <Centered>
        <p style={{ color: '#e06c5a', maxWidth: '32rem', textAlign: 'center' }}>{error}</p>
        <p style={{ color: '#6a6a6a', fontSize: '0.8rem' }}>
          Run <code>pnpm fetch:data</code> to generate the ephemerides and the sky.
        </p>
      </Centered>
    );
  }

  if (store === null || stars === null) {
    return (
      <Centered>
        <p style={{ letterSpacing: '0.2em', color: '#6a6a6a' }}>LOADING EPHEMERIDES</p>
      </Centered>
    );
  }

  const uiVisible = layers.userInterface;

  return (
    // Clipped, not hidden: names of bodies off the screen are placed past its edge (LabelProjector),
    // and a hidden overflow is still a scroll container -- focusing one scrolled the whole app aside.
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'clip' }}>
      <SolarSystemCanvas
        store={store}
        stars={stars}
        stars3d={stars3d}
        showStarMap={layers.starMap}
        belt={belt}
        beltFamilies={beltFamilies}
        comets={comets}
        satellites={satellites}
        satelliteChips={satelliteChips}
        clock={clock}
        focus={focus}
        showOrbits={layers.orbits}
        showTrails={layers.trails}
        showIcons={layers.icons}
        showLabels={layers.labels && uiVisible}
        lighting={lighting}
        visibleKinds={visibleKinds}
        labelElements={labelElements}
        showDistanceRings={layers.distanceRings}
        ringLabels={ringLabels}
        showMilkyWay={layers.milkyWay}
        showNuclearCluster={layers.nuclearCluster}
        galaxyLabels={galaxyLabels}
        horizonScaleLabels={horizonScaleLabels}
        showObservableUniverse={layers.observableUniverse}
        cmbLabel={cmbLabel}
        scaleBar={scaleBar}
        exoplanets={exoplanets}
        showExoplanetHosts={layers.exoplanetHosts}
        onPickHost={goToArchive}
        pulsars={pulsars}
        showPulsars={layers.pulsars}
        onPickPulsar={goToPulsar}
        globularClusters={globularClusters}
        showGlobularClusters={layers.globularClusters}
        onPickCluster={goToCluster}
        showSupernovaRemnants={layers.supernovaRemnants && !galacticHidden}
        localGroup={localGroup}
        showLocalGroup={layers.localGroup}
        onPickGalaxy={goToGalaxy}
        localVolume={localVolume}
        onPickVolumeGalaxy={goToVolumeGalaxy}
        laniakea={laniakea}
        laniakeaNames={laniakeaNames}
        showLaniakea={layers.laniakea}
        showBasins={layers.basins}
        basinChips={basinChips}
        showFlowLines={layers.flowLines}
        onPickLaniakeaGalaxy={goToLaniakeaGalaxy}
        cosmicWeb={cosmicWeb}
        showSdssGalaxies={layers.sdssGalaxies}
        showFilaments={layers.filaments}
        galaxyFeatures={{
          nebulae: layers.nebulae && !galacticHidden,
          stellarStreams: layers.stellarStreams,
          galacticBubbles: layers.galacticBubbles,
          localInterstellar: layers.localInterstellar,
          localStructure: layers.localStructure,
          interstellarClouds: layers.interstellarClouds,
          galacticOrbit: layers.galacticOrbit,
          labels: layers.labels && uiVisible,
          icons: layers.icons,
        }}
      />

      {(layers.distanceRings || layers.starMap) && layers.labels && uiVisible && (
        <RingLabels elements={ringLabels} />
      )}
      {layers.milkyWay && layers.labels && uiVisible && <GalaxyLabels elements={galaxyLabels} />}
      {layers.labels && uiVisible && <HorizonScaleLabels elements={horizonScaleLabels} />}
      {layers.labels && uiVisible && (
        <div style={LABEL_LAYER_STYLE}>
          <span className="tracks-scene" ref={(element) => void (cmbLabel.current = element)} style={RING_LABEL_STYLE}>
            Cosmic microwave background
          </span>
        </div>
      )}

      <LabelLayer
        store={store}
        version={version}
        focus={focus}
        onFocus={setFocus}
        elements={labelElements}
        fictionOn={layers.fiction}
      />

      {uiVisible && (
        <>
          {/* Top-left: where you are, and the list of everywhere else. */}
          <BodyPicker
            store={store}
            focus={focus}
            selectedLevel={selectedLevel}
            onFocus={focusFromPicker}
            visibleKinds={visibleKinds}
            clock={clock}
            readout={readout}
            alphaCen={alphaCen}
            planetSystems={planetSystems}
            localVolume={localVolume}
            onVolumeGalaxy={goToVolumeGalaxy}
            laniakea={laniakea}
            onLaniakeaGalaxy={goToLaniakeaGalaxy}
          />

          {/* Bottom-left: time. */}
          <div style={{ position: 'absolute', bottom: '1.25rem', left: '1.25rem' }}>
            <OnReadout signal={readout}>
              {(tick) => (
                <TimeControls
                  clock={clock}
                  // Exact for what is on screen. The moons' window is two years and the
                  // planets' twenty, so the answer depends on whether the moons are shown.
                  exact={store.isExactAt(clock.tdbJulianDay, shownIds)}
                  tick={tick}
                />
              )}
            </OnReadout>
          </div>

          <Toolbar />

          {/* Bottom-right: how long a length on screen is, at the focus. */}
          <ScaleBar elements={scaleBar} focusName={store.body(focus).name} />
          {/* Above it, while a layer further out is still coming. */}
          <LoadingLine />

          {/* Each panel stays mounted for its closing animation; see Presence.tsx. */}
          <Presence show={openPanel === 'body'}>
            <OnReadout signal={readout}>
              {(tick) => (
                <InfoPanel
                  store={store}
                  jd={clock.tdbJulianDay}
                  distanceMode={distanceMode}
                  tick={tick}
                  stars3d={stars3d}
                />
              )}
            </OnReadout>
          </Presence>
          <Presence show={openPanel === 'search'}>
            <SearchPanel
              store={store}
              clock={clock}
              focus={focus}
              belt={belt}
              names={names}
              comets={comets}
              satellites={satellites}
              satelliteNames={satelliteNames}
              stars3d={stars3d}
              starNames={starNames}
              exoplanets={exoplanets}
              onArchive={goToArchive}
              pulsars={pulsars}
              onPulsar={goToPulsar}
              globularClusters={globularClusters}
              onCluster={goToCluster}
              localGroup={localGroup}
              onGalaxy={goToGalaxy}
              localVolume={localVolume}
              onVolumeGalaxy={goToVolumeGalaxy}
              laniakea={laniakea}
              laniakeaNames={laniakeaNames}
              onLaniakeaGalaxy={goToLaniakeaGalaxy}
              onSystem={goToSystem}
            />
          </Presence>
          <Presence show={openPanel === 'layers'}>
            <LayersPanel belt={belt} satellites={satellites} />
          </Presence>
          <Presence show={openPanel === 'lighting'}>
            <LightingPanel />
          </Presence>
          <Presence show={openPanel === 'readout'}>
            <OnReadout signal={readout}>
              {(tick) => (
                <ReadoutPanel
                  store={store}
                  jd={clock.tdbJulianDay}
                  distanceMode={distanceMode}
                  onDistanceMode={setDistanceMode}
                  visibleKinds={visibleKinds}
                  tick={tick}
                />
              )}
            </OnReadout>
          </Presence>
        </>
      )}

      <Presence show={openPanel === 'description'}>
        <Suspense fallback={null}>
          <DescriptionView store={store} />
        </Suspense>
      </Presence>

      <Presence show={openPanel === 'about'}>
        <Suspense fallback={null}>
          <AboutPanel
            store={store}
            stars={stars}
            belt={belt}
            comets={comets}
            satellites={satellites}
            stars3d={stars3d}
            exoplanets={exoplanets}
            pulsars={pulsars}
            globularClusters={globularClusters}
          />
        </Suspense>
      </Presence>

      {/* The only way back once the interface is switched off. */}
      {!uiVisible && (
        <button
          type="button"
          onClick={() => setLayer('userInterface', true)}
          style={{
            position: 'absolute',
            bottom: '1rem',
            right: '1rem',
            background: 'rgba(14,14,17,0.85)',
            border: '1px solid #2a2a2a',
            borderRadius: '0.3rem',
            color: '#6a6a6a',
            fontFamily: 'inherit',
            fontSize: '0.66rem',
            letterSpacing: '0.12em',
            padding: '0.3rem 0.6rem',
            cursor: 'pointer',
          }}
        >
          SHOW INTERFACE
        </button>
      )}
    </div>
  );
}

/**
 * Re-renders what it wraps on every beat of `signal`, and nothing around it.
 *
 * A function child rather than a hook in each panel, so the panels keep taking `jd` and
 * `tick` as props and need not know where the beat comes from.
 */
function OnReadout({
  signal,
  children,
}: {
  signal: Signal;
  children: (tick: number) => React.ReactNode;
}) {
  const tick = useSignal(signal);
  return <>{children(tick)}</>;
}

/**
 * The body names, laid over the canvas. The scene writes transforms into these nodes every
 * frame; React only creates them, and recolours one when the focus moves.
 *
 * They used to be written inline in `App`, which re-rendered ten times a second: five
 * hundred buttons, each with a new style object and a new ref callback -- and React
 * answers a new ref callback by calling the old one with null and the new one with the
 * element, so every label was taken out of the scene's map and put back, ten times a
 * second, to change nothing. Memoised here, with one ref callback per body kept for good
 * and two shared style objects, a focus change re-renders the two labels whose colour it
 * changes, and no ref is called again.
 */
const LabelLayer = memo(function LabelLayer({
  store,
  version,
  focus,
  onFocus,
  elements,
  fictionOn,
}: {
  store: EphemerisStore;
  /** The store's version: the list grows when a planet's small moons arrive. */
  version: number;
  focus: BodyId;
  onFocus: (id: BodyId) => void;
  elements: RefObject<Map<BodyId, HTMLElement | null>>;
  /** The Fiction layer: a real body a fiction is drawn over names it too while it is on. */
  fictionOn: boolean;
}) {
  void version;
  const refs = useMemo(
    () => new Map<BodyId, (element: HTMLElement | null) => void>(),
    [elements],
  );
  const refFor = (id: BodyId): ((element: HTMLElement | null) => void) => {
    let ref = refs.get(id);
    if (ref === undefined) {
      ref = (element) => {
        elements.current.set(id, element);
      };
      refs.set(id, ref);
    }
    return ref;
  };

  return (
    <div style={LABEL_LAYER_STYLE}>
      {store.bodies.map((body) => (
        <BodyLabel
          key={body.id}
          body={body}
          overlay={fictionOn ? (overlayOf(body.id)?.name ?? null) : null}
          focused={body.id === focus}
          elementRef={refFor(body.id)}
          onFocus={onFocus}
        />
      ))}
    </div>
  );
});

/**
 * The distance rings' names, laid over the canvas as the bodies' are; DistanceRings moves
 * them. Quieter than a body's name, because a ring is a ruler and not a thing.
 */
function RingLabels({ elements }: { elements: RefObject<(HTMLElement | null)[]> }) {
  return (
    <div style={LABEL_LAYER_STYLE}>
      {DISTANCE_RINGS_LY.map((lightYears, index) => (
        <span
          key={lightYears}
          className="tracks-scene"
          ref={(element) => {
            elements.current[index] = element;
          }}
          style={RING_LABEL_STYLE}
        >
          {ringLabel(lightYears)}
        </span>
      ))}
      {/* The census edge, last: see distanceRings.ts. Shown by the Star Map layer. */}
      <span
        className="tracks-scene"
        ref={(element) => {
          elements.current[DISTANCE_RINGS_LY.length] = element;
        }}
        style={CENSUS_LABEL_STYLE}
      >
        {CENSUS_EDGE_LABEL}
      </span>
    </div>
  );
}

/**
 * The Milky Way model's names -- the Galactic Centre and the arms -- laid over the canvas;
 * MilkyWay moves them. In the rulers' quiet style, and in italics: they name parts of a
 * model, not bodies.
 */
function GalaxyLabels({ elements }: { elements: RefObject<(HTMLElement | null)[]> }) {
  return (
    <div style={LABEL_LAYER_STYLE}>
      {GALAXY_LABELS.map((name, index) => (
        <span
          key={name}
          className="tracks-scene"
          ref={(element) => {
            elements.current[index] = element;
          }}
          style={GALAXY_LABEL_STYLE}
          // The centre's name, when it is home's from afar, takes the camera home (MilkyWay.tsx
          // isHomeName); the layer is not clickable, so only that name ever takes the pointer.
          onClick={
            index === 0
              ? (event) => {
                  if (isHomeName(event.currentTarget.textContent)) useViewStore.getState().setFocus('sun');
                }
              : undefined
          }
        >
          {name}
        </span>
      ))}
    </div>
  );
}

/**
 * The names of the orbits laid over Sgr A* for scale (HorizonScale): in the rulers' quiet
 * style, since they are rulers.
 */
function HorizonScaleLabels({ elements }: { elements: RefObject<(HTMLElement | null)[]> }) {
  return (
    <div style={LABEL_LAYER_STYLE}>
      {HORIZON_SCALE_RINGS.map((ring, index) => (
        <span
          key={ring.label}
          className="tracks-scene"
          ref={(element) => {
            elements.current[index] = element;
          }}
          style={RING_LABEL_STYLE}
        >
          {ring.label}
        </span>
      ))}
    </div>
  );
}

const BodyLabel = memo(function BodyLabel({
  body,
  overlay,
  focused,
  elementRef,
  onFocus,
}: {
  body: BodyDefinition;
  /** The fiction drawn over this real body, named after its own name: "Tau Ceti e · Adrian". */
  overlay: string | null;
  focused: boolean;
  elementRef: (element: HTMLElement | null) => void;
  onFocus: (id: BodyId) => void;
}) {
  // A fictional thing says so on its name, wherever it is (core/fiction.ts).
  const fiction = fictionEntryOfBody(body.id);
  return (
    <button
      type="button"
      // The frame loop writes this element's transform sixty times a second, so the
      // stylesheet must keep its hands off that property. See index.css.
      className="tracks-scene"
      ref={elementRef}
      onClick={() => onFocus(body.id)}
      style={focused ? FOCUSED_LABEL_STYLE : LABEL_STYLE}
    >
      <span data-label-name=""><CasedName name={body.name} /></span>
      {fiction !== null && <span style={FICTION_TAG_STYLE}>{fictionTag(fiction)}</span>}
      {overlay !== null && (
        <span>
          {' · '}
          {overlay}
          <span style={FICTION_TAG_STYLE}>FICTION</span>
        </span>
      )}
      {/* Shown instead of the name when the label stands for more than its body: a whole
          star system seen from afar, or Alpha Centauri's pair (LabelProjector). */}
      <span data-label-alt="" style={{ display: 'none' }} />
    </button>
  );
});

const LABEL_LAYER_STYLE: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
};

/**
 * A label's look. `display` starts as none and belongs to the frame loop from then on.
 * It is the same in both objects, so React -- which writes only what differs between the
 * old style and the new -- never puts it back when the focus moves.
 */
const LABEL_STYLE: React.CSSProperties = {
  position: 'absolute',
  top: 0,
  left: 0,
  display: 'none',
  background: 'transparent',
  border: 'none',
  padding: '0.15rem 0.2rem',
  margin: 0,
  color: '#c0c0c0',
  fontFamily: 'inherit',
  fontSize: '0.72rem',
  letterSpacing: '0.16em',
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  pointerEvents: 'auto',
  textShadow: '0 0 6px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,1)',
};

const FOCUSED_LABEL_STYLE: React.CSSProperties = { ...LABEL_STYLE, color: '#ffffff' };

/** The FICTION beside a fictional thing's name: small, in fiction's colour. */
const FICTION_TAG_STYLE: React.CSSProperties = {
  marginLeft: '0.45em',
  color: FICTION_COLOR,
  fontSize: '0.56rem',
  letterSpacing: '0.14em',
};

const RING_LABEL_STYLE: React.CSSProperties = {
  position: 'absolute',
  top: 0,
  left: 0,
  display: 'none',
  color: '#8a96a3',
  fontSize: '0.64rem',
  letterSpacing: '0.12em',
  whiteSpace: 'nowrap',
  pointerEvents: 'none',
  textShadow: '0 0 6px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,1)',
};

const CENSUS_LABEL_STYLE: React.CSSProperties = { ...RING_LABEL_STYLE, color: CENSUS_EDGE_COLOR };

const GALAXY_LABEL_STYLE: React.CSSProperties = {
  ...RING_LABEL_STYLE,
  color: '#9aa4b4',
  fontStyle: 'italic',
};

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.9rem',
        width: '100%',
        height: '100%',
      }}
    >
      {children}
    </div>
  );
}
