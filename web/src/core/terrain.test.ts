import { describe, expect, it } from 'vitest';

import {
  buildTerrain,
  FLAT_AT_DEG,
  SINK_M,
  surroundLiftM,
  terrainLiftM,
  terrainSiteAt,
  TERRAIN_SITES,
  type TerrainHeader,
} from './terrain.ts';

const MARS_RADIUS_KM = 3396.19;

/** A box 0.2 degrees a side at the equator -- 11.9 km -- its grid 5 by 5. */
const SITE = { id: 'test', host: 'mars', latMinDeg: -0.1, latMaxDeg: 0.1, lonMinDeg: 10, lonMaxDeg: 10.2 } as const;

function header(rows: number, columns: number): TerrainHeader {
  return {
    site: SITE.id,
    ...SITE,
    rows,
    columns,
    heightMinM: -4000,
    heightStepM: 0.1,
    orthoWidth: 4,
    orthoHeight: 4,
    orthoColour: true,
    // The ground about it: 3 x 3 points 0.3 degrees apart, from 0.3 N and 9.8 E.
    contextLatMaxDeg: 0.3,
    contextLonMinDeg: 9.8,
    contextStepDeg: 0.3,
    contextSide: 3,
  };
}

/** The ground about the box, all of it 3990 m below the datum: 90 m below the box's heights. */
const CONTEXT = new Int16Array(9).fill(-3990);

describe('the ground as it is', () => {
  it("draws the box's mean height on the ellipsoid, its edge brought to the coarse ground about it", () => {
    // Every point 3900 m below the datum.
    const terrain = buildTerrain(SITE, header(5, 5), new Uint16Array(25).fill(1000), CONTEXT, 'x.webp', MARS_RADIUS_KM);
    expect(terrain.referenceM).toBeCloseTo(-3900, 3);
    // The middle, 5.9 km from every edge: its own height, the reference.
    expect(terrain.liftM[12]).toBeCloseTo(0, 3);
    // The edges: the coarse ground's, 90 m lower.
    for (const k of [0, 2, 4, 10, 14, 20, 22, 24]) {
      expect(terrain.liftM[k]).toBeCloseTo(-90, 3);
    }
  });

  it('draws the coarse ground about the box, sunk under the box and flat far from it', () => {
    const terrain = buildTerrain(SITE, header(5, 5), new Uint16Array(25).fill(1000), CONTEXT, 'x.webp', MARS_RADIUS_KM);
    // Just outside the box: the coarse ground.
    expect(surroundLiftM(terrain, 0.2, 10.1)).toBeCloseTo(-90, 3);
    // At the box's edge, the two meet; inside, the patch is under the fine ground.
    expect(surroundLiftM(terrain, 0.1, 10.1)).toBeCloseTo(terrain.liftM[2]!, 3);
    expect(surroundLiftM(terrain, 0, 10.1)).toBeCloseTo(-90 - SINK_M, 3);
    // Far off, the ellipsoid.
    expect(surroundLiftM(terrain, 0, 10.1 + FLAT_AT_DEG + 0.01)).toBe(0);
  });

  it('reads a place off the triangle of the mesh it falls in, split south-west to north-east', () => {
    // A 2 x 2 grid: one cell. North-west 0 m, north-east 10, south-west 20, south-east 40, set
    // directly.
    const terrain = buildTerrain(SITE, header(2, 2), new Uint16Array(4), CONTEXT, 'x.webp', MARS_RADIUS_KM);
    const liftM = new Float32Array([0, 10, 20, 40]);
    const cell = { ...terrain, liftM };
    // The corners.
    expect(terrainLiftM(cell, 0.1, 10)).toBeCloseTo(0, 6);
    expect(terrainLiftM(cell, 0.1, 10.2)).toBeCloseTo(10, 6);
    expect(terrainLiftM(cell, -0.1, 10)).toBeCloseTo(20, 6);
    expect(terrainLiftM(cell, -0.1, 10.2)).toBeCloseTo(40, 6);
    // On the diagonal, the mean of its ends, south-west and north-east: not of all four.
    expect(terrainLiftM(cell, 0, 10.1)).toBeCloseTo(15, 6);
    // Toward the north-west corner, its triangle; toward the south-east, the other.
    expect(terrainLiftM(cell, 0.05, 10.05)).toBeCloseTo(0 + 0.25 * 10 + 0.25 * 20, 6);
    expect(terrainLiftM(cell, -0.05, 10.15)).toBeCloseTo(40 + 0.25 * (20 - 40) + 0.25 * (10 - 40), 6);
    // Outside the box, nothing.
    expect(terrainLiftM(cell, 0.2, 10.1)).toBeNull();
  });

  it('knows its sites before fetching them, and which holds each rover', () => {
    expect(TERRAIN_SITES.map((site) => site.id)).toEqual([
      'gale',
      'jezero',
      'spirit',
      'opportunity',
      'insight',
      'apollo-11',
      'apollo-12',
      'apollo-14',
      'apollo-15',
      'apollo-16',
      'apollo-17',
      'lunokhod-2',
      'change-3',
      'change-4',
      'change-6',
    ]);
    // Curiosity's landing, Bradbury, and Perseverance's, Octavia E. Butler.
    expect(terrainSiteAt('mars', -4.5895, 137.4417)?.id).toBe('gale');
    expect(terrainSiteAt('mars', 18.4446, 77.4509)?.id).toBe('jezero');
    // Spirit at Troy, Opportunity's last stop, InSight; Phoenix has no terrain model.
    expect(terrainSiteAt('mars', -14.6076, 175.529)?.id).toBe('spirit');
    expect(terrainSiteAt('mars', -2.3344, 354.651)?.id).toBe('opportunity');
    expect(terrainSiteAt('mars', 4.502384, 135.623447)?.id).toBe('insight');
    expect(terrainSiteAt('mars', 68.2188, 234.2508)).toBeNull();
    expect(terrainSiteAt('moon', -4.7, 137.4)).toBeNull();
    // Tranquility Base, Chang'e 4 on the far side; Chang'e 5 has no terrain model.
    expect(terrainSiteAt('moon', 0.67416, 23.47314)?.id).toBe('apollo-11');
    expect(terrainSiteAt('moon', -45.4561, 177.5885)?.id).toBe('change-4');
    expect(terrainSiteAt('moon', 43.0576, 308.0839)).toBeNull();
  });

  it('refuses heights that are not its grid', () => {
    expect(() => buildTerrain(SITE, header(5, 5), new Uint16Array(24), CONTEXT, 'x.webp', MARS_RADIUS_KM)).toThrow();
    expect(() => buildTerrain(SITE, header(5, 5), new Uint16Array(25), CONTEXT.subarray(1), 'x.webp', MARS_RADIUS_KM)).toThrow();
  });
});
