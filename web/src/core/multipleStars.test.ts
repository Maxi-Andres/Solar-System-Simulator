import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  catalogueDistancePc,
  matchMultipleStar,
  memberPhotometry,
  memberRadiusKm,
  membersOf,
  memberState,
  MULTIPLE_STARS,
  systemBarycentreState,
  withMemberNames,
} from './multipleStars.ts';
import { searchNames } from './beltNames.ts';
import { matchOrbitingStar, orbitingStarSize } from './orbitingStars.ts';
import { julianEpochJd } from './skyOrbit.ts';
import { indexStarNames, starState } from './stars3d.ts';

const DATA = join(import.meta.dirname, '../../public/data/stars3d');
const PARSEC_KM = 30_856_775_814_913.673;
const AU_KM = 149_597_870.7;

/** The catalogue's record of a star, by a designation it carries. */
function catalogueRecord(designation: string): Float32Array {
  const names = JSON.parse(readFileSync(join(DATA, 'names.json'), 'utf8')) as {
    designations: (string[] | null)[];
    tier: number[];
    index: number[];
  };
  const k = names.designations.findIndex((list) => list?.includes(designation) === true);
  expect(k, designation).toBeGreaterThanOrEqual(0);
  const tier = readFileSync(join(DATA, `tier-${names.tier[k]}.bin`));
  const offset = names.index[k]! * 40;
  return new Float32Array(tier.buffer.slice(tier.byteOffset + offset, tier.byteOffset + offset + 40));
}

const DESIGNATIONS: Record<string, string> = {
  spica: 'HIP 65474',
  capella: 'HIP 24608',
  castor: 'HIP 36850',
  algol: 'HIP 14576',
  alnitak: 'HIP 26727',
  procyon: 'alf CMi A',
  polaris: 'HIP 11767',
  '36-oph': 'HIP 84405',
};

