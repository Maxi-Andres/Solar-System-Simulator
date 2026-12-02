import { describe, expect, it } from 'vitest';

import { BRIGHT_STARS, brightStarOf, discRadiusKm, spinPoleRaDec } from './brightStars.ts';

describe('the famous stars', () => {
  it('are the checklist’s, each once, joined by its Hipparcos number', () => {
    expect(BRIGHT_STARS.map((star) => star.name)).toEqual([
      'Polaris',
      'Deneb',
      'Altair',
      'Spica',
      'Regulus',
      'Fomalhaut',
      'Mira',
      'Algol',
      'Castor',
      'Alnitak',
      'Alnilam',
      'Mintaka',
      'Canopus',
      'Arcturus',
      'Aldebaran',
      'Betelgeuse',
      'Rigel',
      'Antares',
      'Vega',
      'Achernar',
    ]);
    expect(new Set(BRIGHT_STARS.map((star) => star.hip)).size).toBe(BRIGHT_STARS.length);
    expect(brightStarOf(['HR 424', 'Alpha Ursae Minoris Aa', 'HIP 11767'])?.name).toBe('Polaris');
    expect(brightStarOf(['HR 2491', 'HIP 32349'])).toBeNull();
    expect(brightStarOf(['Gaia DR3 1'])).toBeNull();
  });

  it('each name a source and say why it is known', () => {
    for (const star of BRIGHT_STARS) {
      expect(star.reference, star.name).toMatch(/\d{4}/);
      expect(star.note.length, star.name).toBeGreaterThan(30);
      expect(star.rows.length, star.name).toBeGreaterThan(0);
    }
  });

  it('draw a disc for every star whose size is its own, and leave close multiples points', () => {
    const drawn = BRIGHT_STARS.filter((star) => star.disc !== undefined).map((star) => star.name);
    expect(drawn).toEqual(expect.arrayContaining(['Fomalhaut', 'Canopus', 'Betelgeuse', 'Vega', 'Polaris', 'Deneb']));
    for (const multiple of ['Spica', 'Algol', 'Castor', 'Alnitak', 'Alnilam', 'Mintaka']) expect(drawn).not.toContain(multiple);
  });

  it('size a disc at the distance it is drawn at, so it looks the size it was measured', () => {
    // Canopus: 7.184 mas at 94.8 pc is Domiciano de Souza et al.'s 73.2 R☉.
    expect(discRadiusKm({ angularDiameterMas: 7.184, massSun: null }, 94.787) / 695_700).toBeCloseTo(73.2, 1);
    expect(discRadiusKm({ radiusSun: 2, massSun: null }, 1000)).toBe(2 * 695_700);
  });

  it('flatten the fast rotators, their poles where they were imaged', () => {
    const spun = BRIGHT_STARS.filter((star) => star.spin !== undefined).map((star) => star.name);
    expect(spun).toEqual(['Altair', 'Regulus', 'Vega', 'Achernar']);
    // A pole seen edge-on at PA 0 is the sky's north at the star; seen end-on, it points at us.
    const star = { x: 1, y: 0, z: 0 };
    const north = spinPoleRaDec(star, { polarOverEquatorial: 1, inclinationDeg: 90, poleAngleDeg: 0, periodHours: 1 });
    expect(north.decDeg).toBeCloseTo(90 - 0, 6);
    const toward = spinPoleRaDec(star, { polarOverEquatorial: 1, inclinationDeg: 0, poleAngleDeg: 0, periodHours: 1 });
    expect(toward.raDeg).toBeCloseTo(180, 6);
    expect(toward.decDeg).toBeCloseTo(0, 6);
    // At PA 90 the pole lies east on the sky: at RA 0, Dec 0 that is RA 90.
    const east = spinPoleRaDec(star, { polarOverEquatorial: 1, inclinationDeg: 90, poleAngleDeg: 90, periodHours: 1 });
    expect(east.raDeg).toBeCloseTo(90, 6);
  });

  it('say where a distance is in doubt: Polaris, Deneb and the Belt', () => {
    const doubted = BRIGHT_STARS.filter((star) => star.distanceNote !== null).map((star) => star.name);
    expect(doubted).toEqual(expect.arrayContaining(['Polaris', 'Deneb', 'Alnitak', 'Alnilam', 'Mintaka']));
  });

  it('name whose distance each Belt star is drawn at, all three being published ones', () => {
    const belt = BRIGHT_STARS.filter((star) => ['Alnitak', 'Alnilam', 'Mintaka'].includes(star.name));
    expect(belt.map((star) => star.distanceSource !== undefined)).toEqual([true, true, true]);
  });
});
