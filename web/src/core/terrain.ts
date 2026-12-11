import type { BodyId } from '@sss/tools/types';

/**
 * The ground about the rovers on Mars, as it is: heights and an orthophoto from HiRISE over a
 * box about each rover and InSight, and coarser heights about the box from the global MOLA-HRSC blend --
 * built by models-source/mars-terrain/build.mjs into web/public/terrain/<site>/.
 *
 * The planet is drawn as a smooth ellipsoid; Gale's floor is 4.5 km below it and Mount Sharp
 * rises 5 km from that floor. So the ground here is drawn relative to the box's own mean height,
 * the reference: each place stands above the ellipsoid by its height over the reference, times
 * a weight that is 1 near the box and falls to 0 between FLAT_FROM_DEG and FLAT_AT_DEG from its
 * middle -- before the edge of the patch of ground drawn about a craft (surfaceGround.ts), which
 * is the ellipsoid there. Inside the box the heights are the fine ones, blended into the coarse
 * over the last BLEND_M to its edge, so the two meet.
 *
 * What a craft stands on is the surface the mesh draws: each cell of the fine grid two
 * triangles, split on the same diagonal, the height read off the one the place is in.
 */

export interface TerrainSite {
  readonly id: string;
  readonly host: BodyId;
  readonly latMinDeg: number;
  readonly latMaxDeg: number;
  readonly lonMinDeg: number;
  readonly lonMaxDeg: number;
}

/** The sites, as the build cut them -- known before any file is fetched. */
export const TERRAIN_SITES: readonly TerrainSite[] = [
  // Curiosity, in Gale crater.
  { id: 'gale', host: 'mars', latMinDeg: -4.875, latMaxDeg: -4.556, lonMinDeg: 137.327, lonMaxDeg: 137.478 },
  // Perseverance and Ingenuity, in and west of Jezero crater.
  { id: 'jezero', host: 'mars', latMinDeg: 18.395, latMaxDeg: 18.53, lonMinDeg: 77.19, lonMaxDeg: 77.49 },
  // Spirit, Opportunity and InSight, 2.5 km about each every way, cut to the HiRISE team's
  // terrain model there (models-source/mars-terrain/hirise.mjs). Longitudes 0-360 east.
  // Spirit, at Troy beside Home Plate.
  { id: 'spirit', host: 'mars', latMinDeg: -14.64978, latMaxDeg: -14.56542, lonMinDeg: 175.48541, lonMaxDeg: 175.55479 },
  // Opportunity, in Perseverance Valley on Endeavour crater's western rim.
  { id: 'opportunity', host: 'mars', latMinDeg: -2.37658, latMaxDeg: -2.29222, lonMinDeg: 354.60879, lonMaxDeg: 354.6887 },
  // InSight, on Elysium Planitia.
  { id: 'insight', host: 'mars', latMinDeg: 4.46021, latMaxDeg: 4.54456, lonMinDeg: 135.58114, lonMaxDeg: 135.66575 },
  // The Moon's landing sites the LRO camera team modelled, 2.5 km about each every way, cut to
  // the model (models-source/moon-terrain). Longitudes 0-360 east, as the sites'.
  // Apollo 11.
  { id: 'apollo-11', host: 'moon', latMinDeg: 0.59172, latMaxDeg: 0.7566, lonMinDeg: 23.39069, lonMaxDeg: 23.5115 },
  // Apollo 12.
  { id: 'apollo-12', host: 'moon', latMinDeg: -3.05233, latMaxDeg: -2.96224, lonMinDeg: 336.49554, lonMaxDeg: 336.61506 },
  // Apollo 14.
  { id: 'apollo-14', host: 'moon', latMinDeg: -3.72833, latMaxDeg: -3.56345, lonMinDeg: 342.47165, lonMaxDeg: 342.61067 },
  // Apollo 15.
  { id: 'apollo-15', host: 'moon', latMinDeg: 26.04995, latMaxDeg: 26.21483, lonMinDeg: 3.54147, lonMaxDeg: 3.69009 },
  // Apollo 16.
  { id: 'apollo-16', host: 'moon', latMinDeg: -9.05584, latMaxDeg: -8.89096, lonMinDeg: 15.41763, lonMaxDeg: 15.58457 },
  // Apollo 17.
  { id: 'apollo-17', host: 'moon', latMinDeg: 20.10866, latMaxDeg: 20.27354, lonMinDeg: 30.68446, lonMaxDeg: 30.86014 },
  // Lunokhod 2.
  { id: 'lunokhod-2', host: 'moon', latMinDeg: 25.74986, latMaxDeg: 25.91474, lonMinDeg: 30.8306, lonMaxDeg: 31.0138 },
  // Chang'e 3.
  { id: 'change-3', host: 'moon', latMinDeg: 44.03896, latMaxDeg: 44.20384, lonMinDeg: 340.37345, lonMaxDeg: 340.60315 },
  // Chang'e 4.
  { id: 'change-4', host: 'moon', latMinDeg: -45.53854, latMaxDeg: -45.37366, lonMinDeg: 177.47097, lonMaxDeg: 177.70603 },
  // Chang'e 6.
  { id: 'change-6', host: 'moon', latMinDeg: -41.72094, latMaxDeg: -41.55606, lonMinDeg: 205.90448, lonMaxDeg: 206.12512 },
];

