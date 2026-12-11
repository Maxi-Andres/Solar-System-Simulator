import { FICTION_COLOR, FICTION_ENTRIES, valueNote, valuesOfEntry, workLine, type FictionEntry, type FictionWork } from '../../core/fiction.ts';
import { Item, Items, Prose, Strong, Sub } from './prose.tsx';
import type { AboutSection } from './section.ts';

/**
 * Fiction (core/fiction.ts), apart from everything measured: the rule that keeps it apart, how it
 * is placed and drawn, and each work with what of it is here -- its own list, never among the
 * sources of the data.
 */

/** The works, each once, in the order their first object is listed. */
function works(): { readonly work: FictionWork; readonly records: readonly FictionEntry[] }[] {
  const byTitle = new Map<string, { work: FictionWork; records: FictionEntry[] }>();
  for (const record of FICTION_ENTRIES) {
    const entry = byTitle.get(record.work.title) ?? { work: record.work, records: [] };
    entry.records.push(record);
    byTitle.set(record.work.title, entry);
  }
  return [...byTitle.values()];
}

/** Every source a work's records cite, in full, each once. */
function sourcesOf(records: readonly FictionEntry[]): string[] {
  const values = records.flatMap(valuesOfEntry);
  return [
    ...new Set(
      values.flatMap((value) =>
        'source' in value ? [value.source.unverified === true ? `${value.source.full} (unverified)` : value.source.full] : [],
      ),
    ),
  ];
}

/** How many of a record's drawn numbers are still stand-ins. */
function standIns(record: FictionEntry): number {
  return valuesOfEntry(record).filter((value) => valueNote(value).kind === 'standIn').length;
}

