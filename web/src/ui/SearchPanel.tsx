import type { BodyId } from '@sss/tools/types';
import { useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import { BELT_FAMILIES, httpBeltFetchers, type BeltSource } from '../core/belt.ts';
import { addBeltBody, beltBodyId } from '../core/beltBodies.ts';
import {
  prepareSearch,
  searchable,
  searchNames,
  type NameIndex,
  type NameIndexSource,
  type NameMatch,
  type Searchable,
} from '../core/beltNames.ts';
import { remoteNames } from '../core/nameSearch.ts';
import { addCometBody, cometBodyId } from '../core/cometBodies.ts';
import type { CometSource } from '../core/comets.ts';
import type { EphemerisStore } from '../core/ephemerisStore.ts';
import { archivePlanetId, archiveSystemKey, searchEntry, type ExoplanetArchive } from '../core/exoplanetArchive.ts';
import { allPlanetarySystems, registeredSystem } from '../core/planetarySystems.ts';
import { levelEntries, searchSystems, systemEntries, type SystemEntry, type SystemPlace } from '../core/systemSearch.ts';
import {
  constellationFeatures,
  featureIndex,
  searchFeatures,
  staticFeatures,
  streamFeatures,
  type FeatureEntry,
} from '../core/featureSearch.ts';
import { loadConstellations } from '../core/constellations.ts';
import { loadStreams } from '../core/streams.ts';
import type { ConstellationCatalog } from '@sss/tools/types';
import type { StreamsFile } from '../core/streams.ts';
import { hasDescription } from '../descriptions/ids.ts';
import { formatPeriod, NEUTRON_STAR_COLOR, pulsarBodyId, type PulsarArchive } from '../core/pulsars.ts';
import {
  CLUSTER_COLOR,
  clusterDisplayName,
  globularClusterBodyId,
  type GlobularClusterArchive,
} from '../core/globularClusters.ts';
import {
  addBulkSatelliteBody,
  addSgpSatelliteBody,
  bulkSatelliteBodyId,
  sgpSatelliteBodyId,
} from '../core/satelliteBodies.ts';
import { chipShown, satelliteBodyChip } from '../core/satelliteGroups.ts';
import {
  BULK_WINDOW_DAYS,
  NAMED_WINDOW_DAYS,
  type LazySource,
  type SatelliteNameIndex,
  type Satellites,
  type SatelliteSource,
} from '../core/satellites.ts';
import {
  describeBody,
  EXACT_NAME_SCORE,
  layersFor,
  mergeBodiesAndCatalogues,
  normalizeName,
  parentNameOf,
  searchBodies,
  starQuery,
} from '../core/search.ts';
import { addStarBody, starBodyId } from '../core/starBodies.ts';
import { GALAXY_COLOR, galaxyBodyId, type LocalGroupArchive } from '../core/localGroup.ts';
import { type LocalVolumeArchive } from '../core/localVolume.ts';
import {
  STRUCTURE_COLOR,
  structureBodyId,
  structureKindLabel,
  structureSearch,
  type LaniakeaCatalogue,
  type LaniakeaNameIndex,
} from '../core/laniakea.ts';
import { formatGalaxyDistance } from '../scene/LocalGroup.tsx';
import { renderDemand } from '../core/renderDemand.ts';
import { whenIdle } from '../core/idle.ts';
import { systemDisplayName, type StarNameIndex, type Stars3dSource } from '../core/stars3d.ts';
import { satelliteInstant } from '../core/teme.ts';
import type { SimClock } from '../core/time.ts';
import { useStoreVersion } from '../core/useStoreVersion.ts';
import { messierSynonym } from '../core/messier.ts';
import {
  FICTION_COLOR,
  fictionEntry,
  fictionReadingId,
  fictionRecord,
  fictionTargetId,
  isDeathStarLook,
  isFictionBody,
  searchFiction,
  type FictionEntry,
} from '../core/fiction.ts';
import { whenPlaced } from '../core/fictionBodies.ts';
import { FictionTag } from './FictionTag.tsx';
import { useViewStore } from '../state/store.ts';
import { choosableElsewhen, craftUnavailability, satelliteUnavailability } from './BodyPicker.tsx';
import { Panel } from './Panel.tsx';

/**
 * Search: type part of a name, pick the body, go there.
 *
 * Opened from the toolbar or with "/" or Ctrl+K anywhere (see Toolbar.tsx). Arrows move
 * through the results, Enter goes to the highlighted one, Escape closes.
 *
 * Every small moon is searchable, not only those of systems already visited: opening the
 * panel fetches the five planets' small-moon lists, 500 KB in all, once. Without that,
 * typing "Pan" would find nothing until Saturn had been entered, which is exactly when
 * nobody needs a search. They arrive as bodies like any others, hidden while their layer
 * is off; choosing one turns the layer on.
 *
 * And the belt's notable asteroids (step B2c): opening the panel fetches their name index
 * too, once (see beltNames.ts). They are listed after the bodies that match, since a
 * body is a better answer than a dot; choosing one makes it a body of its own -- reading
 * just its record, if its tier is not loaded -- and goes to it (see beltBodies.ts).
 *
 * And the comets, by the names in comets.json, fetched with them when the panel opens;
 * listed before the belt's names, since there are few of them and people look for them
 * by name. Choosing one makes it a body the same way (see cometBodies.ts).
 *
 * And Earth's satellites: the named ones are bodies already, found with the rest -- by
 * name, operator, or catalogue number ("25544", "1998-067A"). The others by CelesTrak's
 * name or number, after the comets: those on SGP4 first, then the dots, whose names are
 * fetched when the panel opens. Choosing one makes it a body (see satelliteBodies.ts).
 *
 * And the stars (step D2): every star with a proper name, a Bayer or Flamsteed letter, or
 * in one of the nearest systems, by any of its designations -- "Sirius", "alf CMa", "HIP
 * 32349", "Gaia DR3 ..." -- from the 3D stars' name index, fetched when the panel opens.
 * Listed right after the bodies: a star is looked for by name. Choosing one makes it a
 * body (see starBodies.ts) and asks for the 3D stars, so its light is drawn where it is.
 *
 * And the NASA Exoplanet Archive (D4b): every host by its Archive name and its Gaia, HIP
 * and HD designations, and every planet by its name, from exoplanets.json, fetched when the
 * panel opens. Choosing either goes to the system, made bodies then (archiveSystems.ts);
 * a planet, to that planet. A star found by its name that is a host goes to its system
 * too, and is not listed twice.
 *
 * And the pulsars (D6a): by the name they are known by ("Crab Pulsar", "SGR 1806-20"), and
 * their J2000 and B1950 names ("J0534+2200", "B0531+21"), from pulsars.json, fetched when
 * the panel opens. Choosing one makes it a neutron star and goes there (pulsars.ts).
 *
 * And the globular clusters (D6d): by designation ("NGC 104"), Harris's other names ("47
 * Tuc") and Messier numbers ("M13"), from globular-clusters.json. Choosing one goes there.
 *
 * And the Local Group's galaxies (G1): by name and other names ("M31", "Barnard's Galaxy"),
 * the four big ones and the dwarfs of local-group.json. A galaxy that is a body already and
 * matched as one is listed once, as the body.
 *
 * And the galaxies beyond (G2), the Local Volume's and the Virgo Cluster's, by name and other
 * names ("NGC 5128", "Centaurus A", "VCC 1316"), from local-volume.json.
 *
 * And Laniakea's (G3): its 86,899 galaxies by name and other names ("NGC 4889", "PGC 44715"),
 * from laniakea/names.json, fetched when search opens; its named structures by theirs too
 * ("Abell 1656" the Coma Cluster), which are bodies once the catalogue is in.
 *
 * And fiction (core/fiction.ts): its worlds by name, work or creator, or "fiction" for all of
 * them -- found whether the Fiction layer is on or not, as a small moon is with its layer off,
 * each row tagged FICTION, after the real bodies of the same name (Saturn's Pandora before
 * Avatar's). Choosing one switches the layer on, waits for the world to be placed, and goes.
 *
 * And the star systems the breadcrumb lists (core/systemSearch.ts): the Solar System, Alpha
 * Centauri, the planetary systems, each by its name -- "alpha centauri", "tau ceti system" --
 * first of all, since none is a body and its stars were all that was found. Choosing one frames
 * it whole, as the breadcrumb does; one with a description offers it beside its name.
 */

/** Results listed at once. More than fit on screen, fewer than make typing lag. */
const RESULT_LIMIT = 40;

/** Of those, at most this many from the belt's names, after the bodies. */
const NAME_LIMIT = 20;

/** And at most this many comets, between the two. */
const COMET_LIMIT = 10;

/** And at most this many satellites that are not bodies yet, after the comets. */
const SATELLITE_LIMIT = 12;

/** And at most this many stars that are not bodies yet, right after the bodies. */
const STAR_LIMIT = 12;

/** And at most this many Exoplanet Archive hosts and planets, after the stars. */
const EXO_LIMIT = 12;

/** And at most this many pulsars, after the Archive's, and as many globular clusters. */
const PULSAR_LIMIT = 10;
const CLUSTER_LIMIT = 8;
const GALAXY_LIMIT = 10;

/** The longest an idle moment spends preparing the indexes for search, ms. */
const PREPARE_SLICE_MS = 6;

/** The hosts' rings' colour (scene/ExoplanetHosts.tsx). */
const HOST_COLOR = '#7fc4c0';

const ACCENT = '#3ddc84';

/** A result: a body in the store, or entry `k` of the belt's name index. */
type Result =
  | { readonly kind: 'body'; readonly id: BodyId }
  | { readonly kind: 'name'; readonly k: number }
  | { readonly kind: 'comet'; readonly k: number }
  /** Entry `k` of the SGP4 tier (sgp4.json). */
  | { readonly kind: 'sgp4'; readonly k: number }
  /** Bulk record `k`. */
  | { readonly kind: 'bulk'; readonly k: number }
  /** Entry `k` of the stars' name index. */
  | { readonly kind: 'star'; readonly k: number }
  /** Entry `k` of the Exoplanet Archive's index: a host, or a planet (exoplanetArchive.ts). */
  | { readonly kind: 'exo'; readonly k: number }
  /** Entry `k` of pulsars.json. */
  | { readonly kind: 'pulsar'; readonly k: number }
  /** Entry `k` of globular-clusters.json. */
  | { readonly kind: 'cluster'; readonly k: number }
  /** Galaxy `k` of the Local Group's archive. */
  | { readonly kind: 'galaxy'; readonly k: number }
  /** Galaxy `k` of the Local Volume's archive. */
  | { readonly kind: 'volume'; readonly k: number }
  /** Record `k` of Laniakea's catalogue. */
  | { readonly kind: 'laniakea'; readonly k: number }
  /** Landmark `k` of laniakea.json, by one of its other names. */
  | { readonly kind: 'structure'; readonly k: number }
  /** A fictional thing, by its record's id (core/fiction.ts). */
  | { readonly kind: 'fiction'; readonly id: string }
  /** A star system, framed whole (core/systemSearch.ts). */
  | { readonly kind: 'system'; readonly entry: SystemEntry }
  /** Something drawn and named that is no body: a constellation, a stream, an arm (core/featureSearch.ts). */
  | { readonly kind: 'feature'; readonly entry: FeatureEntry };

export function SearchPanel({
  store,
  clock,
  focus,
  belt,
  names,
  comets,
  satellites,
  satelliteNames,
  stars3d,
  starNames,
  exoplanets,
  onArchive,
  pulsars,
  onPulsar,
  globularClusters,
  onCluster,
  localGroup,
  onGalaxy,
  localVolume,
  onVolumeGalaxy,
  laniakea,
  laniakeaNames,
  onLaniakeaGalaxy,
  onSystem,
}: {
  readonly store: EphemerisStore;
  readonly clock: SimClock;
  readonly focus: BodyId;
  readonly belt: BeltSource;
  readonly names: NameIndexSource;
  readonly comets: CometSource;
  readonly satellites: SatelliteSource;
  readonly satelliteNames: LazySource<SatelliteNameIndex>;
  readonly stars3d: Stars3dSource | null;
  readonly starNames: LazySource<StarNameIndex> | null;
  readonly exoplanets: LazySource<ExoplanetArchive>;
  /** Goes to an Archive host's system, or to one of its planets (App.tsx). */
  readonly onArchive: (host: number, planet: number | null) => void;
  readonly pulsars: LazySource<PulsarArchive>;
  /** Goes to a pulsar (App.tsx). */
  readonly onPulsar: (k: number) => void;
  readonly globularClusters: LazySource<GlobularClusterArchive>;
  /** Goes to a globular cluster (App.tsx). */
  readonly onCluster: (k: number) => void;
  readonly localGroup: LazySource<LocalGroupArchive>;
  /** Goes to a galaxy (App.tsx). */
  readonly onGalaxy: (k: number) => void;
  readonly localVolume: LazySource<LocalVolumeArchive>;
  /** Goes to a galaxy beyond the Local Group (App.tsx). */
  readonly onVolumeGalaxy: (k: number) => void;
  readonly laniakea: LazySource<LaniakeaCatalogue>;
  readonly laniakeaNames: LazySource<LaniakeaNameIndex>;
  /** Goes to a galaxy of Laniakea's catalogue (App.tsx). */
  readonly onLaniakeaGalaxy: (k: number) => void;
  /** Goes to a star system, framed whole as the breadcrumb frames it (App.tsx). */
  readonly onSystem: (place: SystemPlace) => void;
}) {
  const closePanel = useViewStore((state) => state.closePanel);
  const setFocus = useViewStore((state) => state.setFocus);
  const setLayer = useViewStore((state) => state.setLayer);
  const readAbout = useViewStore((state) => state.readAbout);
  const requestFraming = useViewStore((state) => state.requestFraming);
  const satelliteChips = useViewStore((state) => state.satelliteChips);
  const toggleSatelliteChip = useViewStore((state) => state.toggleSatelliteChip);

  const [query, setQuery] = useState('');
  // The box shows each key at once; the lists, which read 170,000 names, follow when they can.
  const searched = useDeferredValue(query);
  const [selected, setSelected] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  // The results change as the small moons arrive, and as the names do.
  const version = useStoreVersion(store);
  const nameIndex = useSyncExternalStore(names.subscribe, () => names.index);
  const cometData = useSyncExternalStore(comets.subscribe, () => comets.comets);
  const satelliteData = useSyncExternalStore(satellites.subscribe, () => satellites.value);
  const bulkNames = useSyncExternalStore(satelliteNames.subscribe, () => satelliteNames.value);
  const starIndex = useSyncExternalStore(
    starNames?.subscribe ?? noSubscribe,
    () => starNames?.value ?? null,
  );
  const archive = useSyncExternalStore(exoplanets.subscribe, () => exoplanets.value);
  const pulsarArchive = useSyncExternalStore(pulsars.subscribe, () => pulsars.value);
  const clusterArchive = useSyncExternalStore(globularClusters.subscribe, () => globularClusters.value);
  const galaxyArchive = useSyncExternalStore(localGroup.subscribe, () => localGroup.value);
  const volumeArchive = useSyncExternalStore(localVolume.subscribe, () => localVolume.value);
  const laniakeaCatalogue = useSyncExternalStore(laniakea.subscribe, () => laniakea.value);
  const laniakeaIndex = useSyncExternalStore(laniakeaNames.subscribe, () => laniakeaNames.value);
  const structureIndex = useMemo(
    () => (laniakeaCatalogue === null ? null : structureSearch(laniakeaCatalogue.info.landmarks)),
    [laniakeaCatalogue],
  );
  // The three big indexes, searched in a worker where there is one (nameSearch.ts).
  const beltMatches = useNameMatches(nameIndex, searched, NAME_LIMIT);
  // "M102", disputed, is NGC 5866 by its name in the catalogue (messier.ts).
  const laniakeaMatches = useNameMatches(laniakeaIndex?.search ?? null, messierSynonym(searched) ?? searched, GALAXY_LIMIT);
  const bulkMatches = useNameMatches(bulkNames, searched, SATELLITE_LIMIT);
  // Which Archive host each 3D star is, by "tier:index", for a star found by its name.
  const hostOfStar = useMemo(() => {
    const map = new Map<string, number>();
    if (archive !== null) {
      const { hosts } = archive.catalog;
      for (let h = 0; h < hosts.count; h += 1) {
        if (hosts.tier[h]! >= 0) {
          map.set(`${hosts.tier[h]}:${hosts.index[h]}`, h);
        }
      }
    }
    return map;
  }, [archive]);
  // The SGP4 tier's names, made comparable once, when the satellites arrive.
  const sgpIndex = useMemo(() => (satelliteData === null ? null : sgpSearchIndex(satelliteData)), [satelliteData]);
  // Four thousand names made comparable once, when the comets arrive.
  const cometIndex = useMemo(
    () => (cometData === null ? null : searchable(cometData.info.names)),
    [cometData],
  );

  useEffect(() => {
    input.current?.focus();
    for (const planet of Object.keys(store.manifest.smallMoons ?? {})) {
      void store.loadSmallMoons(planet);
    }
    void names.request();
    void comets.request();
    // The names wait on the satellites themselves, so this asks for both.
    void satelliteNames.request();
    void starNames?.request();
    void exoplanets.request();
    void pulsars.request();
    void globularClusters.request();
    void localGroup.request();
    void localVolume.request();
    void laniakea.request();
    void laniakeaNames.request();
  }, [store, names, comets, satelliteNames, starNames, exoplanets, pulsars, globularClusters, localGroup, localVolume, laniakea, laniakeaNames]);

  // The constellations' and the streams' names, fetched with the rest: drawn and named, no bodies.
  const [constellations, setConstellations] = useState<ConstellationCatalog | null>(null);
  const [streams, setStreams] = useState<StreamsFile | null>(null);
  useEffect(() => {
    let live = true;
    void loadConstellations().then((catalog) => {
      if (live) setConstellations(catalog);
    });
    void loadStreams().then((file) => {
      if (live) setStreams(file);
    });
    return () => {
      live = false;
    };
  }, []);
  const features = useMemo(
    () =>
      featureIndex([
        ...staticFeatures(),
        ...(constellations === null ? [] : constellationFeatures(constellations)),
        ...(streams === null ? [] : streamFeatures(streams)),
      ]),
    [constellations, streams],
  );

  // Each index prepared for searching as it arrives (beltNames.ts prepareSearch): in idle
  // moments, a few milliseconds at a time, rather than all at once on the next keystroke.
  useEffect(() => {
    const indexes = [
      nameIndex,
      cometIndex,
      sgpIndex,
      bulkNames,
      starIndex,
      archive?.search,
      pulsarArchive?.search,
      clusterArchive?.search,
      galaxyArchive?.search,
      volumeArchive?.search,
      laniakeaIndex?.search,
      structureIndex,
      // The worker's are prepared there.
    ].filter((index): index is Searchable => index != null && remoteNames(index) === null);
    let cancel = (): void => {};
    const step = (): void => {
      const deadline = performance.now() + PREPARE_SLICE_MS;
      if (!indexes.every((index) => prepareSearch(index, deadline))) {
        cancel = whenIdle(step);
      }
    };
    cancel = whenIdle(step);
    return () => cancel();
  }, [
    nameIndex,
    cometIndex,
    sgpIndex,
    bulkNames,
    starIndex,
    archive,
    pulsarArchive,
    clusterArchive,
    galaxyArchive,
    volumeArchive,
    laniakeaIndex,
    structureIndex,
  ]);

  const results = useMemo((): Result[] => {
    void version;
    // A fictional world placed already is listed as fiction, below, once.
    const bodyResults = searchBodies(store.bodies, searched, RESULT_LIMIT)
      .filter(({ body }) => !isFictionBody(body.id))
      .map(({ body, exact }) => {
        const item: Result = { kind: 'body', id: body.id };
        return { item, exact };
      });
    // The systems before all else: a place, where the rest are what is in it.
    const fromSystems: Result[] = searchSystems([...systemEntries(allPlanetarySystems()), ...levelEntries()], searched).map(({ entry }) => ({
      kind: 'system',
      entry,
    }));
    const fromFiction: Result[] = searchFiction(searched).map((record) => ({ kind: 'fiction', id: record.id }));
    const bodies = bodyResults.map(({ item }) => item);
    // A comet or a name already a body is listed as the body, once.
    const fromComets: Result[] =
      cometIndex === null
        ? []
        : searchNames(cometIndex, searched, COMET_LIMIT)
            .filter(({ k }) => !store.isPropagatedBody(cometBodyId(k)))
            .map(({ k }) => ({ kind: 'comet', k }));
    const fromNames: Result[] =
      nameIndex === null
        ? []
        : beltMatches.matches
            .filter(({ k }) => !store.isPropagatedBody(beltBodyId(nameIndex.names.tier[k]!, nameIndex.names.index[k]!)))
            .map(({ k }) => ({ kind: 'name', k }));
    const fromSatellites = satelliteResults(store, searched, satelliteData, sgpIndex, bulkNames === null ? null : bulkMatches);
    // The stars, the Archive's and the pulsars are listed together, best match first, and in
    // that order where they match alike: "crab" finds the Crab Pulsar before Acrab.
    const scored = new Map<Result, number>();
    const fromStars: Result[] =
      starIndex === null
        ? []
        : searchNames(starIndex, starQuery(searched), STAR_LIMIT)
            .filter(({ k }) => !store.isPropagatedBody(starBodyId(starIndex.names.tier[k]!, starIndex.names.index[k]!)))
            .map(({ k, score }) => scoredResult(scored, { kind: 'star', k }, score));
    // The stars listed already, so a host found by both its names is listed once.
    const starsListed = new Set(
      fromStars.map((result) =>
        starIndex === null || result.kind !== 'star'
          ? ''
          : `${starIndex.names.tier[result.k]}:${starIndex.names.index[result.k]}`,
      ),
    );
    const fromArchive: Result[] =
      archive === null
        ? []
        : searchNames(archive.search, searched, EXO_LIMIT)
            .filter(({ k }) => {
              const { host, planet } = searchEntry(archive.catalog, k);
              const { hosts } = archive.catalog;
              if (planet !== null) {
                return !store.isPropagatedBody(archivePlanetId(planet));
              }
              const made = registeredSystem(archiveSystemKey(host));
              return (
                !(made !== null && store.isPropagatedBody(made.host)) &&
                !starsListed.has(`${hosts.tier[host]}:${hosts.index[host]}`)
              );
            })
            .map(({ k, score }) => scoredResult(scored, { kind: 'exo', k }, score));
    const fromPulsars: Result[] =
      pulsarArchive === null
        ? []
        : searchNames(pulsarArchive.search, searched, PULSAR_LIMIT)
            .filter(({ k }) => !store.isPropagatedBody(pulsarBodyId(k)))
            .map(({ k, score }) => scoredResult(scored, { kind: 'pulsar', k }, score));
    const fromClusters: Result[] =
      clusterArchive === null
        ? []
        : searchNames(clusterArchive.search, searched, CLUSTER_LIMIT)
            .filter(({ k }) => !store.isPropagatedBody(globularClusterBodyId(k)))
            .map(({ k, score }) => scoredResult(scored, { kind: 'cluster', k }, score));
    // A galaxy is listed as its body where its body matched too ("andromeda"), and as itself
    // where only its other names did ("m31").
    const bodiesListed = new Set(bodies.map((result) => (result.kind === 'body' ? result.id : '')));
    const fromGalaxies: Result[] =
      galaxyArchive === null
        ? []
        : searchNames(galaxyArchive.search, searched, GALAXY_LIMIT)
            .filter(({ k }) => !bodiesListed.has(galaxyBodyId(galaxyArchive.galaxies[k]!)))
            .map(({ k, score }) => scoredResult(scored, { kind: 'galaxy', k }, score));
    const fromVolume: Result[] =
      volumeArchive === null
        ? []
        : searchNames(volumeArchive.search, searched, GALAXY_LIMIT)
            .filter(({ k }) => !bodiesListed.has(galaxyBodyId(volumeArchive.galaxies[k]!)))
            .map(({ k, score }) => scoredResult(scored, { kind: 'volume', k }, score));
    const fromLaniakea: Result[] =
      laniakeaIndex === null
        ? []
        : laniakeaMatches.matches
            .filter(({ k }) => !bodiesListed.has(`galaxy-lk-${k}`))
            .map(({ k, score }) => scoredResult(scored, { kind: 'laniakea', k }, score));
    // A structure is a body once the catalogue is in, found by its name as one; by its other
    // names ("Abell 1656") here.
    const fromStructures: Result[] =
      structureIndex === null || laniakeaCatalogue === null
        ? []
        : searchNames(structureIndex, searched, GALAXY_LIMIT)
            .filter(({ k }) => !bodiesListed.has(structureBodyId(laniakeaCatalogue.info.landmarks[k]!)))
            .map(({ k, score }) => scoredResult(scored, { kind: 'structure', k }, score));
    // What is drawn and named but no body: listed with the catalogues, by the same scores.
    const fromFeatures: Result[] = searchFeatures(features, searched).map(({ entry, score }) =>
      scoredResult(scored, { kind: 'feature', entry }, score),
    );
    // Array.prototype.sort is stable: equal scores keep stars, Archive, pulsars, clusters, galaxies.
    const fromCatalogues = [
      ...fromStars,
      ...fromArchive,
      ...fromPulsars,
      ...fromClusters,
      ...fromGalaxies,
      ...fromVolume,
      ...fromStructures,
      ...fromLaniakea,
      ...fromFeatures,
    ].sort(
      (a, b) => scored.get(a)! - scored.get(b)!,
    );
    // A fictional world named exactly what was typed ("Erid", "Adrian") goes before real things
    // merely like it (the Eridanus Supervoid); a real thing of the very same name (Saturn's
    // Pandora) still comes first, as the bodies and catalogues lead below.
    const typedName = normalizeName(searched);
    const fictionNamed = (result: Result): boolean => {
      if (result.kind !== 'fiction') return false;
      const record = fictionEntry(result.id);
      return record != null && [record.name, ...record.aliases].some((name) => normalizeName(name) === typedName);
    };
    const anyRealNamed =
      bodyResults.some(({ exact }) => exact) || fromCatalogues.some((item) => scored.get(item)! <= EXACT_NAME_SCORE);
    const fictionFirst = anyRealNamed ? [] : fromFiction.filter(fictionNamed);
    const fictionAfter = fromFiction.filter((result) => !fictionFirst.includes(result));
    return [
      ...fromSystems,
      ...fictionFirst,
      // A catalogue entry named exactly what was typed goes before a body merely like it.
      ...mergeBodiesAndCatalogues(
        bodyResults,
        fromCatalogues.map((item) => ({ item, exact: scored.get(item)! <= EXACT_NAME_SCORE })),
      ),
      ...fictionAfter,
      ...fromComets,
      ...fromSatellites,
      ...fromNames,
    ].slice(0, RESULT_LIMIT);
  }, [
    store,
    searched,
    version,
    nameIndex,
    cometIndex,
    satelliteData,
    sgpIndex,
    bulkNames,
    starIndex,
    archive,
    pulsarArchive,
    clusterArchive,
    galaxyArchive,
    volumeArchive,
    laniakeaIndex,
    laniakeaCatalogue,
    structureIndex,
    beltMatches,
    laniakeaMatches,
    bulkMatches,
    features,
  ]);

  // A new query starts at the top.
  useEffect(() => {
    setSelected(0);
  }, [searched]);

  // Keep the highlighted row in view while the arrows move it.
  useEffect(() => {
    const row = list.current?.children[selected] as HTMLElement | undefined;
    row?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  // Read when typed, not ticked: a craft greyed out stays so until the next keystroke,
  // which is far more often than the clock moves one past a launch date.
  const jd = clock.tdbJulianDay;
  const unavailable = (result: Result): string | null => {
    if (result.kind === 'body') {
      const kind = store.body(result.id).kind;
      return kind === 'spacecraft'
        ? craftUnavailability(store, result.id, jd)
        : kind === 'satellite'
          ? satelliteUnavailability(store, result.id, jd)
          : null;
    }
    if ((result.kind === 'sgp4' || result.kind === 'bulk') && satelliteData !== null) {
      return satelliteResultUnavailability(satelliteData, result, jd);
    }
    return null;
  };

  const go = (id: BodyId): void => {
    const body = store.body(id);
    for (const layer of layersFor(body)) {
      setLayer(layer, true);
    }
    // A satellite needs its chip on too, or the app steps straight back to Earth.
    const chip = body.kind === 'satellite' ? satelliteBodyChip(id) : -1;
    if (chip >= 0 && !chipShown(satelliteChips, chip)) {
      toggleSatelliteChip(chip);
    }
    setFocus(id);
    closePanel();
  };

  const choose = (result: Result): void => {
    // Not there now only because of the date: chosen, and the clock goes to it (App.tsx).
    if (!choosableElsewhen(unavailable(result))) {
      return;
    }
    if (result.kind === 'body') {
      go(result.id);
      return;
    }
    if (result.kind === 'feature') {
      // Its layers on, and where it is seen from: its level, as its crumb goes, or a framing.
      for (const layer of result.entry.layers) setLayer(layer, true);
      const go = result.entry.go;
      if (go.kind === 'level') {
        onSystem({ kind: 'level', level: go.level });
      } else {
        requestFraming(go.km, go.view ?? undefined);
        setFocus(go.focus);
        renderDemand.request();
      }
      closePanel();
      return;
    }
    if (result.kind === 'system') {
      // A planetary system's planets are in the Planets layer.
      setLayer('planets', true);
      onSystem(result.entry.place);
      closePanel();
      return;
    }
    if (result.kind === 'fiction') {
      const record = fictionEntry(result.id);
      if (record !== null) {
        // Its layer, and its kind's -- a moon's planet's too, a ship's the craft's -- or it would
        // not be drawn.
        setLayer('fiction', true);
        setLayer('planets', true);
        if (record.kind === 'moon') setLayer('moons', true);
        if (record.kind === 'ship') setLayer('spacecraft', true);
        // Made a body by the layer's chunk once it is in (scene/fiction/FictionLayer.tsx); or the
        // real body it is drawn over or runs to, there already. A line has no panel: its about.
        whenPlaced(store, fictionTargetId(record))
          .then((id) => {
            setFocus(id);
            if (record.kind === 'line') readAbout(fictionReadingId(record.id));
            renderDemand.request();
          })
          .catch((error: unknown) => {
            console.error(`Could not go to ${record.name}`, error);
          });
      }
      closePanel();
      return;
    }
    if (result.kind === 'exo') {
      if (archive !== null) {
        const { host, planet } = searchEntry(archive.catalog, result.k);
        setLayer('planets', true);
        onArchive(host, planet);
        closePanel();
      }
      return;
    }
    if (result.kind === 'pulsar') {
      setLayer('pulsars', true);
      onPulsar(result.k);
      closePanel();
      return;
    }
    if (result.kind === 'cluster') {
      setLayer('globularClusters', true);
      onCluster(result.k);
      closePanel();
      return;
    }
    if (result.kind === 'galaxy') {
      setLayer('localGroup', true);
      onGalaxy(result.k);
      closePanel();
      return;
    }
    if (result.kind === 'volume') {
      setLayer('localGroup', true);
      onVolumeGalaxy(result.k);
      closePanel();
      return;
    }
    if (result.kind === 'laniakea') {
      setLayer('laniakea', true);
      onLaniakeaGalaxy(result.k);
      closePanel();
      return;
    }
    if (result.kind === 'structure') {
      const landmark = laniakeaCatalogue?.info.landmarks[result.k];
      if (landmark !== undefined) {
        setLayer('laniakea', true);
        setFocus(structureBodyId(landmark));
        renderDemand.request();
      }
      closePanel();
      return;
    }
    if (result.kind === 'star') {
      // A star with planets in the Archive: its system, planets and all.
      const host =
        starIndex === null
          ? undefined
          : hostOfStar.get(`${starIndex.names.tier[result.k]}:${starIndex.names.index[result.k]}`);
      if (host !== undefined) {
        setLayer('planets', true);
        onArchive(host, null);
        closePanel();
        return;
      }
      if (stars3d !== null && starIndex !== null) {
        // Its light is drawn by the 3D stars: asked for now, not when the camera leaves.
        void stars3d.request();
        addStarBody(store, stars3d, starIndex, result.k, focus)
          .then(go)
          .catch((error: unknown) => {
            console.error(`Could not go to ${starIndex.names.display[result.k]}`, error);
          });
      }
      return;
    }
    if (result.kind === 'comet') {
      if (cometData !== null) {
        go(addCometBody(store, cometData, result.k, focus));
      }
      return;
    }
    if (result.kind === 'sgp4' || result.kind === 'bulk') {
      const id =
        satelliteData === null
          ? null
          : result.kind === 'sgp4'
            ? addSgpSatelliteBody(store, satelliteData, result.k, focus)
            : bulkNames === null
              ? null
              : addBulkSatelliteBody(store, satelliteData, bulkNames, result.k, focus);
      if (id !== null) {
        go(id);
      }
      return;
    }
    if (nameIndex === null) {
      return;
    }
    addBeltBody(store, nameIndex, result.k, httpBeltFetchers, belt.view.tiers, focus, import.meta.env.BASE_URL)
      .then(go)
      .catch((error: unknown) => {
        console.error(`Could not go to ${nameIndex.names.display[result.k]}`, error);
      });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelected((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelected((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      const result = results[selected];
      if (result !== undefined) {
        choose(result);
      }
    } else if (event.key === 'Escape') {
      closePanel();
    }
  };

  return (
    <Panel title="Search" onClose={closePanel} width="17rem">
      <input
        ref={input}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Planet, moon, star, spacecraft…"
        aria-label="Search bodies"
        aria-controls="search-results"
        spellCheck={false}
        autoComplete="off"
        style={{
          width: '100%',
          boxSizing: 'border-box',
          background: '#0b0b0d',
          border: `1px solid ${query === '' ? '#2a2a2a' : '#3a3a3a'}`,
          borderRadius: '0.3rem',
          color: '#e8e8e8',
          fontFamily: 'inherit',
          fontSize: '0.8rem',
          padding: '0.45rem 0.55rem',
          outline: 'none',
        }}
      />

      {searched.trim() !== '' && results.length === 0 && (
        <p style={{ color: '#6a6a6a', fontSize: '0.72rem', margin: '0.7rem 0 0' }}>
          Nothing by that name here.
        </p>
      )}

      <ul
        ref={list}
        id="search-results"
        role="listbox"
        aria-label="Results"
        style={{ listStyle: 'none', margin: '0.5rem 0 0', padding: 0 }}
      >
        {results.map((result, index) => {
          const reason = unavailable(result);
          const active = index === selected;
          const row = describeResult(
            store,
            result,
            nameIndex,
            cometData?.info.names ?? null,
            satelliteData,
            bulkNames,
            starIndex,
            archive,
            hostOfStar,
            pulsarArchive,
            clusterArchive,
            galaxyArchive,
            volumeArchive,
            laniakeaCatalogue,
            laniakeaIndex,
          );
          return (
            <li
              key={
                result.kind === 'body'
                  ? result.id
                  : result.kind === 'fiction'
                    ? `fiction-${result.id}`
                    : result.kind === 'system'
                      ? `system-${result.entry.name}`
                      : result.kind === 'feature'
                        ? `feature-${result.entry.key}`
                      : `${result.kind}-${result.k}`
              }
              role="option"
              aria-selected={active}
              aria-disabled={!choosableElsewhen(reason)}
              onMouseEnter={() => setSelected(index)}
              onClick={() => choose(result)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.35rem 0.45rem',
                borderRadius: '0.25rem',
                cursor: choosableElsewhen(reason) ? 'pointer' : 'default',
                background: active ? '#1b1b1f' : 'transparent',
                opacity: reason === null ? 1 : choosableElsewhen(reason) ? 0.7 : 0.45,
              }}
            >
              <span aria-hidden="true" style={{ color: row.color, fontSize: '0.6rem' }}>
                {row.glyph}
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span
                  style={{
                    display: 'block',
                    color: result.kind === 'body' && result.id === focus ? ACCENT : '#e0e0e0',
                    fontSize: '0.78rem',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {row.name}
                </span>
                <span style={{ display: 'block', color: '#6a6a6a', fontSize: '0.64rem' }}>
                  {row.detail}
                  {reason !== null && ` · ${reason}`}
                </span>
                {/* Under the name, not beside it: "FICTION · POSITION INVENTED" beside it left the name a few letters. */}
                {row.fiction !== undefined && (
                  <span style={{ display: 'block', marginTop: '0.2rem' }}>
                    <FictionTag record={row.fiction} />
                  </span>
                )}
              </span>
              {(result.kind === 'system' || result.kind === 'feature') && result.entry.about !== null && hasDescription(result.entry.about) && (
                <button
                  type="button"
                  title={`Read about ${result.entry.name}`}
                  onClick={(event) => {
                    // Its page, not the system itself.
                    event.stopPropagation();
                    readAbout(result.entry.about);
                  }}
                  style={ABOUT_BUTTON_STYLE}
                >
                  About
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

/** A result's row: its glyph and colour, its name, and the line under it. */
function describeResult(
  store: EphemerisStore,
  result: Result,
  nameIndex: NameIndex | null,
  cometNames: readonly string[] | null,
  satellites: Satellites | null,
  bulkNames: SatelliteNameIndex | null,
  starIndex: StarNameIndex | null,
  archive: ExoplanetArchive | null,
  hostOfStar: ReadonlyMap<string, number>,
  pulsarArchive: PulsarArchive | null,
  clusterArchive: GlobularClusterArchive | null,
  galaxyArchive: LocalGroupArchive | null,
  volumeArchive: LocalVolumeArchive | null,
  laniakeaCatalogue: LaniakeaCatalogue | null,
  laniakeaIndex: LaniakeaNameIndex | null,
): {
  readonly glyph: string;
  readonly color: string;
  readonly name: string;
  readonly detail: string;
  /** For a fictional thing: its record, for the tag. */
  readonly fiction?: FictionEntry;
} {
  if (result.kind === 'system') {
    return { glyph: '◎', color: '#e6d8b0', name: result.entry.name, detail: result.entry.detail };
  }
  if (result.kind === 'feature') {
    // The scene's map names' own colour (App.tsx GALAXY_LABEL_STYLE).
    return { glyph: '◇', color: '#9aa4b4', name: result.entry.name, detail: result.entry.detail };
  }
  if (result.kind === 'fiction') {
    const record = fictionEntry(result.id)!;
    return {
      glyph: '△',
      color: FICTION_COLOR,
      name: record.name,
      detail: [
        record.kind === 'line'
          ? record.aliases[0]?.replace(/^Petrova line \((.*)\)$/, '$1') ?? 'Line'
          : record.kind === 'ship'
            ? isDeathStarLook(record.look)
              ? 'Battle station'
              : record.look.kind === 'monolith'
                ? 'Artefact'
                : record.look.kind === 'wormhole'
                  ? 'Wormhole'
                  : record.look.kind === 'ring'
                    ? 'Ring world'
                    : record.look.kind === 'gate'
                      ? 'Gate'
                      : record.look.kind === 'pyramid'
                        ? 'Base'
                        : record.look.kind === 'ship' && record.look.design === 'talos-i'
                          ? 'Space station'
                          : record.look.kind === 'ship' && (record.look.design === 'colony-open' || record.look.design === 'colony-closed')
                            ? 'Space colony'
                            : record.look.kind === 'ship' && (record.look.design === 'solomon' || record.look.design === 'a-baoa-qu')
                              ? 'Fortress'
                              : record.look.kind === 'ship' && record.look.design === 'bfg-10000'
                                ? 'Cannon'
                                : record.look.kind === 'ship' && record.look.design === 'brethren-moon'
                                  ? 'Living moon'
                                  : 'Starship'
            : record.kind === 'star'
              ? record.blackHole === undefined
                ? 'Star'
                : 'Black hole'
              : record.kind === 'trojan'
              ? 'Trojan'
                : record.kind === 'moon' && record.anchor.kind === 'fiction'
                  ? `Moon of ${fictionRecord(record.anchor.id)?.name ?? ''}`
                  : record.anchor.kind === 'overlay'
                    ? record.anchorLine
                    : 'Planet',
        `${record.work.series === undefined ? '' : `${record.work.series}: `}${record.work.title} (${record.work.year})`,
      ].join(' · '),
      fiction: record,
    };
  }
  if (result.kind === 'laniakea') {
    const k = result.k;
    const r = laniakeaCatalogue?.records;
    const distance = r === undefined ? null : Math.hypot(r[k * 12]!, r[k * 12 + 1]!, r[k * 12 + 2]!);
    return {
      glyph: '⬭',
      color: GALAXY_COLOR,
      name: laniakeaIndex!.names.name[k]!,
      detail: ['Galaxy', laniakeaIndex!.others.get(k)?.[0], distance === null ? undefined : formatGalaxyDistance(distance)]
        .filter((part) => part !== undefined)
        .join(' · '),
    };
  }
  if (result.kind === 'structure') {
    const landmark = laniakeaCatalogue!.info.landmarks[result.k]!;
    return {
      glyph: '◯',
      color: STRUCTURE_COLOR,
      name: landmark.name,
      detail: [structureKindLabel(landmark.kind), landmark.otherNames[0], formatGalaxyDistance(landmark.distancePc)]
        .filter((part) => part !== undefined)
        .join(' · '),
    };
  }
  if (result.kind === 'galaxy' || result.kind === 'volume') {
    const galaxy = (result.kind === 'galaxy' ? galaxyArchive! : volumeArchive!).galaxies[result.k]!;
    return {
      glyph: '⬭',
      color: GALAXY_COLOR,
      name: galaxy.name,
      detail: [galaxy.ambiguous ? 'Galaxy or star cluster' : 'Galaxy', galaxy.otherNames[0], formatGalaxyDistance(galaxy.distancePc)]
        .filter((part) => part !== undefined)
        .join(' · '),
    };
  }
  if (result.kind === 'cluster') {
    const c = clusterArchive!.catalog;
    const k = result.k;
    const name = clusterDisplayName(c, k);
    return {
      glyph: '⊙',
      color: CLUSTER_COLOR,
      name,
      detail: [
        'Globular cluster',
        name === c.name[k] ? (c.otherNames[k]![0] ?? undefined) : c.name[k],
        `${Math.round(c.distancePc[k]! * LY_PER_PC).toLocaleString('en-US')} ly`,
      ]
        .filter((part) => part !== undefined)
        .join(' · '),
    };
  }
  if (result.kind === 'pulsar') {
    const p = pulsarArchive!.catalog.pulsars;
    const k = result.k;
    const period = p.periodS[k];
    return {
      glyph: '·',
      color: NEUTRON_STAR_COLOR,
      name: p.name[k]!,
      detail: [
        p.magnetar[k] ? (p.candidate[k] ? 'Magnetar candidate' : 'Magnetar') : 'Pulsar',
        p.name[k] === `PSR ${p.jName[k]}` ? undefined : (p.jName[k] ?? undefined),
        period == null ? undefined : formatPeriod(period),
        `${Math.round(p.distancePc[k]! * LY_PER_PC).toLocaleString('en-US')} ly`,
      ]
        .filter((part) => part !== undefined)
        .join(' · '),
    };
  }
  if (result.kind === 'exo') {
    const { hosts, planets } = archive!.catalog;
    const { host, planet } = searchEntry(archive!.catalog, result.k);
    if (planet === null) {
      const count = hosts.planetCount[host]!;
      const distance = hosts.distancePc[host];
      return {
        glyph: '◌',
        color: HOST_COLOR,
        name: hosts.name[host]!,
        detail: [
          'Star',
          `${count} planet${count === 1 ? '' : 's'}`,
          distance == null ? undefined : `${Math.round(distance * LY_PER_PC).toLocaleString('en-US')} ly`,
        ]
          .filter((part) => part !== undefined)
          .join(' · '),
      };
    }
    return {
      glyph: '·',
      color: planets.controversial[planet] ? '#7c7c7c' : '#d8c7a8',
      name: planets.name[planet]!,
      detail: [
        `Planet of ${hosts.name[host]}`,
        planets.controversial[planet] ? 'disputed' : undefined,
        planets.method[planet] || undefined,
        planets.year[planet] ?? undefined,
      ]
        .filter((part) => part !== undefined)
        .join(' · '),
    };
  }
  if (result.kind === 'star') {
    const names = starIndex!.names;
    const k = result.k;
    const nearest = names.nearest[k];
    const host = hostOfStar.get(`${names.tier[k]}:${names.index[k]}`);
    const planetCount = host === undefined ? undefined : archive!.catalog.hosts.planetCount[host];
    return {
      glyph: '·',
      color: '#f4ecd2',
      name: names.display[k]!,
      detail: [
        'Star',
        names.spectralType[k] ?? undefined,
        systemDisplayName(names.system[k] ?? null) !== names.display[k]
          ? (systemDisplayName(names.system[k] ?? null) ?? undefined)
          : undefined,
        nearest == null ? undefined : `nearest system no. ${nearest}`,
        planetCount === undefined ? undefined : `${planetCount} planet${planetCount === 1 ? '' : 's'}`,
      ]
        .filter((part) => part !== undefined)
        .join(' · '),
    };
  }
  if (result.kind === 'body') {
    const body = store.body(result.id);
    return {
      glyph: body.kind === 'spacecraft' || body.kind === 'satellite' ? '◆' : '●',
      color: body.color,
      name: body.name,
      detail: describeBody(body, parentNameOf(store.bodies, body.parent)),
    };
  }
  if (result.kind === 'comet') {
    return { glyph: '·', color: '#9ecbe6', name: cometNames![result.k]!, detail: 'Comet' };
  }
  if (result.kind === 'sgp4') {
    const omm = satellites!.sgp4[result.k]!.omm;
    return {
      glyph: '·',
      color: '#f2e2b8',
      name: omm.OBJECT_NAME,
      detail: `Earth satellite · NORAD ${omm.NORAD_CAT_ID} · ${omm.OBJECT_ID}`,
    };
  }
  if (result.kind === 'bulk') {
    const names = bulkNames!.names;
    return {
      glyph: '·',
      color: '#f2e2b8',
      name: names.name[result.k]!,
      detail: `Earth satellite · NORAD ${names.noradId[result.k]} · ${names.cosparId[result.k]}`,
    };
  }
  const names = nameIndex!.names;
  const orbitClass = nameIndex!.info.classes[names.classIndex[result.k]!];
  const family = BELT_FAMILIES.find((candidate) => orbitClass !== undefined && candidate.classes.includes(orbitClass));
  const designation = names.designation[result.k];
  return {
    // A dot: what it is on screen until chosen.
    glyph: '·',
    color: '#b3ada3',
    name: names.display[result.k]!,
    detail: ['Asteroid', family?.label, designation ?? undefined].filter((part) => part !== undefined).join(' · '),
  };
}

/** A system's way into its description, beside its name: small, as a link is. */
const ABOUT_BUTTON_STYLE: React.CSSProperties = {
  flex: 'none',
  background: 'transparent',
  border: '1px solid #2a2a2a',
  borderRadius: '0.25rem',
  padding: '0.1rem 0.4rem',
  color: '#9fc3e0',
  cursor: 'pointer',
  fontFamily: 'inherit',
  fontSize: '0.64rem',
};

const noSubscribe = (): (() => void) => () => {};

/** An index's matches for a query, and the entry the query is the NORAD number of, if any. */
interface NameMatches {
  readonly matches: readonly NameMatch[];
  readonly norad: number | null;
}

const NO_MATCHES: NameMatches = { matches: [], norad: null };

/**
 * searchNames of `index` for `query`: at once for an index searched here, and for one in the
 * worker (nameSearch.ts) as soon as it answers -- until then the last answer it gave, so the
 * list does not blink empty between keystrokes. The same matches either way.
 */
function useNameMatches(index: (Searchable & { readonly byNorad?: ReadonlyMap<number, number> }) | null, query: string, limit: number): NameMatches {
  const remote = index === null ? null : remoteNames(index);
  const here = useMemo((): NameMatches | null => {
    if (index === null || remote !== null) {
      return null;
    }
    const trimmed = query.trim();
    const norad = index.byNorad !== undefined && /^\d+$/.test(trimmed) ? (index.byNorad.get(Number(trimmed)) ?? null) : null;
    return { matches: searchNames(index, query, limit), norad };
  }, [index, remote, query, limit]);
  const [answer, setAnswer] = useState<{ readonly index: object; readonly found: NameMatches } | null>(null);
  useEffect(() => {
    if (index === null || remote === null) {
      return;
    }
    let live = true;
    remote
      .search(query, limit)
      .then(({ matches, norad }) => {
        if (live) {
          setAnswer({ index, found: { matches, norad } });
        }
      })
      .catch((error: unknown) => {
        console.error(`Could not search the ${remote.source} names`, error);
      });
    return () => {
      live = false;
    };
  }, [index, remote, query, limit]);
  if (here !== null) {
    return here;
  }
  return answer !== null && answer.index === index ? answer.found : NO_MATCHES;
}

/** A result, its match's score kept beside it for the merge. */
function scoredResult(scores: Map<Result, number>, result: Result, score: number): Result {
  scores.set(result, score);
  return result;
}

/** Light years in a parsec (IAU 2015: 648,000/pi AU; the Julian light year). */
const LY_PER_PC = 3.261563777;

/** The SGP4 tier, searchable: CelesTrak's name, and the COSPAR id as a second. */
function sgpSearchIndex(satellites: Satellites): Searchable & { readonly byNorad: ReadonlyMap<number, number> } {
  return {
    display: satellites.sgp4.map((satellite) => normalizeName(satellite.omm.OBJECT_NAME)),
    designation: satellites.sgp4.map((satellite) => normalizeName(satellite.omm.OBJECT_ID)),
    byNorad: new Map(satellites.sgp4.map((satellite, k) => [satellite.omm.NORAD_CAT_ID, k] as const)),
  };
}

/**
 * The satellites that match and are not bodies yet: a catalogue number exactly first, then
 * by name -- the SGP4 tier's, then the dots'.
 */
function satelliteResults(
  store: EphemerisStore,
  query: string,
  satellites: Satellites | null,
  sgpIndex: (Searchable & { readonly byNorad: ReadonlyMap<number, number> }) | null,
  /** The dots' matches for `query`, and the one it is the NORAD number of (useNameMatches). */
  bulk: NameMatches | null,
): Result[] {
  if (satellites === null) {
    return [];
  }
  const out: Result[] = [];
  const seen = new Set<string>();
  const push = (kind: 'sgp4' | 'bulk', k: number): void => {
    const id = kind === 'sgp4' ? sgpSatelliteBodyId(satellites.sgp4[k]!.omm.NORAD_CAT_ID) : bulkSatelliteBodyId(k);
    if (!seen.has(id) && !store.isPropagatedBody(id)) {
      seen.add(id);
      out.push({ kind, k });
    }
  };
  const trimmed = query.trim();
  if (/^\d+$/.test(trimmed)) {
    const sgp = sgpIndex?.byNorad.get(Number(trimmed));
    if (sgp !== undefined) {
      push('sgp4', sgp);
    }
    if (bulk !== null && bulk.norad !== null) {
      push('bulk', bulk.norad);
    }
  }
  if (sgpIndex !== null) {
    for (const { k } of searchNames(sgpIndex, query, SATELLITE_LIMIT)) {
      push('sgp4', k);
    }
  }
  if (bulk !== null) {
    for (const { k } of bulk.matches) {
      push('bulk', k);
    }
  }
  return out.slice(0, SATELLITE_LIMIT);
}

/**
 * Why a satellite not yet a body cannot be chosen now: the clock is outside the days it
 * is drawn for -- its own elements' week for one on SGP4, the data's for a dot.
 */
function satelliteResultUnavailability(
  satellites: Satellites,
  result: { readonly kind: 'sgp4' | 'bulk'; readonly k: number },
  jdTdb: number,
): string | null {
  const { jdUtc } = satelliteInstant(jdTdb);
  if (result.kind === 'bulk') {
    return Math.abs(jdUtc - satellites.info.referenceJdUtc) <= BULK_WINDOW_DAYS ? null : 'no elements';
  }
  const epoch = Date.parse(`${satellites.sgp4[result.k]!.omm.EPOCH}Z`) / 86_400_000 + 2440587.5;
  return Math.abs(jdUtc - epoch) <= NAMED_WINDOW_DAYS ? null : 'no elements';
}