/** Over how much of the box's edge its fine heights are blended into the coarse ones, metres. */
export const BLEND_M = 1500;

/**
 * Between these distances from the box's middle, degrees of arc on the ground, the heights are
 * brought down to the ellipsoid. A craft's patch reaches a degree of latitude and longitude every
 * way from it, so its nearest edge is at least 0.81 degrees from the middle of either box.
 */
export const FLAT_FROM_DEG = 0.45;
export const FLAT_AT_DEG = 0.8;

/**
 * How far below the coarse ground the patch is drawn inside the box, metres, where the fine
 * ground covers it: the coarse heights, averaged over 600 m, can stand above a narrow valley.
 * It sinks that far over the same BLEND_M from the edge, as the fine heights part from the
 * coarse: at the edge the two grounds meet.
 */
export const SINK_M = 300;

/** A site's terrain.json, as the build writes it. */
export interface TerrainHeader {
  readonly site: string;
  readonly latMinDeg: number;
  readonly latMaxDeg: number;
  readonly lonMinDeg: number;
  readonly lonMaxDeg: number;
  readonly rows: number;
  readonly columns: number;
  readonly heightMinM: number;
  readonly heightStepM: number;
  readonly orthoWidth: number;
  readonly orthoHeight: number;
  readonly orthoColour: boolean;
  readonly contextLatMaxDeg: number;
  readonly contextLonMinDeg: number;
  readonly contextStepDeg: number;
  readonly contextSide: number;
}

export interface Terrain extends TerrainSite {
  readonly rows: number;
  readonly columns: number;
  /** Each point of the fine grid's height above the ellipsoid as drawn, metres. */
  readonly liftM: Float32Array;
  /** The box's mean height, metres, which is drawn on the ellipsoid. */
  readonly referenceM: number;
  /** The coarse heights about the box, metres, rows north to south. */
  readonly context: {
    readonly latMaxDeg: number;
    readonly lonMinDeg: number;
    readonly stepDeg: number;
    readonly side: number;
    readonly heightsM: Int16Array;
  };
  /** The orthophoto's URL. */
  readonly orthoUrl: string;
  /** Metres in a degree of latitude, on the host. */
  readonly metresPerDeg: number;
}

/** The site whose box holds a place, or null. */
export function terrainSiteAt(host: BodyId, latitudeDeg: number, longitudeDeg: number): TerrainSite | null {
  for (const site of TERRAIN_SITES) {
    if (site.host === host && inBox(site, latitudeDeg, longitudeDeg)) {
      return site;
    }
  }
  return null;
}