export const fictionSection: AboutSection = {
  id: 'fiction',
  tab: 'Fiction',
  title: 'Fiction',
  blurb: 'Worlds from novels and films, placed where their stories put them — kept apart from the data, and how.',
  subsections: [
    { id: 'rule', label: 'Fiction is never mixed with data' },
    { id: 'numbers', label: 'Where each number comes from' },
    { id: 'works', label: 'The works' },
  ],
  Body: () => (
    <>
      <Sub section="fiction" id="rule">
        Fiction is never mixed with data
      </Sub>
      <Prose>
        The Fiction layer, off unless switched on, places worlds from stories beside the real things their
        stories tie them to: Avatar’s Pandora goes round a giant planet of the real α Centauri A, and moves
        with it. Everything fictional is marked as such wherever it appears — a{' '}
        <span style={{ color: FICTION_COLOR }}>magenta</span> triangle for its marker and a magenta orbit, shapes
        and a colour nothing real is drawn with; a <Strong>FICTION</Strong> tag on its name, in search and on
        its panel. No fictional body is counted in any list or statistic of real ones: α Centauri A’s planets
        are still its one unconfirmed candidate, whatever this layer draws beside it. Where a story says a real planet is its world — Project Hail Mary’s Adrian is τ Ceti e — the fiction is drawn over it
        while the layer is on, with a section of its own at the foot of the planet’s panel, and every real value left as it is.
        Where the story’s world is a real body as it is — Mass Effect’s Charon Relay is Charon, a relay under its ice —
        the body keeps its own surface too, and only its name, its panel’s section and its page are added.
        {/* The Expanse, left out for now (core/fiction.ts). Put back with it, after the Charon Relay: The Expanse’s Ceres
            Station, Ceres hollowed and spun. */}
      </Prose>

      <Sub section="fiction" id="numbers">
        Where each number comes from
      </Sub>
      <Items>
        <Item title="From the canon">
          A number the work gives, with where it gives it: the film, the novel, the creator’s own guide.
        </Item>
        <Item title="Unverified">
          A name or fact known only at second hand — a licensed game’s own encyclopedia, as a fan wiki quotes
          it — kept because nothing better names the thing, and marked unverified beside it.
        </Item>
        <Item title="Stand-in">
          A plausible number put in while the canon is being read, so the world can be drawn: its size, its
          orbit. Its panel says so beside each one.
        </Item>
        <Item title="Invented">
          A number the story never gives but a sphere needs — a radius, the plane of an orbit — chosen to fit what
          the story does say, and marked canon silent.
        </Item>
        <Item title="Position invented">
          For a thing the canon gives no place at all, one is made up from its name, the same in every visit,
          and its label says <Strong>POSITION INVENTED</Strong>. Star Wars names no galaxy, so its galaxy is a real
          one picked by a rule and a seed — ESO 107-11, an Sc spiral 480 million light years away, as wide as the
          canon’s 120,000 light years — and its systems sit at their squares of the canon’s own galaxy map laid
          on it: Yavin at P-6, Endor at H-16. Halo puts Soell only near ε Eridani, so it is held 20 light
          years from the real star, in a direction seeded from its name. Interstellar names no galaxy for
          Gargantua; Thorne likens it to Andromeda’s central black hole, so it sits at the centre of a real
          spiral of Andromeda’s type and size picked the same way — ESO 328-41, 208 million light years away.
        </Item>
      </Items>
      <Prose>
        The worlds are drawn here, procedurally, from what each story describes: no studio’s model, texture or
        artwork is used. Coruscant alone is a modeller’s: Mateusz Woliński’s (SpatialNeglect) “Coruscant”
        (Sketchfab, CC BY-NC 4.0), its maps of the city, its lights and its clouds re-encoded, the lights coloured
        here. Ships drawn from models given to the project: the Hail Mary, a fan-made model of the
        film’s ship; the Death Star, SebastianSosnowski’s “Death Star - Star Wars” (Sketchfab, CC BY-NC-ND 4.0),
        used unchanged; the second Death Star, N8’s “Death Star II” (Sketchfab, CC BY 4.0), adapted — its
        darkest materials lightened, its textures re-encoded; the Millennium Falcon, NintendObi-Wan’s
        “Millennium Falcon” (Sketchfab, CC BY 4.0), a remix of Stym’s “Millennium Falcon” (CC BY-SA 4.0) with
        its landing gear taken up, its textures re-encoded and its geometry compressed, nothing removed; the Nostromo, doclusifer2’s “Crucero Remolcador
        Nostromo” (Sketchfab, CC BY 4.0); and the Enterprise, LoganRolphh’s “Star trek online | U.S.S. Enterprise
        (Kelvin)” (Sketchfab, CC BY 4.0); Interstellar’s Endurance, devPilot’s “Interstellar | Endurance [High
        Fidelity]”, its Ranger, ReiSakisaka’s “Interstellar Ranger”, and its Lander, Crusty Bread’s “Lander
        exterior model from Interstellar”; and 2001’s Discovery, uperesito’s “Discovery 1” (all Sketchfab, CC BY
        4.0) — these re-encoded and compressed, nothing removed. Prey’s Talos I is DozzaBB’s “Talos One - 2022”
        (Thingiverse, CC BY-SA), a print kit remodelled from the game’s station: its parts joined and simplified, its thick
        printing shields left out, painted bronze and gold — the adapted file under the same licence. Gundam’s
        colonies are Hagia’s “Space Colony - O’Neill Cylinder” (Sketchfab, CC BY 4.0), its textures re-encoded and
        its geometry compressed, nothing removed; Side 3’s drawn without its mirrors. Its mobile suits are Davix’s
        “Gundam RX-78” and Kanin Pungeen’s “MS-06F Zaku II” (Sketchfab, CC BY 4.0), the Zaku’s rig set in the pose it
        stands in, their materials made metal-rough, textures re-encoded, nothing removed. Doom Eternal’s BFG-10000 is
        GameHorizons’ “BFG 10000 (Doom Eternal, Custom Mesh)” (Sketchfab, CC BY 4.0), a model of the author’s own
        and not the game’s, re-encoded and compressed, nothing removed; and Dead Space 3’s Brethren Moon, Christian Day’s
        “Brethren Moons - Dead Space!” (Sketchfab, CC BY 4.0), sculpted by him, compressed the same way. Warhammer 40,000’s ships are players’ shared models, every triangle kept,
        painted here and compressed — jimjimjimmyjim’s battle barge and strike cruiser (Thingiverse, CC BY 4.0)
        and Firestorm frigate (Thingiverse, CC BY-SA 4.0), which by their files look taken from Battlefleet
        Gothic: Armada’s own models, and MrMetalhorrore’s Pride of the Omnissiah (Sketchfab, CC BY 4.0). Halo’s ring, the monoliths,
        Rama and the wormhole, Prey’s Pytheas, and Gundam’s fortresses Solomon and A Baoa Qu are shapes of this
        app’s own.
        {/* The Expanse, left out for now (core/fiction.ts). Put back with it, after "the wormhole": " and The Expanse’s
            Ring — a thin grey hoop 1,000 km across, held still 21 AU from the Sun as the novel has it stop, on no orbit —" */}{' '}
        Each is lit by its own star, as the real planets of other stars are.
        Gargantua’s disc is drawn as the film’s own images were made: per pixel, the light is traced back through
        the black hole’s curved space — here a hole without spin — and picks up the disc each time it crosses it,
        so the disc’s far side shows bent over and under the shadow, and its worlds are lit from the hole. The paths of
        light are worked out once, for every impact parameter, so each pixel is a few lookups rather than a march. Its gas
        goes round at each radius’s own Kepler speed, sped up 1,500 times so it can be seen turning, as in the film.
      </Prose>

      <Sub section="fiction" id="works">
        The works
      </Sub>
      <Items>
        {works().map(({ work, records }) => (
          <Item key={work.title} title={workLine(work)}>
            {records
              .map((record) => {
                const pending = standIns(record);
                return `${record.name} — ${record.anchorLine.charAt(0).toLowerCase()}${record.anchorLine.slice(1)}${
                  pending > 0 ? `; ${pending} of its numbers stand-ins` : ''
                }`;
              })
              .join('. ')}
            . Sources: {sourcesOf(records).join('; ')}.
          </Item>
        ))}
      </Items>
    </>
  ),
};
