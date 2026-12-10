import { describe, expect, it } from 'vitest';

import type { EphemerisStore } from './ephemerisStore.ts';
import { CERES_SPUN_TURN_MIN, EXPANSE_OVERLAYS, EXPANSE_SHIPS, RING_GATE_DIAMETER_M } from './expanse.ts';
import { fictionBodyId, searchFiction, shipWorld, valueOf } from './fiction.ts';
import { Placed } from './fictionPlacement.ts';

const AU_KM = 149_597_870.7;

// The Expanse is left out for now (core/fiction.ts): its records are tested as expanse.ts gives them,
// and what needs them registered -- search -- is skipped until it is put back.
describe('The Expanse', () => {
  it('lays Ceres Station over the real Ceres, drawn as it is', () => {
    const station = EXPANSE_OVERLAYS.find((record) => record.id === 'ceres-station');
    expect(station?.anchor).toEqual({ kind: 'overlay', body: 'ceres' });
    // Its look the real body's: nothing is drawn over it, its orbit and size the real ones.
    expect(station?.look).toEqual({ kind: 'real' });
    expect(station?.radiusKm).toEqual({ silent: true });
    // The turn for the novel's 0.3 g at its surface, worked out and not drawn.
    expect(CERES_SPUN_TURN_MIN).toBeCloseTo(41.9, 1);
    expect(station?.facts.find((fact) => fact.label === 'Turns once in')?.value).toMatchObject({ value: '42 min', invented: true });
  });

  it('holds the Ring still two AU beyond Uranus’s orbit, its axis to the Sun', () => {
    const ring = EXPANSE_SHIPS.find((record) => record.id === 'the-ring')!;
    expect(ring.look.kind).toBe('gate');
    expect(valueOf(ring.lengthM)).toBe(RING_GATE_DIAMETER_M);
    expect(ring.placement?.kind).toBe('fixed');
    if (ring.placement?.kind !== 'fixed') return;
    expect(valueOf(ring.placement.distanceAu)).toBeCloseTo(21.19, 2);
    expect(ring.placement.longitudeDeg).toMatchObject({ invented: true });
    expect(shipWorld(ring)).toBeNull();

    const placed = new Placed(ring, fictionBodyId('the-ring'), 'sun', ring.placement, {} as EphemerisStore);
    const a = placed.state(2_451_545)!;
    const b = placed.state(2_461_000)!;
    // Still: the same place ten thousand days on, and no speed.
    expect(b.position).toEqual(a.position);
    expect(Math.hypot(a.velocity.x, a.velocity.y, a.velocity.z)).toBe(0);
    expect(Math.hypot(a.position.x, a.position.y, a.position.z) / AU_KM).toBeCloseTo(21.19, 2);
    expect(Math.abs(a.position.z)).toBeLessThan(1e-6);
    // Its up (its axis) to the Sun; what leads across it.
    const bow = { x: 0, y: 0, z: 0 };
    placed.pose(2_451_545, bow);
    const r = Math.hypot(a.position.x, a.position.y, a.position.z);
    const up = placed.up;
    expect(up.x * a.position.x + up.y * a.position.y + up.z * a.position.z).toBeCloseTo(-r, 0);
    expect(bow.x * up.x + bow.y * up.y + bow.z * up.z).toBeCloseTo(0, 9);
    // Framed from its sunward face, nearer than six of its sizes.
    const framing = placed.framing()!;
    expect(framing.km).toBeCloseTo(1.3 * (RING_GATE_DIAMETER_M / 1000), 6);
    const [dx, dy, dz] = framing.view.direction;
    expect(dx * up.x + dy * up.y + dz * up.z).toBeGreaterThan(0.8);
  });

  it.skip('is found by its works’ names', () => {
    expect(searchFiction('sol gate').map((entry) => entry.id)).toEqual(['the-ring']);
    expect(searchFiction('the expanse').map((entry) => entry.id).sort()).toEqual(['ceres-station', 'the-ring']);
    expect(searchFiction('corey').map((entry) => entry.id).sort()).toEqual(['ceres-station', 'the-ring']);
  });
});