export function inBox(site: TerrainSite, latitudeDeg: number, longitudeDeg: number): boolean {
  return (
    latitudeDeg >= site.latMinDeg &&
    latitudeDeg <= site.latMaxDeg &&
    longitudeDeg >= site.lonMinDeg &&
    longitudeDeg <= site.lonMaxDeg
  );
}

function smoothstep(t: number): number {
  const s = Math.max(0, Math.min(1, t));
  return s * s * (3 - 2 * s);
}

/** 1 near the box, 0 from FLAT_AT_DEG of arc from its middle. */
export function outerWeight(site: TerrainSite, latitudeDeg: number, longitudeDeg: number): number {
  const midLat = (site.latMinDeg + site.latMaxDeg) / 2;
  const midLon = (site.lonMinDeg + site.lonMaxDeg) / 2;
  const dLat = latitudeDeg - midLat;
  const dLon = (longitudeDeg - midLon) * Math.cos((midLat * Math.PI) / 180);
  const distance = Math.sqrt(dLat * dLat + dLon * dLon);
  return 1 - smoothstep((distance - FLAT_FROM_DEG) / (FLAT_AT_DEG - FLAT_FROM_DEG));
}

/** The coarse height at a place, metres, read between its four nearest points; null outside. */
export function contextHeightM(terrain: Pick<Terrain, 'context'>, latitudeDeg: number, longitudeDeg: number): number | null {
  const { latMaxDeg, lonMinDeg, stepDeg, side, heightsM } = terrain.context;
  const fy = (latMaxDeg - latitudeDeg) / stepDeg;
  const fx = (longitudeDeg - lonMinDeg) / stepDeg;
  if (fy < 0 || fx < 0 || fy > side - 1 || fx > side - 1) {
    return null;
  }
  const row = Math.min(side - 2, Math.floor(fy));
  const column = Math.min(side - 2, Math.floor(fx));
  const t = fy - row;
  const s = fx - column;
  const at = (r: number, c: number): number => heightsM[r * side + c]!;
  return (
    (1 - t) * ((1 - s) * at(row, column) + s * at(row, column + 1)) +
    t * ((1 - s) * at(row + 1, column) + s * at(row + 1, column + 1))
  );
}

/**
 * A site's terrain from its files. `hostRadiusKm` turns the box's degrees into metres for the
 * blend at its edge.
 */
export function buildTerrain(
  site: TerrainSite,
  header: TerrainHeader,
  heights: Uint16Array,
  context: Int16Array,
  orthoUrl: string,
  hostRadiusKm: number,
): Terrain {
  const { rows, columns } = header;
  if (heights.length !== rows * columns) {
    throw new Error(`${site.id}: ${heights.length} heights for a ${columns} x ${rows} grid`);
  }
  if (context.length !== header.contextSide * header.contextSide) {
    throw new Error(`${site.id}: ${context.length} heights about it for a ${header.contextSide}-square grid`);
  }
  const contextGrid = {
    latMaxDeg: header.contextLatMaxDeg,
    lonMinDeg: header.contextLonMinDeg,
    stepDeg: header.contextStepDeg,
    side: header.contextSide,
    heightsM: context,
  };
  let sum = 0;
  for (const v of heights) {
    sum += v;
  }
  const referenceM = header.heightMinM + (sum / heights.length) * header.heightStepM;

  const metresPerDeg = (hostRadiusKm * 1000 * Math.PI) / 180;
  const latMid = ((site.latMinDeg + site.latMaxDeg) / 2) * (Math.PI / 180);
  const heightM = (site.latMaxDeg - site.latMinDeg) * metresPerDeg;
  const widthM = (site.lonMaxDeg - site.lonMinDeg) * metresPerDeg * Math.cos(latMid);
  const liftM = new Float32Array(rows * columns);
  for (let row = 0; row < rows; row += 1) {
    const lat = site.latMaxDeg - ((site.latMaxDeg - site.latMinDeg) * row) / (rows - 1);
    const y = (row / (rows - 1)) * heightM;
    for (let column = 0; column < columns; column += 1) {
      const lon = site.lonMinDeg + ((site.lonMaxDeg - site.lonMinDeg) * column) / (columns - 1);
      const x = (column / (columns - 1)) * widthM;
      const k = row * columns + column;
      const fine = header.heightMinM + heights[k]! * header.heightStepM;
      const coarse = contextHeightM({ context: contextGrid }, lat, lon) ?? fine;
      const f = smoothstep(Math.min(x, widthM - x, y, heightM - y) / BLEND_M);
      liftM[k] = outerWeight(site, lat, lon) * (coarse + f * (fine - coarse) - referenceM);
    }
  }
  return { ...site, rows, columns, liftM, referenceM, context: contextGrid, orthoUrl, metresPerDeg };
}

