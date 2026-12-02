import type { CanonSource, FictionRecord, FictionValue, FictionWork } from './fiction.ts';

/**
 * Trisolaris (Phase F), the world of Liu Cixin's *The Three-Body Problem*, at the real Alpha Centauri,
 * where the novel puts it: a planet wandering among three suns, burnt and frozen by turns.
 *
 * **The novel's system is not the real one.** Its chaos needs three suns of a size near each other;
 * the real α Centauri is a close pair, A and B, 11 to 35 AU apart on an 80-year orbit, and Proxima a
 * red dwarf some 13,000 AU out, too faint and too far to stir a planet of either. A world close about
 * A or B goes round on a stable orbit. So it is drawn on one, about B -- A's habitable zone is
 * Polyphemus's, Avatar's -- and the novel's eras are in its panel, not its motion. Its size and orbit
 * are nowhere given: invented and said so.
 *
 * Types only from fiction.ts, which gathers these records: no import cycle.
 */

export const THREE_BODY: FictionWork = {
  title: 'The Three-Body Problem',
  creator: 'Liu Cixin',
  year: 2006,
  medium: 'novel',
};

const NOVEL: CanonSource = {
  short: 'The Three-Body Problem, 2006',
  full: 'Liu Cixin, The Three-Body Problem (2006; Ken Liu’s translation, 2014), as summaries give it',
  unverified: true,
};
const NETFLIX: CanonSource = {
  short: '3 Body Problem (Netflix), 2024',
  full: '3 Body Problem (Netflix, 2024), and Netflix’s Tudum pages',
};

function invented<T>(value: T, why: string): FictionValue<T> {
  return { value, invented: true, why };
}

const AU = 149_597_870.7;

const TRISOLARIS: FictionRecord = {
  id: 'trisolaris',
  name: 'Trisolaris',
  aliases: ['Trisolaran world', 'San-Ti homeworld', 'Three-Body world'],
  work: THREE_BODY,
  kind: 'planet',
  anchor: { kind: 'alphaCen', member: 'B' },
  anchorLine: 'Orbits the real α Centauri B',
  position: 'canon',
  look: { kind: 'world', palette: 'scorched', seed: 3000 },
  radiusKm: invented(6_371, 'Canon silent: Earth’s, as the novel’s game shows a world people walk on as on Earth.'),
  massEarth: invented(1, 'Canon silent: Earth’s, at Earth’s size.'),
  orbit: {
    // α Cen B gives half the Sun's light: Earth's falls at 0.71 AU.
    semiMajorAxisKm: invented(
      0.71 * AU,
      'The novel’s orbit is chaotic, among three suns; drawn instead where α Cen B gives Earth’s sunlight — the real system holds a planet there on a stable orbit.',
    ),
    eccentricity: invented(0.05, 'Canon silent.'),
    inclinationDeg: invented(79.32, 'Canon silent: in A and B’s own orbital plane.'),
    nodeDeg: invented(205.064, 'Canon silent: in A and B’s own orbital plane.'),
  },
  facts: [
    { label: 'Suns', value: { value: 'three', source: NOVEL } },
    {
      label: 'Eras',
      value: { value: 'stable and chaotic, by turns', source: NOVEL },
    },
    {
      label: 'From Earth',
      value: { value: 'about 4', source: NOVEL },
      unit: 'ly',
    },
    {
      label: 'Fleet to Earth',
      value: { value: '450 years', source: NOVEL },
      note: 'the series: 400',
    },
    {
      label: 'Its people, on screen',
      value: { value: 'the San-Ti', source: NETFLIX },
    },
  ],
  realityCheck:
    'α Centauri is real, 4.37 light years away; A and B are a stable pair, Proxima 13,000 AU out, and a planet close to either keeps a steady orbit — no chaotic eras. Proxima b, the one confirmed planet, goes round Proxima.',
};

export const THREE_BODY_WORLDS: readonly FictionRecord[] = [TRISOLARIS];