describe('the multiple stars', () => {
  it('each hold its catalogue record as the file has it, and are matched by it alone', () => {
    for (const system of MULTIPLE_STARS) {
      const record = catalogueRecord(DESIGNATIONS[system.id]!);
      for (let k = 0; k < 8; k += 1) expect(Math.fround(system.record[k]!), `${system.id} ${k}`).toBe(record[k]);
      const at = { x: record[0]!, y: record[1]!, z: record[2]! };
      expect(matchMultipleStar(at)?.id).toBe(system.id);
      expect(matchOrbitingStar(at)).toBe(`multiple:${system.id}`);
    }
    expect(matchMultipleStar({ x: 1, y: 1, z: 1 })).toBeNull();
  });

  it('give every star a size, a mass and a temperature', () => {
    for (const system of MULTIPLE_STARS) {
      for (const star of membersOf(system)) {
        expect(star.massSun, star.name).toBeGreaterThan(0);
        expect(memberRadiusKm(system, star), star.name).toBeGreaterThan(0);
        expect(star.temperatureK, star.name).toBeGreaterThan(2000);
      }
    }
  });

  it('keep the barycentre where the stars weigh', () => {
    const jd = julianEpochJd(2026.9);
    for (const system of MULTIPLE_STARS) {
      const bary = systemBarycentreState(system, jd).position;
      let mass = 0;
      const sum = { x: 0, y: 0, z: 0 };
      for (const star of membersOf(system)) {
        const p = memberState(system, star.key, jd).position;
        sum.x += star.massSun * (p.x - bary.x);
        sum.y += star.massSun * (p.y - bary.y);
        sum.z += star.massSun * (p.z - bary.z);
        mass += star.massSun;
      }
      expect(Math.hypot(sum.x, sum.y, sum.z) / mass, system.id).toBeLessThan(1);
    }
  });

  it('put the star a record follows where the record has it at its astrometry’s epoch', () => {
    for (const system of MULTIPLE_STARS) {
      const follows = system.recordFollows;
      if (follows === 'barycentre') continue;
      // Hipparcos's 1991.25, or Gaia's 2016.0 for 36 Ophiuchi B.
      const epoch = julianEpochJd(follows.epochYear ?? 1991.25);
      const record = new Float32Array(system.record);
      const there = starState(record, 0, epoch).position;
      // Procyon A, Polaris Aa, 36 Oph B: the star; Castor: its A pair, Aa within its 8 mas orbit.
      const key = follows.part === 's' ? 'B' : membersOf(system)[0]!.key;
      const star = memberState(system, key, epoch).position;
      const apartAu = Math.hypot(star.x - there.x, star.y - there.y, star.z - there.z) / AU_KM;
      expect(apartAu, system.id).toBeLessThan(system.id === 'castor' ? 0.2 : system.id === 'alnitak' ? 4 : 1e-6);
    }
  });

  it('stand apart on the sky by the measured angles, at the catalogue’s distance', () => {
    // Procyon B, Bond et al.'s orbit: 15.11 AU at their 285 mas; here the angle at 284.56.
    const procyon = MULTIPLE_STARS.find((system) => system.id === 'procyon')!;
    const jd = julianEpochJd(2026.9);
    const a = memberState(procyon, 'A', jd).position;
    const b = memberState(procyon, 'B', jd).position;
    const apartAu = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) / AU_KM;
    const aAu = 4.3075 * catalogueDistancePc(procyon);
    expect(apartAu).toBeGreaterThan(aAu * (1 - 0.39785) - 1e-6);
    expect(apartAu).toBeLessThan(aAu * (1 + 0.39785) + 1e-6);
    // Castor A and B, 459 years about each other, some 100 AU apart.
    const castor = MULTIPLE_STARS.find((system) => system.id === 'castor')!;
    const aa = memberState(castor, 'Aa', jd).position;
    const ba = memberState(castor, 'Ba', jd).position;
    expect(Math.hypot(aa.x - ba.x, aa.y - ba.y, aa.z - ba.z) / AU_KM).toBeGreaterThan(50);
    expect(Math.hypot(aa.x - ba.x, aa.y - ba.y, aa.z - ba.z) / AU_KM).toBeLessThan(150);
  });

  it('eclipse Algol when Kreiner’s elements say: its dim subgiant in front at primary minimum', () => {
    const algol = MULTIPLE_STARS.find((system) => system.id === 'algol')!;
    const toward = new Float32Array(algol.record);
    const n = Math.hypot(toward[0]!, toward[1]!, toward[2]!);
    const away = (key: string, jd: number): number => {
      const p = memberState(algol, key, jd).position;
      return (p.x * toward[0]! + p.y * toward[1]! + p.z * toward[2]!) / n;
    };
    // The primary minimum of 3 December 2026, HJD 2461377.450 (E = 3096).
    const minimum = 2_452_500.172 + 3096 * 2.867338;
    expect(away('Aa2', minimum)).toBeLessThan(away('Aa1', minimum));
    const sky = (key: string): number[] => {
      const p = memberState(algol, key, minimum).position;
      const d = (p.x * toward[0]! + p.y * toward[1]! + p.z * toward[2]!) / n;
      return [p.x - (d * toward[0]!) / n, p.y - (d * toward[1]!) / n, p.z - (d * toward[2]!) / n];
    };
    const [a, b] = [sky('Aa1'), sky('Aa2')];
    // In front, on the sky within the two stars' radii: an eclipse (inclination 98.7°).
    const apartKm = Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
    expect(apartKm).toBeLessThan((2.73 + 3.48) * 695_700);
  });

  it('shine together as the catalogue’s one point does', () => {
    // Each star's light from its size and temperature; together within 0.6 of the record's
    // magnitude (Spica, two hot stars a blackbody undercounts the least well, 0.55).
    for (const system of MULTIPLE_STARS) {
      let flux = 0;
      for (const star of membersOf(system)) flux += 10 ** (-0.4 * memberPhotometry(system, star).absoluteV);
      expect(Math.abs(-2.5 * Math.log10(flux) - system.record[6]!), system.id).toBeLessThan(0.6);
    }
  });

  it('are found by their stars’ names: "Procyon B" is Procyon', () => {
    const names = JSON.parse(readFileSync(join(DATA, 'names.json'), 'utf8')) as Parameters<typeof indexStarNames>[0];
    const index = withMemberNames(indexStarNames(names));
    for (const [typed, found] of [
      ['Procyon B', 'Procyon'],
      ['Castor Bb', 'Castor'],
      ['Algol Aa2', 'Algol'],
    ] as const) {
      const best = searchNames(index, typed, 1)[0];
      expect(best === undefined ? null : names.display[best.k], typed).toBe(found);
    }
  });

  it('size the catalogue star by its paper, scaled to the catalogue’s distance', () => {
    const polaris = MULTIPLE_STARS.find((system) => system.id === 'polaris')!;
    expect(orbitingStarSize('multiple:polaris').radiusSun).toBeCloseTo((46.27 * catalogueDistancePc(polaris)) / 136.9, 6);
    expect(catalogueDistancePc(polaris) * PARSEC_KM).toBeGreaterThan(0);
  });
});