/**
 * How far above the ellipsoid the fine ground is drawn at a place, metres, or null outside the
 * box. Read off the triangle of the mesh the place falls in -- see terrainMesh.ts, which splits
 * each cell from its south-west corner to its north-east.
 */
export function terrainLiftM(terrain: Terrain, latitudeDeg: number, longitudeDeg: number): number | null {
  if (!inBox(terrain, latitudeDeg, longitudeDeg)) {
    return null;
  }
  const { rows, columns, liftM } = terrain;
  const fy = ((terrain.latMaxDeg - latitudeDeg) / (terrain.latMaxDeg - terrain.latMinDeg)) * (rows - 1);
  const fx = ((longitudeDeg - terrain.lonMinDeg) / (terrain.lonMaxDeg - terrain.lonMinDeg)) * (columns - 1);
  const row = Math.min(rows - 2, Math.floor(fy));
  const column = Math.min(columns - 2, Math.floor(fx));
  const t = fy - row; // toward the next row, south
  const s = fx - column; // toward the next column, east
  const a = liftM[row * columns + column]!; // north-west
  const b = liftM[(row + 1) * columns + column]!; // south-west
  const c = liftM[row * columns + column + 1]!; // north-east
  const d = liftM[(row + 1) * columns + column + 1]!; // south-east
  // The triangles a-b-c and c-b-d, split on b-c.
  return s + t <= 1 ? a + s * (c - a) + t * (b - a) : d + (1 - s) * (b - d) + (1 - t) * (c - d);
}

/**
 * How far above the ellipsoid the coarse ground about the box is drawn at a place, metres: the
 * patch's height there. Inside the box, where the fine ground covers it, SINK_M lower.
 */
export function surroundLiftM(terrain: Terrain, latitudeDeg: number, longitudeDeg: number): number {
  const weight = outerWeight(terrain, latitudeDeg, longitudeDeg);
  const coarse = weight === 0 ? null : contextHeightM(terrain, latitudeDeg, longitudeDeg);
  const lift = coarse === null ? 0 : weight * (coarse - terrain.referenceM);
  const inside = depthInsideM(terrain, latitudeDeg, longitudeDeg);
  return inside > 0 ? lift - SINK_M * smoothstep(inside / BLEND_M) : lift;
}

/** How far inside the box a place is, metres: 0 or less outside it. */
export function depthInsideM(terrain: Terrain, latitudeDeg: number, longitudeDeg: number): number {
  const cos = Math.cos((((terrain.latMinDeg + terrain.latMaxDeg) / 2) * Math.PI) / 180);
  return Math.min(
    (latitudeDeg - terrain.latMinDeg) * terrain.metresPerDeg,
    (terrain.latMaxDeg - latitudeDeg) * terrain.metresPerDeg,
    (longitudeDeg - terrain.lonMinDeg) * terrain.metresPerDeg * cos,
    (terrain.lonMaxDeg - longitudeDeg) * terrain.metresPerDeg * cos,
  );
}
