import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { fictionEntry, fictionRecord, inFictionGalaxy, fictionBodyId, valueOf, type FictionStarRecord } from './fiction.ts';
import { GARGANTUA_RS_KM, INTERSTELLAR_GALAXY, INTERSTELLAR_GALAXY_RULE } from './interstellar.ts';
import { idSeed } from './seeded.ts';
import { LY_KM, PC_KM } from './starWars.ts';

const AU_KM = 149_597_870.7;
const L_SUN_W = 3.828e26;
const SIGMA = 5.670374e-8;

const gargantua = fictionEntry('gargantua') as FictionStarRecord;

describe('Gargantua’s galaxy, picked from the catalogue', () => {
  const dir = join(import.meta.dirname, '../../public/data/laniakea');
  const present = existsSync(join(dir, 'galaxies.bin')) && existsSync(join(dir, 'details.bin'));

  it.skipIf(!present)('comes out of Laniakea’s data by its rule and seed', () => {
    const buf = readFileSync(join(dir, 'galaxies.bin'));
    const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
    const n = f.length / 12;
    const details = readFileSync(join(dir, 'details.bin'));
    const pgc = new Uint32Array(details.buffer.slice(details.byteOffset, details.byteOffset + 4 * n));
    const rule = INTERSTELLAR_GALAXY_RULE;
    const wantedPc = (rule.diameterLy * LY_KM) / PC_KM;
    const candidates: number[] = [];
    for (let k = 0; k < n; k += 1) {
      const r = 12 * k;
      const t = f[r + 9]!;
      const flags = f[r + 10]!;
      // Own Cosmicflows-4 distance (LANIAKEA_FLAGS.DISTANCE_OWN), a position angle and an inclination.
      if (!(t >= rule.tMin && t < rule.tMax) || (flags & 4) === 0 || pgc[k] === 0) continue;
      if (![f[r + 5]!, f[r + 7]!, f[r + 8]!].every(Number.isFinite)) continue;
      const d25 = (2 * f[r + 5]!) / rule.halfLightPerR25;
      if (Math.abs(d25 / wantedPc - 1) > rule.tolerance) continue;
      candidates.push(k);
    }
    candidates.sort((a, b) => pgc[a]! - pgc[b]!);
    expect(candidates.length).toBe(rule.candidates);
    const k = candidates[idSeed(rule.seedId) % candidates.length]!;
    expect(pgc[k]).toBe(INTERSTELLAR_GALAXY.pgc);
    expect(f[12 * k]).toBe(INTERSTELLAR_GALAXY.positionPc.x);
    expect(f[12 * k + 1]).toBe(INTERSTELLAR_GALAXY.positionPc.y);
    expect(f[12 * k + 2]).toBe(INTERSTELLAR_GALAXY.positionPc.z);
    expect(f[12 * k + 7]).toBeCloseTo(INTERSTELLAR_GALAXY.positionAngleDeg, 2);
    expect(f[12 * k + 8]).toBeCloseTo(INTERSTELLAR_GALAXY.inclinationDeg, 4);
  });
});

describe('Gargantua and its worlds', () => {
  it('is a black hole at the centre of its galaxy, its worlds with it, none of it in ours', () => {
    expect(gargantua.blackHole?.planeOf).toBe('miller');
    expect(gargantua.galaxyCentre?.pgc).toBe(INTERSTELLAR_GALAXY.pgc);
    expect(valueOf(gargantua.massSun)).toBe(1e8);
    for (const id of ['gargantua', 'miller', 'mann', 'edmunds']) expect(inFictionGalaxy(fictionBodyId(id)), id).toBe(true);
    // Its horizon drawn: a non-spinning hole's, 295 million km.
    expect(GARGANTUA_RS_KM / 1e6).toBeCloseTo(295.3, 1);
  });

  it('keeps Miller’s world outside the innermost stable orbit and inside the disc’s edge', () => {
    const inner = valueOf(gargantua.blackHole!.discInnerRs)!;
    const miller = valueOf(fictionRecord('miller')!.orbit.semiMajorAxisKm)! / GARGANTUA_RS_KM;
    expect(miller).toBeGreaterThan(3);
    expect(miller).toBeLessThan(inner);
    // Time there against far off, on a circular orbit about a non-spinning hole: 1.39, as its page says.
    expect(1 / Math.sqrt(1 - 1.5 / miller)).toBeCloseTo(1.39, 2);
  });

  it('puts Edmunds’ world where the disc gives Earth’s sunlight, Mann’s where it gives a ninth', () => {
    const inner = valueOf(gargantua.blackHole!.discInnerRs)!;
    const outer = valueOf(gargantua.blackHole!.discOuterRs)!;
    const t = valueOf(gargantua.temperatureK)!;
    const rsM = GARGANTUA_RS_KM * 1000;
    // Both faces of the disc at its temperature.
    const suns = (SIGMA * t ** 4 * 2 * Math.PI * (outer ** 2 - inner ** 2) * rsM ** 2) / L_SUN_W;
    expect(suns / 1e6).toBeCloseTo(4.36, 2);
    const au = (id: string): number => valueOf(fictionRecord(id)!.orbit.semiMajorAxisKm)! / AU_KM;
    expect(au('edmunds') / Math.sqrt(suns)).toBeCloseTo(1, 2);
    expect(au('mann') / au('edmunds')).toBeCloseTo(3, 2);
  });
});
