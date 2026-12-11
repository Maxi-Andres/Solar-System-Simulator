import type { DescriptionPhoto } from '../types.ts';
import type { FictionAboutKey } from './ids.ts';

/**
 * A picture on a fictional thing's about: only the work's own -- an image from the film or the
 * franchise, few and small and credited to the studio, as an encyclopaedia shows a film's stills
 * (Maxi, 2026-11-22: only the works' images; without them the page does not show what the thing
 * is). From the film's official site, or supplied by the project's author; never a wallpaper or
 * scraper site. An about may have none. abouts.test.ts checks each one's studio, source and size.
 */
export interface FictionPhoto extends DescriptionPhoto {
  readonly origin: 'film';
  /**
   * For a film's image, what its note says it is: an official site's ("Official image", when
   * absent), a frame of the film or the series, or the franchise's -- a licensed game's.
   */
  readonly filmNote?: 'Image from the film' | 'Image from the series' | 'Image from the franchise';
}

/** Avatar's studio, Project Hail Mary's and Star Trek's, as their images are credited. */
const AVATAR_STUDIO = '© 20th Century Studios';
const HAIL_MARY_STUDIO = '© Amazon MGM Studios';
const STAR_TREK_STUDIO = '© CBS Studios';

/**
 * The source of a film image the project's author supplied himself (Maxi, 2026-11-22), which has
 * no page to link to.
 */
export const SUPPLIED_BY_AUTHOR = 'supplied by the project’s author';

/**
 * A film image the author supplied (web/public/photos/fiction/film/), small as the official ones:
 * a 640-pixel thumbnail and a large copy 800 pixels wide at most, never enlarged.
 */
function suppliedStill(
  name: string,
  size: { readonly width: number; readonly height: number },
  studio: string,
  note: NonNullable<FictionPhoto['filmNote']>,
  title: string,
  caption: string,
): FictionPhoto {
  return {
    file: `photos/fiction/film/${name}.webp`,
    largeFile: `photos/fiction/film/${name}-large.webp`,
    ...size,
    title,
    caption: `${caption} Shown small for illustration; it belongs to the studio.`,
    colour: 'true',
    credit: studio,
    licence: 'All rights reserved; shown small for illustration in a non-commercial project',
    date: SUPPLIED_BY_AUTHOR,
    sourceUrl: SUPPLIED_BY_AUTHOR,
    origin: 'film',
    filmNote: note,
  };
}

/**
 * An image from a work's official site (web/public/photos/fiction/film/): a 640-pixel thumbnail
 * and a large copy 800 pixels wide at most, no larger -- shown small, for illustration.
 */
function officialStill(
  name: string,
  site: { readonly studio: string; readonly name: string; readonly width?: number; readonly height?: number },
  title: string,
  caption: string,
  sourceUrl: string,
): FictionPhoto {
  return {
    file: `photos/fiction/film/${name}.webp`,
    largeFile: `photos/fiction/film/${name}-large.webp`,
    width: site.width ?? 640,
    height: site.height ?? 360,
    title,
    caption: `${caption} An image from the work’s own official site, shown small for illustration; it belongs to the studio.`,
    colour: 'true',
    credit: site.studio,
    licence: 'All rights reserved; shown small for illustration in a non-commercial project',
    date: site.name,
    sourceUrl,
    origin: 'film',
  };
}

/**
 * A frame of the film, or a studio's publicity still, as a page with a name to it published it --
 * the cinematographers' journal, the visual-effects house, a magazine -- where the work's own site
 * has none (Maxi, 2026-12-02: a real frame from wherever, never a fan's edit). A 640-pixel
 * thumbnail and a large copy 800 pixels wide at most, never enlarged; credited to the studio.
 */
function publishedStill(
  name: string,
  where: {
    readonly studio: string;
    readonly site: string;
    readonly width: number;
    readonly height: number;
    readonly licence?: string;
    readonly note?: NonNullable<FictionPhoto['filmNote']>;
  },
  title: string,
  caption: string,
  sourceUrl: string,
): FictionPhoto {
  return {
    file: `photos/fiction/film/${name}.webp`,
    largeFile: `photos/fiction/film/${name}-large.webp`,
    width: where.width,
    height: where.height,
    title,
    caption: `${caption} As ${where.site} published it, shown small for illustration; it belongs to the studio.`,
    colour: 'true',
    credit: where.studio,
    licence: where.licence ?? 'All rights reserved; shown small for illustration in a non-commercial project',
    date: where.site,
    sourceUrl,
    origin: 'film',
    filmNote: where.note ?? 'Image from the film',
  };
}

/** The pre-1986 MGM library's holder, as 2001's and 2010's copyrights read. */
const TURNER = '© Turner Entertainment Co.';
const ALIEN_STUDIO = '© 1979 20th Century Studios';
const PROMETHEUS_STUDIO = '© 2012 Twentieth Century Fox Film Corporation';
const INTERSTELLAR_STUDIO = '© Paramount Pictures and Warner Bros. Entertainment Inc.';
const HALO_STUDIO = '© Microsoft Corporation';
/** The Expanse's own notice, as its listings give it: “© 2015 - 2022 Alcon Television Group, LLC”. */
// The Expanse's, left out for now: const EXPANSE_STUDIO = '© Alcon Television Group, LLC';

/** Avatar's official site, its encyclopedia. */
const PANDORAPEDIA = { studio: AVATAR_STUDIO, name: 'avatar.com, Pandorapedia' } as const;

/** An image from Pandorapedia, 640 by 360. */
function filmStill(name: string, title: string, caption: string, sourceUrl: string): FictionPhoto {
  return officialStill(name, PANDORAPEDIA, title, caption, sourceUrl);
}

/** Star Trek's official site, startrek.com. */
const STARTREK_COM = { studio: STAR_TREK_STUDIO, name: 'startrek.com' } as const;

/** Star Wars' official site, its Databank. */
const STARWARS_DATABANK = { studio: '© Lucasfilm Ltd.', name: 'starwars.com, Databank' } as const;

/** The 2009 film's images on startrek.com, credited as the site credits them. */
const STARTREK_COM_KELVIN = { studio: '© Paramount Pictures and CBS Studios', name: 'startrek.com', width: 640, height: 265 } as const;

const AVATAR_POLYPHEMUS_STILL = filmStill(
  'polyphemus-and-moons',
  'Polyphemus and its moons, as Avatar shows them',
  'Polyphemus’ blue bands and great storm, with five of its moons before it.',
  'https://www.avatar.com/pandorapedia/polyphemus',
);

/**
 * Each fictional thing's "about" (Phase F): a few short paragraphs, read from its panel as a real
 * body's description is, but its own page and its own module -- fiction is never mixed with data.
 * Four parts, always in this order: what it is in its story, no further than the premise; what
 * the canon gives, and where; what this app invented, and why; and the real science of where it
 * is put. Quotations are kept to a few words, attributed.
 */
export interface FictionAbout {
  /** For the page's head: what it is ("Moon", "Gas giant"). */
  readonly kind: string;
  /** The works' own images only, the film's first; may be empty. */
  readonly photos: readonly FictionPhoto[];
  readonly story: readonly string[];
  readonly canon: readonly string[];
  readonly invented: readonly string[];
  readonly reality: readonly string[];
}

const PANDORA: FictionAbout = {
  kind: 'Moon',
  photos: [
    suppliedStill(
      'pandora-and-polyphemus-film',
      { width: 300, height: 168 },
      AVATAR_STUDIO,
      'Image from the film',
      'Pandora before Polyphemus, as Avatar shows them',
      'Pandora, green and blue under cloud, with Polyphemus and its great storm behind.',
    ),
    filmStill(
      'pandora-from-space',
      'Pandora from space, as Avatar shows it',
      'Pandora whole: green continents and blue seas under cloud.',
      'https://www.avatar.com/pandorapedia/pandora',
    ),
    filmStill(
      'hallelujah-mountains',
      'The Hallelujah Mountains, as Avatar shows them',
      'Pandora’s floating mountains, in their haze.',
      'https://www.avatar.com/pandorapedia/the-hallelujah-mountains',
    ),
  ],
  story: [
    'Pandora is the world of James Cameron’s Avatar (2009): a habitable moon of the gas giant Polyphemus, covered in rainforest, home to the Na’vi, and mined by a human company for a mineral it calls unobtanium. Its air cannot be breathed by humans, who go about it in grown Na’vi bodies they drive from afar — the avatars of the title.',
  ],
  canon: [
    'The films give no numbers. They come from the official companion book, Avatar: A Confidential Report on the Biological and Social History of Pandora (Maria Wilhelm and Dirk Mathison, 2009), whose one table gives Pandora a diameter of 11,447 km, 0.72 Earth masses, a surface gravity of 0.8 g, and air 1.2 times as dense as Earth’s at 1.1 times the pressure. The book puts it about 4.4 light years away, round α Centauri A.',
    'The table does not quite agree with itself: its own diameter and mass give 0.89 g, not 0.8. The panel shows 0.8 as printed, and says so.',
    'The official Pandorapedia makes Pandora one of Polyphemus’ fourteen moons; Stephen Baxter’s licensed The Science of Avatar (2012), the fifth. The film itself gives the journey from Earth on the starship Venture Star: 5 years, 9 months and 22 days.',
  ],
  invented: [
    'The canon gives no orbit. Pandora is put 270,000 km from Polyphemus, where the giant spans about 10° of its sky, as it looms in the films; its period, 3.8 days, follows from Kepler’s law and Polyphemus’ mass, itself invented. It is taken to be tidally locked, its day as long as that period, as large moons close to their planets are; the sphere is not turned. Its orbit lies in the plane of α Centauri A and B’s orbit about each other, which the canon does not give either.',
    'Its surface is this app’s own procedural drawing from what the films show — ocean, forest, cloud — not imagery from the films.',
  ],
  reality: [
    'α Centauri A is real: a G2 star like the Sun, 1.1 times its mass and about 1.5 times as luminous, 4.37 light years away. Light like Earth’s falls about 1.2 AU from it, and B’s eccentric orbit leaves stable orbits round A only within about 2.8 AU (Holman & Wiegert 1999), so a giant with a temperate moon there breaks no known rule.',
    'No moon has yet been confirmed round any planet of another star. In 2025 JWST reported a candidate planet of about Saturn’s mass round A in that zone, not seen again in later images (Beichman et al. 2025): unconfirmed, and drawn by this app among the real data as a candidate.',
  ],
};

const POLYPHEMUS: FictionAbout = {
  kind: 'Gas giant',
  photos: [
    AVATAR_POLYPHEMUS_STILL,
    suppliedStill(
      'polyphemus-over-the-mountains',
      { width: 640, height: 360 },
      AVATAR_STUDIO,
      // A game's frame by its look -- Avatar: Frontiers of Pandora, under licence -- not the film's.
      'Image from the franchise',
      'Polyphemus over the floating mountains',
      'Polyphemus and its great storm filling Pandora’s night sky above the floating mountains, probably from the licensed game Avatar: Frontiers of Pandora.',
    ),
    filmStill(
      'polyphemus-eclipse-cove',
      'An eclipse over the Cove of the Ancestors, as Avatar shows it',
      'A great dark disc ringed with light eclipsing the sun, two crescent moons beside it, over the sea stacks and floating rocks of the Metkayina’s sacred cove; the page does not name the disc. By its look perhaps concept art rather than a frame.',
      'https://www.avatar.com/pandorapedia/cove-of-the-ancestors',
    ),
    filmStill(
      'polyphemus-through-the-trees',
      'Polyphemus through the trees of the Western Frontier',
      'Polyphemus low in the night sky, glowing pale through the forest round the Aranahe clan’s hometree, a place of the licensed game Avatar: Frontiers of Pandora; by its look a frame of that game, not of the films.',
      'https://www.avatar.com/pandorapedia/aranahe-hometree',
    ),
  ],
  story: [
    'Polyphemus is the giant Pandora goes round in Avatar: banded in blue and cyan, it fills a large part of Pandora’s sky, with other moons seen against it. The Na’vi call it Naranawm, “great eye” (Pandorapedia).',
  ],
  canon: [
    'The official Pandorapedia says it is comparable in size to Neptune and has fourteen moons; the companion book, the Confidential Report (2009), that it goes round α Centauri A at a distance comparable to Earth’s from the Sun. Neither gives a figure.',
    'Fan wikis, drawing on Avatar: The Game (2009), add more — a distance of 1.2 AU, a size near Jupiter’s, three gas giants round A, an atmosphere of hydrogen and helium. None of it could be traced to a primary source, and none of it is used.',
  ],
  invented: [
    'Its radius is Neptune’s, 24,622 km, read from the canon’s comparison; its mass, which the canon never gives, Neptune’s too, 17.15 Earths. It is drawn 1.23 AU from A, where A’s light equals the Sun’s at Earth — “comparable to Earth’s” made a number — on a circle in A and B’s own orbital plane, going round in 1.3 years by Kepler’s law.',
    'No rings: the films show none. Its bands and its storm, the eye its Na’vi name is for, are this app’s own procedural drawing.',
  ],
  reality: [
    'A planet of Neptune’s or Saturn’s size 1.2 AU from α Centauri A is allowed: it is well inside the 2.8 AU within which B leaves orbits round A stable (Holman & Wiegert 1999). JWST’s mid-infrared images of 2024 showed a candidate there, a planet of about Saturn’s mass in A’s habitable zone, which later images did not recover (Beichman et al. 2025). If it is real, it is the nearest giant planet to the Sun outside the Solar System.',
  ],
};

const POLYPHEMUS_FAMILY: FictionAbout = {
  kind: 'Moons and Trojans',
  photos: [
    AVATAR_POLYPHEMUS_STILL,
    filmStill(
      'polyphemus-over-the-plains',
      'Polyphemus and two of its moons over the Upper Plains',
      'Polyphemus rising over the stone arches of the Upper Plains, two small moons beside it, a Na’vi rider in the foreground. The plains are a region of the licensed game Avatar: Frontiers of Pandora; by its look a frame of that game, not of the films.',
      'https://www.avatar.com/pandorapedia/upper-plains',
    ),
    filmStill(
      'polyphemus-over-the-forest',
      'Polyphemus and two of its moons over the Kinglor Forest',
      'Polyphemus and two small moons in a pale sky above the Kinglor Forest, a kinglor wading below. The forest is a region of the licensed game Avatar: Frontiers of Pandora; by its look a frame of that game, not of the films.',
      'https://www.avatar.com/pandorapedia/kinglor-forest',
    ),
  ],
  story: [
    'In Avatar, Pandora is one of several moons of Polyphemus, and others hang in its daytime sky.',
  ],
  canon: [
    'Pandorapedia gives Polyphemus fourteen moons, and Baxter’s The Science of Avatar (2012) makes Pandora the fifth. Nothing else about them is canon.',
    'The names of the two innermost, Dante and Hades, and of two bodies at Polyphemus’ Lagrange points, Poly-L4 and Poly-L5, come only from Avatar: The Game (2009), as a fan wiki quotes its in-game encyclopedia. They are shown, and marked unverified.',
  ],
  invented: [
    'Everything else. The unnamed moons are numbered by their order from the planet — Polyphemus III, IV, and VI to XIV; Pandora is Polyphemus V. Their orbits run from 68,000 km, outside the distance at which Polyphemus’ tides would pull a moon apart, to 1.94 million km, inside half the region where its gravity holds a moon against A’s (its Hill sphere, 4.6 million km). Neighbours are spaced so that their periods avoid the simple ratios that would lock them into resonance.',
    'Their radii run from 50 to 2,600 km; Hades, III, IV, VI and VII are made large enough to show as discs in Pandora’s sky, as moons do in the films. The inner nine go round near Pandora’s plane; the outer five are tilted, and the last goes round backwards. Poly-L4, the larger, and Poly-L5 share Polyphemus’ orbit, 60° ahead of it and 60° behind. Every number is written down, not drawn at random, and each one’s panel says it is invented.',
  ],
  reality: [
    'This is the pattern of the Solar System’s giants: Jupiter’s known moons number nearly a hundred and Saturn’s more than 270, large ones on near-circular orbits close in, small ones on tilted and often backward orbits far out — captured, most of them. Trojans are real too: thousands share Jupiter’s orbit at its L4 and L5. Round another star’s planet, no moon and no Trojan has yet been confirmed.',
  ],
};

const ADRIAN: FictionAbout = {
  kind: 'Planet · drawn over τ Ceti e',
  photos: [
    suppliedStill(
      'adrian-from-orbit',
      { width: 640, height: 360 },
      HAIL_MARY_STUDIO,
      'Image from the film',
      'Adrian from orbit, as Project Hail Mary shows it',
      'Adrian’s green and amber clouds swirling below, a ship and a figure in a spacesuit before them.',
    ),
    publishedStill(
      'adrian-spacewalk',
      { studio: HAIL_MARY_STUDIO, site: 'SlashFilm', width: 640, height: 359 },
      'A spacewalk over Adrian, as Project Hail Mary shows it',
      'Grace in his suit on the Hail Mary’s hull, a silhouette against the swirling green and orange clouds of the planet below; the page calls it a green planet and does not name it.',
      'https://www.slashfilm.com/2136965/project-hail-mary-most-difficult-scene-film-directors/',
    ),
  ],
  story: [
    'In Andy Weir’s Project Hail Mary (2021), a microbe called Astrophage is dimming the Sun. τ Ceti, 11.9 light years away, is infected too but is not dimming, and the Hail Mary is sent to find out why. Adrian is the planet there that τ Ceti’s own line of Astrophage runs to.',
  ],
  canon: [
    'The novel gives few numbers. Adrian’s gravity is stronger than Earth’s, so a low orbit is “just over 12 kilometers per second”, and the ship must hold 12.6 to stay in orbit; its air is rich in carbon dioxide, with methane. The film’s shooting script labels the planet’s model “TAU CETI E”, and NASA’s explainer of the story’s science makes the same identification.',
    'Figures that circulate for it — 3.93 Earth masses, a radius of 10,318 km, 1.4 g, an air of 91% carbon dioxide — come from an AI-written wiki and are not in the text of the novel that could be checked. The first is simply the real candidate’s minimum mass. None of them is used here.',
  ],
  invented: [
    'Adrian is not drawn as a second planet: it is τ Ceti e itself, the real candidate the app draws from Feng et al.’s 2017 fit, seen in a fiction’s look while the Fiction layer is on. Its orbit, period and size stay that fit’s and its estimate’s; only the look — a deck of turbulent cloud in deep and yellow greens with amber and orange zones, wound into eddies under thick air, its limb glowing green, this app’s own procedural drawing after the 2026 film — and the name are the fiction’s. With the layer off, nothing about τ Ceti e changes.',
    'Its mass is invented for one purpose, the ship’s orbit. At the real candidate’s minimum, 3.93 Earths, the novel’s 12.6 km/s would put that orbit below the 11,530 km sphere the app draws; at 6.0 Earths, which an unknown tilt of the orbit allows, it is 15,060 km from the centre, some 3,500 km up and clear of the thick air drawn about the planet, and the gravity at the ground about 1.8 g.',
  ],
  reality: [
    'τ Ceti is real: a star like the Sun, a little smaller and poorer in metals, 11.9 light years away, ringed by a dust belt some ten times as massive as the Kuiper belt. Four planets were proposed for it in 2017 from tiny wobbles in its light; studies since, from 2024 and 2025, find the signals more likely the star’s own activity, so τ Ceti e is drawn grey, as a candidate. Were it real, it would be four Earth masses at least, taking about 1.8 times the light Earth takes from the Sun.',
  ],
};

const HAIL_MARY: FictionAbout = {
  kind: 'Starship',
  photos: [
    suppliedStill(
      'hail-mary-in-space',
      { width: 640, height: 360 },
      HAIL_MARY_STUDIO,
      'Image from the film',
      'The Hail Mary in space, as Project Hail Mary shows it',
      'The ship under way among the stars, its radiators to one side.',
    ),
    suppliedStill(
      'hail-mary-over-the-aurora',
      { width: 640, height: 360 },
      HAIL_MARY_STUDIO,
      'Image from the film',
      'The Hail Mary over Earth’s aurora',
      'The ship in Earth orbit before it leaves, above the green and red of an aurora.',
    ),
    publishedStill(
      'hail-mary-control-deck',
      { studio: HAIL_MARY_STUDIO, site: 'Framestore', width: 640, height: 360 },
      'The Hail Mary’s control deck, as Project Hail Mary shows it',
      'Grace in an orange flight suit at the controls, in the ship’s round control deck lined with lit panels.',
      'https://www.framestore.com/work/project-hail-mary',
    ),
    publishedStill(
      'hail-mary-round-passage',
      { studio: HAIL_MARY_STUDIO, site: 'Framestore', width: 640, height: 360 },
      'Inside the Hail Mary, as Project Hail Mary shows it',
      'Grace floating in a round passage of the ship, racks of equipment beside him and a bright hatch behind.',
      'https://www.framestore.com/work/project-hail-mary',
    ),
  ],
  story: [
    'The Hail Mary is the ship of Project Hail Mary: a last-ditch mission from Earth to τ Ceti, to learn why that star, alone among the Sun’s infected neighbours, is not dimming. It is driven by Astrophage itself, the microbe that stores starlight as mass and gives it back as infrared light.',
  ],
  canon: [
    'The novel gives the voyage as thirteen years as Earth counts them, and the ship’s speed in orbit about Adrian once there, 12.6 km/s. A constant acceleration of 1.5 g, turning over halfway, and some three years and nine months aboard are widely quoted from it but were not found in the text that could be checked; they are shown, marked unverified. Its crew is three. Its length is given in passing: when the centrifuge’s cables are paid out, its radius grows from 20 m, half the ship’s length, to 75 m — so about 40 m, not the 47 m an AI-written wiki gives.',
  ],
  invented: [
    'The launch date, which the canon does not give: 1 January 2026, so that the ship is in flight now and leaves from where the exact ephemerides place Earth. Its route, straight from where Earth is at launch to where τ Ceti e will be at arrival; and its orbit at the end, at the canon’s speed and 15,060 km from Adrian’s centre, some 3,500 km up, from Adrian’s invented mass. The novel’s arrival — into orbit about τ Ceti first, then about Adrian — is made one. The model is a fan-made model of the ship as the 2026 film shows it — a wide white drum at the stern, two long cylinders splaying from it on fluted cones and a thinner, longer one between them, two strips of radiators to one side — scaled to the novel’s 40 m; its crew section parts from the rest on cables for the centrifuge, as in the novel.',
  ],
  reality: [
    'The relativity is real, worked out here from the trip’s two numbers alone. At a constant 1.5 g, turning over halfway, 11.9 light years take 13.1 years as Earth counts them and 3.9 aboard; at the turnover the ship is at 0.995 of light’s speed, its clock running ten times slower than Earth’s — the novel’s thirteen years and its quoted three years and nine months. Launched on 1 January 2026, it arrives in February 2039. The drive is the fiction: even turning fuel wholly into light, the trip would take some four hundred times the ship’s own mass of it.',
  ],
};

const PETROVA: FictionAbout = {
  kind: 'Line of Astrophage',
  photos: [
    publishedStill(
      'petrova-line-streams',
      { studio: HAIL_MARY_STUDIO, site: 'The Cinemaholic', width: 640, height: 316 },
      'Streams of red light, as Project Hail Mary shows them',
      'A tiny ship among broad streams of red light against the stars. The page sets it under its heading on the Petrova line and does not caption it.',
      'https://thecinemaholic.com/project-hail-mary-astrophage-petrova-line/',
    ),
    publishedStill(
      'grace-lit-by-astrophage',
      { studio: HAIL_MARY_STUDIO, site: 'SlashFilm', width: 640, height: 359 },
      'Grace among the Astrophage, as Project Hail Mary shows him',
      'Grace in his suit, bathed in red light: the spacewalk in which, the page says, the film shows the Astrophage around him as an infrared camera would see it.',
      'https://www.slashfilm.com/2136965/project-hail-mary-most-difficult-scene-film-directors/',
    ),
    publishedStill(
      'astrophage-on-screen',
      { studio: HAIL_MARY_STUDIO, site: 'The Cinemaholic', width: 640, height: 319 },
      'Astrophage under the microscope, as Project Hail Mary shows it',
      'Dark, rounded cells magnified on a computer screen, a reading of 96.415 beside them — the temperature the novel gives Astrophage, 96.415 °C. The page sets it under its heading on Astrophage and does not caption it.',
      'https://thecinemaholic.com/project-hail-mary-astrophage-petrova-line/',
    ),
  ],
  story: [
    'In Project Hail Mary, astronomers first notice the Sun’s trouble as a faint line of infrared light running from the Sun to Venus — the Petrova line, named for the astronomer who saw it. It is Astrophage, a microbe living at the Sun’s surface, on its way to Venus to breed and back, glowing as it goes. A second Petrova line, from τ Ceti to Adrian, shows that star infected too.',
  ],
  canon: [
    'The novel describes each line as a faint arc of light, dark red and seen only in the infrared, through an instrument it calls the Petrovascope: one from the Sun to Venus, one from τ Ceti to Adrian. It gives no width and no brightness for either.',
  ],
  invented: [
    'Each is drawn straight, from the star’s centre to the planet’s, a single faint line in dark red — the colour a choice, since infrared light has none an eye can see. With the Fiction layer off, neither is there and neither costs anything. Venus is the real Venus: nothing else about it changes.',
  ],
  reality: [
    'Nothing like it exists. The space between the Sun and Venus holds the thin solar wind and the zodiacal dust, watched by many spacecraft; and the Sun’s output, which the novel has falling, has been measured from orbit since 1978 and varies by about a tenth of a percent over each eleven-year cycle.',
  ],
};

const ERID: FictionAbout = {
  kind: 'Planet',
  photos: [
    publishedStill(
      'young-eridians-in-class',
      { studio: HAIL_MARY_STUDIO, site: 'the Tumblr blog movie gifs', width: 540, height: 400 },
      'Grace and his Eridian pupils, as Project Hail Mary shows them',
      'Grace, his back to us, before a class of young Eridians on tiered stone steps under faceted walls, in the film’s closing scene. A frame of a GIF of the film; the post calls them his Eridian students and does not name the place.',
      'https://movie-gifs.tumblr.com/post/819711049169305600',
    ),
    publishedStill(
      'rocky-at-work',
      { studio: HAIL_MARY_STUDIO, site: 'Framestore', width: 640, height: 360 },
      'Rocky, as Project Hail Mary shows him',
      'Rocky, the Eridian, at work in the dark, a tool in his hands: a shot in which Framestore drew him in CG.',
      'https://www.framestore.com/work/project-hail-mary',
    ),
    publishedStill(
      'the-clock-by-sound',
      { studio: HAIL_MARY_STUDIO, site: 'the Tumblr blog movie gifs', width: 540, height: 362 },
      'A clock as Rocky senses it, as Project Hail Mary shows it',
      'The clock Grace holds up, and Grace behind it, drawn as a grey relief out of the dark — the film’s picture of what Rocky, who has no eyes, makes out by sound. A frame of a GIF of the film, its subtitle cropped off.',
      'https://movie-gifs.tumblr.com/post/819711049169305600',
    ),
  ],
  story: [
    'Erid is the home world of Rocky, the alien engineer the Hail Mary’s pilot meets at τ Ceti in Andy Weir’s Project Hail Mary (2021). Its star, 40 Eridani A, is infected with Astrophage and dimming too, and Rocky’s ship, the Blip-A, was sent to τ Ceti for the same reason as the Hail Mary. Eridians live in a hot, crushing air of ammonia and know the world by sound.',
  ],
  canon: [
    'The novel gives a few numbers: Erid’s gravity, which Rocky gives as 20.48 m/s², a little over twice Earth’s; its air, ammonia; and his ship kept at 29 atmospheres and 210 °C, as at home. It puts 40 Eridani ten light years from τ Ceti.',
    'The rest is from Weir’s own Eridian Species Information Document, which he shared with readers. Erid is “the first planet orbiting Eridani A”, 0.224 AU out on an orbit of eccentricity 0.04, its year 42.245 days; 8.47 Earth masses and 12,835 km in radius, 2.09 g at the ground; 28 atmospheres of ammonia over a surface at 210 °C, where water stays liquid under the pressure and the oceans are at 202 °C; a day of 5.1104 hours, and a magnetic field about 25 times Earth’s. In a 2026 interview Weir put its year at 46 days; the document’s figure is used.',
  ],
  invented: [
    'The plane of its orbit, which neither source gives: tilted 60° to the sky, and shared with Vulcan’s, so the two orbits are seen open from Earth rather than edge on.',
    'The distance it is drawn at. The document’s 0.224 AU and 42.245 days together imply a star of 0.84 Suns, where 40 Eridani A is measured at 0.78 (Ma et al. 2018). The period, the number Weir took from the real candidate, is kept, and the orbit drawn at the 0.219 AU it gives about the real mass; the panel shows both. Its look, this app’s own procedural drawing, is derived from the physics in Weir’s document: a deep, hot ammonia haze over a dark ground, its limb wide because hot, light ammonia gives the air a scale height of some 9.5 km. The film does not show Erid from space.',
  ],
  reality: [
    '40 Eridani A is real: an orange dwarf a little smaller than the Sun, 16.3 light years away. A white dwarf and a red dwarf, 40 Eridani B and C, go round each other every 230 years, together some 400 AU from it; the app draws both where the star catalogue places them, and from Erid they would be the brightest stars in the sky.',
    'In 2018 a planet of at least 8.47 Earth masses was reported round A, 0.22 AU out with a period of 42.4 days (Ma et al. 2018): the candidate Weir built Erid on, which the press called Vulcan. In 2024 Burrows et al., in a paper titled “The Death of Vulcan”, showed with the NEID spectrograph that the signal is the star’s own activity — its spots coming round as it turns — and not a planet. The app does not draw it. At 0.22 AU, A gives some nine times the light Earth gets: an Earth-like world there would be far too hot, which is why Weir gave Erid its thick, hot air.',
  ],
};

const VULCAN: FictionAbout = {
  kind: 'Planet',
  photos: [
    officialStill(
      'vulcan-from-orbit',
      { ...STARTREK_COM, height: 269 },
      'Vulcan from orbit, as Star Trek shows it',
      'The Enterprise over Vulcan’s red-orange deserts and white cloud.',
      'https://www.startrek.com/news/vulcan-like-planet-found-for-real',
    ),
    officialStill(
      'vulcan-surface',
      { ...STARTREK_COM, width: 550, height: 300 },
      'Vulcan’s surface, as Star Trek shows it',
      'Red desert hills under a hazy sky, a ring of stone pillars on a height and a city beyond.',
      'https://www.startrek.com/news/vulcan-like-planet-found-for-real',
    ),
    officialStill(
      'vulcan-destroyed',
      STARTREK_COM_KELVIN,
      'Vulcan destroyed, as Star Trek (2009) shows it',
      'Vulcan collapsing into itself round a blue glow at its centre, its crust breaking up: destroyed by Nero’s red matter in the Kelvin timeline, in 2258.',
      'https://www.startrek.com/news/everything-you-need-to-know-about-nero',
    ),
    officialStill(
      'vulcan-drill-platform',
      STARTREK_COM_KELVIN,
      'Over Vulcan, as Star Trek (2009) shows it',
      'Kirk fighting a Romulan on the Narada’s drilling platform, high over Vulcan’s orange desert, in the Kelvin timeline.',
      'https://www.startrek.com/news/star-trek-and-the-motion-picture-new-fans',
    ),
  ],
  story: [
    'Vulcan is the home world of Spock’s people in Star Trek, from the first series (1966) on: a hot, dry desert planet of thin air, whose people live by logic. In the later series, reunited with their Romulan cousins, they call it Ni’Var.',
  ],
  canon: [
    'Its star is 40 Eridani A. Star Trek: Picard names it on screen (“Maps and Legends”, 2020), Discovery shows it on a map (2017), and Enterprise puts Vulcan a little over 16 light years from Earth (“Home”, 2004). The choice goes back to a letter Gene Roddenberry signed with three astronomers in Sky & Telescope in July 1991, “Vulcan’s Sun”: 40 Eridani A is about four billion years old, time enough for life to rise, and its two companions would shine brilliantly in Vulcan’s sky.',
    'An older placement, in the Star Trek Spaceflight Chronology (1979), puts Vulcan at ε Eridani instead, a star of about a billion years; Roddenberry preferred 40 Eridani for its age.',
    'Of the world itself the canon gives little. Vulcan has no moon (Spock, “The Man Trap”, 1966); it is hot, its air thin (“Amok Time”, 1967); from orbit it is red-orange and tan desert. Its size, mass, day and orbit are given nowhere. That its gravity is stronger than Earth’s is an old assumption of the franchise, never given a figure on screen; the 1.4 g often quoted is fan lore, and is not used.',
  ],
  invented: [
    'Its orbit and its size. Vulcan is drawn 0.62 AU from 40 Eridani A, in the star’s habitable zone — A gives 0.46 of the Sun’s light, so Earth’s share falls at 0.68 AU — at 1.2 times the light Earth gets, warm enough for the desert the series shows. That is 0.4 AU outside Erid, far enough that both orbits stay stable; its year, by Kepler’s law, is about 202 days. The orbit is nearly circular and lies in Erid’s plane.',
    'Its radius is Earth’s, 6,371 km, and its mass 1.2 Earths, so that its gravity is 1.2 g: higher than Earth’s, as the franchise holds, without the fans’ figure. No moon is drawn, as Spock says; the large body seen in its sky in Star Trek: The Motion Picture (1979), which licensed books later called T’Khut, is not canon and not drawn. Its look, a red-orange desert under hazy air, is this app’s own procedural drawing after the series.',
  ],
  reality: [
    '40 Eridani is real, 16.3 light years away: A, an orange dwarf a little smaller than the Sun; B, a white dwarf, the first ever recognised, in 1910; and C, a red dwarf. B and C go round each other every 230 years, together some 400 AU from A, and from a world round A they would shine as a brilliant pair, as the 1991 letter said. The app draws all three where the star catalogue places them.',
    'In 2018 the press greeted a candidate planet round A as “Vulcan”: 0.22 AU out, far too close and too hot for the series’ world. In 2024 Burrows et al., in “The Death of Vulcan”, showed the signal was the star’s activity and not a planet. No planet is known round A today, and its habitable zone, near 0.6 to 0.7 AU, is as far as anyone can yet tell empty.',
  ],
};

const BLIP_A: FictionAbout = {
  kind: 'Starship',
  photos: [
    suppliedStill(
      'blip-a-and-hail-mary',
      { width: 640, height: 297 },
      HAIL_MARY_STUDIO,
      'Image from the film',
      'The Blip-A close, the Hail Mary beside it, as Project Hail Mary shows them',
      'The Blip-A’s dark bronze needles streaming past, its jagged core among them, and the white Hail Mary small beside it.',
    ),
    suppliedStill(
      'hail-mary-docked-at-blip-a',
      { width: 640, height: 294 },
      HAIL_MARY_STUDIO,
      'Image from the film',
      'The Hail Mary docked against the Blip-A, as Project Hail Mary shows them',
      'The Hail Mary, a small white craft, against the Blip-A’s core and its wide flat fan of needles.',
    ),
    publishedStill(
      'bronze-tunnel',
      { studio: HAIL_MARY_STUDIO, site: 'TheWrap', width: 640, height: 400 },
      'A tunnel of bronze, as Project Hail Mary shows it',
      'Grace in his suit floating in a tunnel walled in crumpled bronze and gold, a round white hatch at its end; the page does not say where it is. Cropped from a taller still.',
      'https://www.thewrap.com/industry-news/awards/project-hail-mary-below-the-line-crafts-interviews/',
    ),
  ],
  story: [
    'The Blip-A is Rocky’s ship in Project Hail Mary: sent from Erid to τ Ceti, as the Hail Mary was from Earth, to learn why that star is not dimming. When the Hail Mary arrives only Rocky is left aboard.',
  ],
  canon: [
    'The novel: it has been at τ Ceti for 46 years when the Hail Mary arrives, in orbit close by — “maybe a few hundred meters away”, the pilot first judges; later it holds station 217 m off. Through his telescope it is “roughly triangle-shaped”, with “gable-like protrusions along its hull”, every face flat, a mottled grey and tan; at its centre is a diamond-shaped part about the size of the Hail Mary. It is built of xenonite, a material Eridians can make in any shape, and inside it keeps Erid’s air: ammonia at 29 atmospheres and 210 °C. Later the two ships are joined by a xenonite tunnel.',
    'The 2026 film’s ship looks nothing like the novel’s. It is not a hull at all but two vast spindles of needles side by side, each thousands of long, thin rods thickest at the middle and tapering to points at both ends, joined at their middles by a hub and clamped by a row of peaked frames, whose tops make a sawtooth seen from the side; dark bronze and gold. Docked beside it, the Hail Mary is a small craft.',
  ],
  invented: [
    'Its model takes the 2026 film’s general configuration, as the Hail Mary’s does, every detail this app’s own: two mirrored spindles of rods, 46 m wide and 38 m through at their middles, all but touching there around a small faceted hub — 95 m across in all — and parting in a V toward their tips as they taper hard to a few long rods, clamped together by five thin ribs in a sharp chevron, bronze and gold. Its length, which the novel never gives, is 400 m, scaled from the film’s stills against the Hail Mary’s 40 m — about ten Hail Marys. From the novel it keeps its flat faces, its xenonite and its lack of lights: Eridians have no eyes, so from afar it is a plain dot.',
    'Where it is: on the Hail Mary’s own orbit round Adrian, its needles along its motion, 400 m ahead of where the Hail Mary will be — “a few hundred meters”, as the novel says, and far enough that the film-sized ship and the Hail Mary’s spinning centrifuge stay clear of each other. It is there from 46 years before the Hail Mary’s arrival — 1993, as the app dates that arrival — on. The novel has it round τ Ceti when the Hail Mary comes, the two moving to Adrian later; as the Hail Mary’s arrival is made one, so is its stay. Its trip from Erid, which the canon does not describe, is not drawn.',
  ],
  reality: [
    'No such ship exists, nor any material like xenonite. τ Ceti is real, 11.9 light years from the Sun, and 40 Eridani 16.3; the two are about 10 light years apart, as the novel says. τ Ceti e, which Adrian is drawn over, is a candidate planet that studies since 2024 find more likely the star’s own activity.',
  ],
};

/**
 * Star Wars' (core/starWars.ts). No film stills yet: the works' own images only, and none was
 * supplied for these.
 */
const GALAXY_PARAGRAPH =
  'Where it is drawn: the canon names no galaxy, so the app puts Star Wars’ in a real one, chosen by a rule and a seed — ESO 107-11, an Sc spiral in Pavo some 480 million light years away, as wide as the canon’s 120,000 light years and at a distance measured from its own light (Tully-Fisher). Within it each system sits at its square of the canon’s own galaxy map, 5,000 light years a square, the map’s centre on the galaxy’s; how the map is turned in the disc is invented, by the seed.';

const DEATH_STAR: FictionAbout = {
  kind: 'Battle station',
  photos: [
    officialStill(
      'death-star',
      STARWARS_DATABANK,
      'The Death Star, as Star Wars shows it',
      'The battle station half in shadow, its superlaser dish in the northern hemisphere and the equatorial trench across it.',
      'https://www.starwars.com/databank/death-star',
    ),
    officialStill(
      'death-star-and-alderaan',
      { ...STARWARS_DATABANK, width: 640, height: 290 },
      'The Death Star at Alderaan, as Star Wars shows it',
      'The battle station beside the planet Alderaan, before it fires on it.',
      'https://www.starwars.com/databank/alderaan',
    ),
    officialStill(
      'death-star-superlaser',
      STARWARS_DATABANK,
      'The Death Star firing, as Star Wars shows it',
      'The superlaser’s dish with its eight green beams meeting in one before it.',
      'https://www.starwars.com/databank/death-star',
    ),
    officialStill(
      'death-star-trench',
      { studio: '© Lucasfilm Ltd.', name: 'starwars.com' },
      'The Death Star’s trench, as Star Wars shows it',
      'An X-wing ahead down the equatorial trench, seen from a TIE fighter’s cockpit behind it.',
      'https://www.starwars.com/news/star-wars-inside-intel-the-death-star',
    ),
  ],
  story: [
    'The Death Star is the Galactic Empire’s moon-sized battle station in Star Wars (1977), built to destroy a planet with one shot of its superlaser. The Rebels learn its weakness from its stolen plans and destroy it at the Battle of Yavin, as it comes round the gas giant Yavin to fire on their base on the planet’s fourth moon.',
  ],
  canon: [
    'Its size is 160 km across in today’s canon: the 2009 starwars.com Databank gives it, as do the novel Catalyst and Rogue One: The Ultimate Visual Guide (2016) as Wookieepedia cites them. The older Legends books made it 120 km. Inside, 357 levels and about 1.2 million aboard, by the official reference books as cited.',
    'The film gives the rest of what is drawn: the superlaser’s dish in the northern hemisphere, eight beams meeting before it; a trench round the equator; the target, a thermal exhaust port “only two meters wide”. And the battle’s clock: the station “orbiting the planet at maximum velocity”, the moon “in range in thirty minutes”.',
  ],
  invented: [
    GALAXY_PARAGRAPH + ' The Yavin system is at square P-6, in the Outer Rim.',
    'Its orbit: a circle 600,000 km from Yavin Prime, inside Yavin 4’s, so that it comes round the planet to reach the moon as in the film; 1.7 days a turn about the planet’s invented mass, starting opposite the moon at J2000. Its dish is always turned at Yavin 4: the drawing’s choice. It is shown with the second Death Star, though in the story it was destroyed four years before that one was attacked.',
    'Its model is SebastianSosnowski’s “Death Star - Star Wars” (Sketchfab, CC BY-NC-ND 4.0), given to the project by its author and used unchanged, with its own textures, lit here by Yavin’s star.',
  ],
  reality: [
    'Nothing near this size has been built: the largest thing ever put in orbit, the ISS, is 109 m across. A sphere 160 km wide is the size of a small moon — Saturn’s Mimas, 396 km, with its one giant crater, looks so like it that the likeness is quoted everywhere; Mimas was first seen close by Voyager 1 in 1980, three years after the film, so the resemblance is chance.',
  ],
};

const DEATH_STAR_II: FictionAbout = {
  kind: 'Battle station',
  photos: [
    officialStill(
      'death-star-ii-over-endor',
      { studio: '© Lucasfilm Ltd.', name: 'starwars.com' },
      'The second Death Star over Endor, as Return of the Jedi shows it',
      'Vader’s shuttle leaves a Star Destroyer for the half-built second Death Star, high over the forest moon of Endor.',
      'https://www.starwars.com/films/star-wars-episode-6-return-of-the-jedi-story-gallery',
    ),
    officialStill(
      'death-star-ii-falcon-escaping',
      { ...STARWARS_DATABANK, width: 640, height: 274 },
      'Inside the second Death Star, as Return of the Jedi shows it',
      'The Millennium Falcon racing out through the station’s superstructure ahead of the fireball from its reactor.',
      'https://www.starwars.com/databank/millennium-falcon',
    ),
    officialStill(
      'death-star-ii-wreck-on-kef-bir',
      { ...STARWARS_DATABANK, width: 640, height: 268 },
      'The second Death Star’s wreck, as The Rise of Skywalker shows it',
      'Finn, Poe and Rey on a grassy shore looking across a stormy sea at the station’s broken wreck on the moon Kef Bir — The Rise of Skywalker (2019), long after the battle.',
      'https://www.starwars.com/databank/kef-bir',
    ),
  ],
  story: [
    'The second Death Star is the larger station the Empire builds over the forest moon of Endor in Return of the Jedi (1983), shielded from the moon below. It is half-finished, yet its superlaser works; it is destroyed at the Battle of Endor once the shield generator on the moon falls.',
  ],
  canon: [
    'Its size is 200 km across in today’s canon, by the film’s 2017 junior novel as Wookieepedia cites it; the Legends books made it 160 km, and the 2009 starwars.com Databank, measuring the film’s models, about 900 km. The script calls it “half-completed”, its superstructure curling away from the finished part. Ultimate Star Wars (2015), as cited, has it held in a “stationary orbit” by the shield generator’s field; 560 levels, 2,471,647 aboard.',
  ],
  invented: [
    GALAXY_PARAGRAPH + ' The Endor system is at square H-16, in the Outer Rim, on the far side of the galaxy’s centre from Yavin.',
    'Where it is held: 3,000 km above the forest moon, so that it stands some 4° across in the moon’s sky; the canon gives no height. The moon is drawn unturned, so “over one place” is drawn over its noon, the point under its star — lit. Its dish is turned straight out from the moon, as in the film it fires on the Rebel fleet.',
    'Its model is N8’s “Death Star II” (Sketchfab, CC BY 4.0), given to the project by its author and adapted: the darkest of its materials lightened so that, under a single star, the unfinished parts read darker than the hull and not black, and its textures re-encoded for the web.',
  ],
  reality: [
    'No orbit keeps a station still over one place that low: with the moon’s invented mass and its 18-hour day, a synchronous orbit would be some 15,000 km up, and anything lower must be held by a force no known physics provides. Shown with the first Death Star, though in the story they never existed at once.',
  ],
};

const YAVIN: FictionAbout = {
  kind: 'Star system',
  photos: [
    officialStill(
      'yavin-4-temple',
      STARWARS_DATABANK,
      'Yavin 4, its temple under the gas giant Yavin',
      'The Rebels’ temple on Yavin 4 at dusk, the giant Yavin’s rim across the sky above it.',
      'https://www.starwars.com/databank/yavin-4',
    ),
    officialStill(
      'yavin-and-x-wings',
      { studio: '© Lucasfilm Ltd.', name: 'starwars.com', width: 640, height: 288 },
      'Yavin and Yavin 4, as Star Wars (1977) shows them',
      'X-wings and Y-wings forming up against the orange limb of Yavin, the blue moon Yavin 4 beyond.',
      'https://www.starwars.com/Yavin-4-history-gallery',
    ),
    officialStill(
      'yavin-4-jungle-and-y-wings',
      STARWARS_DATABANK,
      'Yavin 4’s jungle, as Star Wars (1977) shows it',
      'Y-wings flying out over the moon’s unbroken jungle canopy, a Rebel lookout in his tower at the left.',
      'https://www.starwars.com/databank/yavin-4',
    ),
  ],
  story: [
    'Yavin is the system of the Rebels’ base in Star Wars (1977): a gas giant, Yavin, and its fourth moon, a jungle world where the Rebellion hides in an ancient temple. The first Death Star comes round the giant to destroy the moon and is destroyed there.',
  ],
  canon: [
    'Its star is an orange K main-sequence star, by a Lucasfilm partwork as cited. The giant is orange and “nearly 200,000 km” across, by the junior novelisation as cited — 1.4 times Jupiter’s width; the reference books give it 26 moons, or 13. Yavin 4 is 10,200 km across, its year 4,818 days (Complete Locations, as cited). On the canon’s map the system is in square P-6, the Gordian Reach.',
  ],
  invented: [
    GALAXY_PARAGRAPH,
    'The star’s temperature, radius and mass, those of a K4 dwarf; the giant’s mass, 3.1 Jupiters, from the 4 g the Legends books give at its cloud tops; its orbit, some 5 AU, from Yavin 4’s year about the star’s chosen mass; Yavin 4’s orbit, 1.2 million km out so the giant spans 9.5° of its sky; every orbit’s plane, by a seed. The looks are this app’s own drawing.',
  ],
  reality: [
    'A giant 1.4 times Jupiter’s width is possible — hot or young giants are puffed up to twice it. A habitable moon of a giant planet is a real possibility astronomers search for; none is confirmed yet.',
  ],
};

const ENDOR: FictionAbout = {
  kind: 'Star system',
  photos: [
    officialStill(
      'endor-forest',
      STARWARS_DATABANK,
      'The forest moon of Endor, as Return of the Jedi shows it',
      'The moon’s giant forest, an Imperial walker and stormtroopers among the trees.',
      'https://www.starwars.com/databank/endor',
    ),
    officialStill(
      'death-star-ii-over-endor',
      { studio: '© Lucasfilm Ltd.', name: 'starwars.com' },
      'The forest moon from space, as Return of the Jedi shows it',
      'The forest moon’s limb below a Star Destroyer, the half-built second Death Star in orbit beside it.',
      'https://www.starwars.com/films/star-wars-episode-6-return-of-the-jedi-story-gallery',
    ),
    officialStill(
      'endor-ewok-village',
      STARWARS_DATABANK,
      'The Ewoks’ village on Endor, as Return of the Jedi shows it',
      'Bright Tree Village at night: huts and walkways lit by fires high among the forest moon’s giant trees.',
      'https://www.starwars.com/databank/bright-tree-village',
    ),
    officialStill(
      'endor-shuttle-over-the-moon',
      { studio: '© Lucasfilm Ltd.', name: 'starwars.com', width: 640, height: 288 },
      'Over the forest moon, as Return of the Jedi shows it',
      'The Rebels’ stolen Imperial shuttle passing a Star Destroyer above the forest moon’s limb, two more Star Destroyers and a small reddish moon beyond; the page does not name that moon. The film’s letterbox bars cut off.',
      'https://www.starwars.com/Endor-history-gallery',
    ),
  ],
  story: [
    'Endor is the system of the last battle of Return of the Jedi (1983): the second Death Star is built over the forest moon of the gas giant Endor, where the Ewoks live and the station’s shield generator stands.',
  ],
  canon: [
    'The forest moon is 4,900 km across, its year 402 days, its day 18 hours, its gravity “light”; the system has two stars, Endor I and Endor II — all from the official reference books as Wookieepedia cites them. The gas giant is 48,951 km across with nine major moons (The Rise of Skywalker: The Visual Dictionary, 2019, as cited). On the canon’s map the system is in square H-16, the Moddell sector.',
  ],
  invented: [
    GALAXY_PARAGRAPH,
    'The stars’ kinds, which the canon does not give: Endor I like the Sun, Endor II a red dwarf held 300 AU off; Endor’s mass, Neptune’s, and its orbit, about 1.07 AU, from the moon’s 402-day year; the moon’s orbit, 400,000 km out so the giant spans 7° of its sky; its gravity, the 0.85 g of the Legends books, for its mass; the planes, by a seed. The looks are this app’s own drawing.',
  ],
  reality: [
    'About half of Sun-like stars have a companion, and planets about one star of a wide pair are common. A moon 4,900 km across holding a warm, breathable air is the hard part: Titan, a little larger, keeps an air thicker than Earth’s only because it is cold.',
  ],
};

const LV_426: FictionAbout = {
  kind: 'Planetoid and its giant',
  photos: [
    publishedStill(
      'lv-426-nostromo-over-the-planetoid',
      { studio: ALIEN_STUDIO, site: 'Propstore', width: 640, height: 614 },
      'The Nostromo over LV-426, as Alien shows it',
      'The Nostromo, its refinery left behind, above the planetoid’s mottled brown, ochre and pale surface — a studio publicity still, the lead image of the page; a strip of empty black sky cut from its top.',
      'https://propstore.com/blog/nostromo-a-legend-born-and-born-again-2/',
    ),
    officialStill(
      'lv-426-derelict-space-jockey',
      { studio: ALIEN_STUDIO, name: '20th Century Studios', width: 640, height: 344 },
      'Inside the derelict on LV-426, as Alien shows it',
      'Three of the crew in their suits before the giant fossilised pilot in the derelict ship the crew finds on the planetoid.',
      'https://www.20thcenturystudios.com/movies/alien',
    ),
    officialStill(
      'lv-426-derelict-egg-chamber',
      { studio: ALIEN_STUDIO, name: '20th Century Studios', width: 640, height: 344 },
      'The derelict’s eggs, as Alien shows them',
      'In the derelict’s egg chamber a creature bursts from an opened egg at Kane’s helmet, his lamp blazing, more eggs in the dark around.',
      'https://www.20thcenturystudios.com/movies/alien',
    ),
  ],
  story: [
    'LV-426 is the small, storm-swept world in Alien (1979) where the crew of the towing ship Nostromo is woken to answer a signal, and finds a derelict alien ship and its cargo of eggs. In Aliens (1986) it has been settled, and lost.',
  ],
  canon: [
    'The film puts it “just short of Zeta II Reticuli”, and gives it as “a planetoid, 1,200 kilometres” across, turning in “about two hours”, with an air “almost primordial” — nitrogen, carbon dioxide, methane — over cold lava rock.',
    'The licensed books add the rest, shown unverified as the Xenopedia wiki cites them: it is a moon of a ringed gas giant, Calpamos (Alien: River of Pain, 2014), one of three; and its gravity is 0.86 g (Aliens: Colonial Marines Technical Manual, 1995).',
  ],
  invented: [
    'Calpamos’ size and mass, Saturn’s; its orbit, 5.2 AU from ζ² Reticuli, as far as Jupiter from the Sun, so that LV-426 is as cold as the film says; LV-426’s orbit, 900,000 km out, past the rings; the planes, by a seed. LV-426’s mass is that of rock at the film’s size, which gives some 0.05 g at the ground: the books’ 0.86 g would need a density of about 50 g/cm³, nine times Earth’s, and is shown but not used. The looks are this app’s own drawing.',
  ],
  reality: [
    'ζ² Reticuli is real: a Sun-like G1 dwarf 39 light years away, 0.91 times the Sun’s mass and 0.98 its radius, with ζ¹ Reticuli, a slightly smaller twin, some 3,700 AU from it (Harada et al. 2024). No planet is known about either; a ring of dust once reported about ζ² Reticuli is now thought to be background galaxies (Faramaz et al. 2018). The app draws both stars where Gaia measured them.',
  ],
};

const LV_223: FictionAbout = {
  kind: 'Moon',
  photos: [
    publishedStill(
      'lv-223-valley',
      { studio: PROMETHEUS_STUDIO, site: 'fxguide', width: 640, height: 273 },
      'LV-223, as Prometheus shows it',
      'The expedition’s transport and two ATVs driving up LV-223’s dark valley past standing markers toward the Engineers’ structure — MPC’s shot.',
      'https://www.fxguide.com/fxfeatured/prometheus-rebuilding-hallowed-vfx-space/',
    ),
    publishedStill(
      'lv-223-above-the-clouds',
      { studio: PROMETHEUS_STUDIO, site: 'fxguide', width: 640, height: 273 },
      'The Prometheus above the clouds, as Prometheus shows it',
      'The ship over a deck of cloud, a ring’s thin arc and the star beyond — MPC’s shot of the arrival; the page does not say which world’s clouds they are.',
      'https://www.fxguide.com/fxfeatured/prometheus-rebuilding-hallowed-vfx-space/',
    ),
    publishedStill(
      'lv-223-landing-site',
      { studio: PROMETHEUS_STUDIO, site: 'fxguide', width: 640, height: 273 },
      'On LV-223, as Prometheus shows it',
      'The crew in their suits at the foot of the landed ship’s ramp, a transport beside them, on a stony plain under mesas and broken cloud — MPC’s shot.',
      'https://www.fxguide.com/fxfeatured/prometheus-rebuilding-hallowed-vfx-space/',
    ),
    publishedStill(
      'lv-223-storm',
      { studio: PROMETHEUS_STUDIO, site: 'fxguide', width: 640, height: 273 },
      'The storm on LV-223, as Prometheus shows it',
      'The landed Prometheus on a bare plain as a wall of dust rolls toward it — the film’s silica storm, MPC’s shot.',
      'https://www.fxguide.com/fxfeatured/prometheus-rebuilding-hallowed-vfx-space/',
    ),
    publishedStill(
      'lv-223-ringed-planet',
      { studio: PROMETHEUS_STUDIO, site: 'fxguide', width: 640, height: 273 },
      'A ringed planet, as Prometheus shows it',
      'A pale ringed planet streaked with blue-grey, its rings nearly edge-on, two small moons beside it — MPC’s shot of the ship’s arrival; the page does not say which world it is.',
      'https://www.fxguide.com/fxfeatured/prometheus-rebuilding-hallowed-vfx-space/',
    ),
  ],
  story: [
    'LV-223 is the moon of Prometheus (2012) where the scientific ship Prometheus lands at Christmas 2093, following star maps found in ancient cave paintings, and finds the Engineers’ ship and what it carried — the world before Alien, where the films’ creature begins.',
  ],
  canon: [
    'The film, as a transcript gives it, shown unverified until checked against the film: a system with “a sun a lot like ours” and one moon able to hold life; 39.4 light years from Earth by the title card, arriving 21 December 2093; its air 71% nitrogen with more than 3% carbon dioxide — “two minutes without a suit, you’re dead” — and storms of silica at 200 km an hour. It names neither the star nor the giant.',
    'That it is a moon of Calpamos, LV-426’s giant, about ζ² Reticuli, is the licensed comic Prometheus: Fire and Stone’s (2014) and the books’, shown unverified as the Xenopedia wiki cites them.',
  ],
  invented: [
    'Its size, 5,000 km in radius, big enough to hold the air the film shows, and its mass at rock’s and iron’s density, 0.7 g at the ground; its orbit, 1.5 million km from Calpamos, beyond LV-426; its plane, Calpamos’ moons’. Its look is this app’s own drawing: grey-brown rock and dust.',
  ],
  reality: [
    'ζ² Reticuli is real, a Sun-like star 39.3 light years away — within a tenth of a light year of the film’s title card. No planet is known about it (Harada et al. 2024).',
  ],
};

/** An image from starwars.com, its size as converted (640 wide at most). */
function starWarsStill(
  name: string,
  size: readonly [number, number],
  where: 'databank' | 'site',
  title: string,
  caption: string,
  sourceUrl: string,
): FictionPhoto {
  const site = where === 'databank' ? STARWARS_DATABANK : { studio: '© Lucasfilm Ltd.', name: 'starwars.com' };
  return officialStill(name, { ...site, width: size[0], height: size[1] }, title, caption, sourceUrl);
}

/** What every one of the films' other worlds has invented about it, besides its own line. */
const SW_WORLDS_INVENTED =
  'Its star’s kind where the canon gives none, its distance from it — worked out from the canon’s year about that star’s mass — and its orbit’s plane, by a seed; its mass from the gravity the Legends books give, or 1 g where none is given. Its moons are not drawn. The look is this app’s own drawing.';

const TATOOINE_PAGE: FictionAbout = {
  kind: 'Star system',
  photos: [
    starWarsStill('sw-tatooine-droids', [640, 480], 'databank', 'Tatooine, as Star Wars (1977) shows it', 'C-3PO and R2-D2 alone in the dunes of the Jundland Wastes.', 'https://www.starwars.com/databank/tatooine'),
    starWarsStill('sw-tatooine-canyon', [640, 267], 'databank', 'A canyon on Tatooine', 'A robed figure sitting at the mouth of a sandstone canyon, the desert pale beyond.', 'https://www.starwars.com/databank/tatooine'),
    starWarsStill('sw-tatooine-sandstorm', [640, 480], 'databank', 'Mos Espa in a sandstorm', 'The domes and towers of Mos Espa half lost in blowing sand.', 'https://www.starwars.com/databank/tatooine'),
  ],
  story: [
    'Tatooine is the desert world under two suns where Luke Skywalker grows up and Star Wars (1977) begins; Anakin Skywalker is a slave there in The Phantom Menace (1999). Moisture farmers, Jawas, Tusken Raiders and the Hutts’ gangsters live on it.',
  ],
  canon: [
    'It is 10,465 km across, its year 304 days and its day 23 hours, with three moons and 1% of its surface water; it is the first planet from its two suns, Tatoo I and Tatoo II — the official reference books, as Wookieepedia cites them. On the canon’s map it is in square R-16, the Arkanis sector of the Outer Rim.',
  ],
  invented: [
    GALAXY_PARAGRAPH,
    'Its suns’ kinds, G1 and G2, the Legends books’; Tatoo II held 0.1 AU from Tatoo I so the two stand some 6° apart in its sky, and Tatooine drawn about Tatoo I alone, not about both, at the distance its year gives. ' + SW_WORLDS_INVENTED,
  ],
  reality: [
    'Planets round two suns are real: Kepler-16b, found in 2011, was nicknamed Tatooine — a cold giant, though. A rocky one has not been found yet; one is thought possible.',
  ],
};

const ALDERAAN_PAGE: FictionAbout = {
  kind: 'Star system',
  photos: [
    starWarsStill('sw-alderaan-death-star', [640, 290], 'databank', 'Alderaan and the Death Star, as Star Wars (1977) shows them', 'The first Death Star closing on Alderaan, the blue and white planet small beside it.', 'https://www.starwars.com/databank/alderaan'),
    starWarsStill('sw-alderaan-globe', [640, 360], 'databank', 'Alderaan from space', 'Alderaan’s seas and swirls of cloud, a long, slender starship passing in front of it.', 'https://www.starwars.com/databank/alderaan'),
    starWarsStill('sw-alderaan-city', [640, 360], 'databank', 'A city on Alderaan', 'White towers by a lake under snow-capped mountains.', 'https://www.starwars.com/databank/alderaan'),
  ],
  story: [
    'Alderaan is Princess Leia’s home world, peaceful and green, a power in the Senate. In Star Wars (1977) Grand Moff Tarkin destroys it with the first Death Star to make an example of it.',
  ],
  canon: [
    'It is 12,500 km across and its year 364 days (Super Graphic, as cited); its day 18 hours by one reference book, 24 by the Legends ones; forests, mountains and plains. On the canon’s map it is in square M-10, the Core Worlds.',
  ],
  invented: [
    GALAXY_PARAGRAPH,
    'Shown whole, as it was before the film destroys it. Its star, which the canon does not name: “Alderaan’s sun”, like the Sun. ' + SW_WORLDS_INVENTED,
  ],
  reality: [
    'To blow a planet of Earth’s size apart takes as much energy as the Sun gives out in a week, all at once; nothing known comes close.',
  ],
};

const HOTH_PAGE: FictionAbout = {
  kind: 'Star system',
  photos: [
    starWarsStill('sw-hoth-tauntaun', [640, 360], 'databank', 'Hoth, as The Empire Strikes Back shows it', 'A Rebel on a tauntaun on a ridge of snow.', 'https://www.starwars.com/databank/hoth'),
    starWarsStill('sw-hoth-walkers', [640, 421], 'site', 'The battle of Hoth, as The Empire Strikes Back shows it', 'Imperial walkers advancing through blowing snow on the Rebels’ trenches.', 'https://www.starwars.com/news/the-meaning-of-weather-in-star-wars'),
    starWarsStill('sw-hoth-rebel', [640, 480], 'databank', 'On Hoth’s ice', 'A Rebel in cold-weather gear and goggles in the snow.', 'https://www.starwars.com/databank/hoth'),
  ],
  story: [
    'Hoth is the ice world where the Rebels hide in Echo Base at the start of The Empire Strikes Back (1980), until the Empire finds them and its walkers break the base.',
  ],
  canon: [
    'It is “the sixth planet of the Hoth system” (the film); 7,200 km across, its day 23 hours, its year 549 of its own days, 526 standard ones, with three moons; its star pale and blue-white — the official reference books and the junior novelisation, as cited. On the canon’s map it is in square K-18, the Anoat sector, which Bespin shares.',
  ],
  invented: [
    GALAXY_PARAGRAPH,
    'Its star’s kind: the coolest that is blue-white, 10,000 K and 2.5 suns. Where in K-18 it is, and Bespin: the canon gives only the square, so each is at a spot in it seeded from its name. ' + SW_WORLDS_INVENTED,
  ],
  reality: [
    'Ice worlds are real — Europa, Enceladus. But at a 526-day year about a blue-white star Hoth would get some ten times Earth’s sunlight: its ice could not last.',
  ],
};

const DAGOBAH_PAGE: FictionAbout = {
  kind: 'Star system',
  photos: [
    starWarsStill('sw-dagobah-swamp', [640, 427], 'databank', 'Dagobah, as The Empire Strikes Back shows it', 'A misty swamp, gnarled trees rising from the water.', 'https://www.starwars.com/databank/dagobah'),
    starWarsStill('sw-dagobah-x-wing', [640, 360], 'databank', 'Luke’s X-wing in Dagobah’s swamp', 'Luke and R2-D2 beside the X-wing he has crashed in the fog.', 'https://www.starwars.com/databank/dagobah'),
    starWarsStill('sw-dagobah-yoda', [640, 360], 'databank', 'Yoda on Dagobah', 'Yoda reaching out with the Force, the swamp blue and grey behind him.', 'https://www.starwars.com/databank/dagobah'),
  ],
  story: [
    'Dagobah is the swamp world where Yoda hides after the Jedi fall, and where Luke goes to learn from him in The Empire Strikes Back (1980) and comes back to see him die in Return of the Jedi (1983).',
  ],
  canon: [
    'It is 14,410 km across (Complete Locations, 2016; the Legends books gave 8,900 km), its day 23 hours, its year 341 days, with one moon; the second planet of a dim white star, Darlo — the official reference books, as cited. On the canon’s map it is in square M-19, the Sluis sector.',
  ],
  invented: [GALAXY_PARAGRAPH, 'Darlo’s kind: a star a little whiter than the Sun. ' + SW_WORLDS_INVENTED],
  reality: ['Steaming swamps and forests over much of a planet are what Earth had in the Carboniferous, 300 million years ago.'],
};

const BESPIN_PAGE: FictionAbout = {
  kind: 'Star system',
  photos: [
    starWarsStill('sw-bespin-cloud-city', [640, 360], 'databank', 'Cloud City over Bespin, as The Empire Strikes Back shows it', 'The disc of Cloud City on its stalk above banks of cloud.', 'https://www.starwars.com/databank/cloud-city'),
    starWarsStill('sw-bespin-cloud-car', [640, 360], 'databank', 'A cloud car over Bespin', 'A twin-pod cloud car flying over the clouds, Cloud City beyond.', 'https://www.starwars.com/databank/bespin'),
    starWarsStill('sw-bespin-sky', [629, 354], 'databank', 'Bespin’s sky', 'Boba Fett on a landing platform, Bespin’s clouds pink and violet behind him.', 'https://www.starwars.com/databank/bespin'),
  ],
  story: [
    'Bespin is the gas giant where Lando Calrissian runs Cloud City, a mining colony floating in its air; in The Empire Strikes Back (1980) Vader waits there for Han and Leia, freezes Han in carbonite, and fights Luke.',
  ],
  canon: [
    'It is 118,000 km across, its day 12 hours, its year 14 standard years, with two moons; Cloud City is some 16 km across and 59,000 km above its core (Complete Locations, 2016, as cited — that line’s footnote is unclear, so it is shown uncertain). On the canon’s map it is in square K-18, the Anoat sector, which Hoth shares.',
  ],
  invented: [
    GALAXY_PARAGRAPH,
    'Its star, which the canon does not name: “Bespin’s sun”, like the Sun, about 5.8 AU off. Its mass, 0.6 Jupiters. Where in K-18 it is, a seeded spot. Cloud City is not drawn. ' + SW_WORLDS_INVENTED,
  ],
  reality: [
    'Floating cities have been studied for real for Venus, where some 50 km up the air is near Earth’s pressure and not far off its warmth.',
  ],
};

const CORUSCANT_PAGE: FictionAbout = {
  kind: 'Star system',
  photos: [
    starWarsStill('sw-coruscant-globe', [640, 640], 'site', 'Coruscant from space', 'Coruscant whole, its night side covered in the lights of one city.', 'https://www.starwars.com/news/star-wars-inside-intel-coruscant'),
    starWarsStill('sw-coruscant-night', [640, 480], 'databank', 'Coruscant’s night side', 'The planet’s limb against space, its dark face pricked with city lights.', 'https://www.starwars.com/databank/coruscant'),
    starWarsStill('sw-coruscant-city', [640, 268], 'databank', 'Coruscant’s city', 'Towers and the Jedi Temple to the horizon under a hazy sky.', 'https://www.starwars.com/databank/coruscant'),
  ],
  story: [
    'Coruscant is the capital of the Republic and then of the Empire, one city over the whole planet, seat of the Senate and of the Jedi Temple — at the centre of the prequel films (1999–2005).',
  ],
  canon: [
    'It is 12,240 km across, 207 to 251 million km from its star, its year 365 days, its day 24 hours, with four moons; its star, Coruscant Prime, a blue-white B main-sequence star — the official reference books, as cited. On the canon’s map it is in square L-9, the Core Worlds.',
  ],
  invented: [
    GALAXY_PARAGRAPH,
    'Here its orbit is the canon’s own; what is worked out is its star’s mass, 3.59 suns, from that orbit and its year by Kepler’s third law — a B star’s, as the canon says — and the star’s temperature and size for that mass. Its plane by a seed, its mass from the Legends books’ 1 g. Its moons are not drawn. Its surface is not this app’s: it is Mateusz Woliński’s (SpatialNeglect) “Coruscant” on Sketchfab, drawn after the films — its city by day, its lights by night and its clouds, the lights given here their amber and a scatter of smaller ones about the great rings.',
  ],
  reality: [
    'A planet built over pole to pole would have to shed its machines’ heat: a trillion people using power as rich countries do now would give off a tenth of the sunlight Earth takes in.',
  ],
};

const NABOO_PAGE: FictionAbout = {
  kind: 'Star system',
  photos: [
    starWarsStill('sw-naboo-royal-starship', [640, 360], 'databank', 'Naboo from space, as The Phantom Menace shows it', 'The Naboo royal starship, chrome-bright, above the planet’s blue and green limb.', 'https://www.starwars.com/databank/naboo'),
    starWarsStill('sw-naboo-starfighter', [640, 360], 'databank', 'A Naboo starfighter over Naboo', 'A yellow N-1 starfighter in orbit, the planet below.', 'https://www.starwars.com/databank/naboo'),
    starWarsStill('sw-naboo-theed', [640, 360], 'databank', 'Theed, Naboo’s capital', 'Theed’s domed palaces and green gardens.', 'https://www.starwars.com/databank/naboo'),
  ],
  story: [
    'Naboo is Padmé Amidala’s green, peaceful home world, and Palpatine’s; the Trade Federation invades it in The Phantom Menace (1999). The Gungans live in its seas.',
  ],
  canon: [
    'It is 12,120 km across, its day 26 hours, its year 312 days; the third planet of a yellow main-sequence star — the official reference books, as cited. On the canon’s map it is in square O-17, the Chommell sector of the Mid Rim.',
  ],
  invented: [GALAXY_PARAGRAPH, 'Its star’s kind: like the Sun, as yellow. ' + SW_WORLDS_INVENTED],
  reality: ['The most Earth-like of them. Rocky worlds Earth’s size in the warm zone of a Sun-like star are thought common; none is known yet.'],
};

const MUSTAFAR_PAGE: FictionAbout = {
  kind: 'Star system',
  photos: [
    starWarsStill('sw-mustafar-globe', [640, 640], 'site', 'Mustafar from space', 'Mustafar whole, dark rock veined with red lava.', 'https://www.starwars.com/news/star-wars-inside-intel-mustafar'),
    starWarsStill('sw-mustafar-globe-2', [640, 499], 'site', 'Mustafar from space', 'The planet glowing red against black space.', 'https://www.starwars.com/news/5-things-you-might-not-know-about-mustafar'),
    starWarsStill('sw-mustafar-lava', [640, 360], 'databank', 'Mustafar’s lava, as Revenge of the Sith shows it', 'Rivers of lava between black crags.', 'https://www.starwars.com/databank/mustafar'),
  ],
  story: [
    'Mustafar is the volcanic world where Anakin Skywalker falls to Obi-Wan in Revenge of the Sith (2005) and becomes Darth Vader; Vader later builds his castle there.',
  ],
  canon: [
    'It is 4,200 km across, its day 36 hours, its year 412 of them, with standard gravity and lava over 35% of it; the third planet of its star, Priate, kneaded between the gas giants Jestefad and Lefrani — the official reference books, as cited. On the canon’s map it is in square L-19, the Atravis sector.',
  ],
  invented: [GALAXY_PARAGRAPH, 'Priate’s kind, an orange dwarf. The two gas giants are not drawn. ' + SW_WORLDS_INVENTED],
  reality: [
    'Lava worlds are real: Io, kneaded by Jupiter, is the most volcanic body known. But standard gravity on a world 4,200 km across would need it three times as dense as Earth.',
  ],
};

const KASHYYYK_PAGE: FictionAbout = {
  kind: 'Star system',
  photos: [
    starWarsStill('sw-kashyyyk-canopy', [640, 271], 'databank', 'Kashyyyk’s forests', 'Forest-covered mountains to the horizon under a pale sky.', 'https://www.starwars.com/databank/kashyyyk'),
    starWarsStill('sw-kashyyyk-beach', [640, 360], 'databank', 'Kachirho on Kashyyyk, as Revenge of the Sith shows it', 'The Wookiee city’s great trees over a beach where its army gathers.', 'https://www.starwars.com/databank/kashyyyk'),
    starWarsStill('sw-kashyyyk-battle', [640, 273], 'databank', 'The battle of Kashyyyk, as Revenge of the Sith shows it', 'Droid tanks and gunships across the beach, from above.', 'https://www.starwars.com/databank/kashyyyk'),
  ],
  story: ['Kashyyyk is the forest world of the Wookiees, Chewbacca’s home; the Clone Wars reach it in Revenge of the Sith (2005), where Yoda fights beside the Wookiees.'],
  canon: [
    'It is 12,765 km across, its day 26 hours, its year 381 days, with three moons; its star is named Kashyyyk too — the official reference books, as cited. On the canon’s map it is in square P-9, the Mytaranor sector of the Mid Rim.',
  ],
  invented: [GALAXY_PARAGRAPH, 'Its star’s kind, like the Sun. ' + SW_WORLDS_INVENTED],
  reality: ['Trees kilometres tall cannot be: water cannot be drawn up much more than 130 m, about what Earth’s tallest redwoods reach.'],
};

const MILLENNIUM_FALCON_PAGE: FictionAbout = {
  kind: 'Starship',
  photos: [
    starWarsStill('sw-falcon-star-destroyers', [640, 355], 'databank', 'The Falcon, as The Empire Strikes Back shows it', 'The Falcon running from Star Destroyers.', 'https://www.starwars.com/databank/millennium-falcon'),
    starWarsStill('sw-falcon-asteroids', [640, 274], 'site', 'The Falcon in the asteroid field, as The Empire Strikes Back shows it', 'The Falcon weaving among tumbling asteroids.', 'https://www.starwars.com/news/millennium-falcon-essay-jason-fry'),
    starWarsStill('sw-falcon-hyperspace', [640, 360], 'databank', 'The Falcon into hyperspace, as The Last Jedi shows it', 'The Falcon jumping to lightspeed, the stars streaked into lines about it.', 'https://www.starwars.com/databank/millennium-falcon'),
    starWarsStill('sw-falcon-death-star-ii', [640, 274], 'databank', 'The Falcon in the second Death Star, as Return of the Jedi shows it', 'The Falcon racing out of the second Death Star’s tunnels ahead of the blast.', 'https://www.starwars.com/databank/millennium-falcon'),
  ],
  story: [
    'The Millennium Falcon is Han Solo’s ship, a battered freighter he won from Lando Calrissian, flown with Chewbacca. In Star Wars (1977) it carries Luke, Obi-Wan and the droids off Tatooine, and at the Battle of Yavin comes back to clear Luke’s run on the Death Star.',
  ],
  canon: [
    'It is 34.52 m long (The Force Awakens: Incredible Cross-Sections, 2015, as Wookieepedia cites it) and 25.61 m wide; Han boasts it made the Kessel Run in less than twelve parsecs (the film).',
  ],
  invented: [
    'Where it is: at Yavin, on the first Death Star’s circle about the giant, 150 km ahead of the station — 70 km clear of its surface — its bow turned toward Yavin 4, the Rebel base. Its shape: NintendObi-Wan’s “Millennium Falcon” on Sketchfab (CC BY 4.0), a remix of Stym’s (CC BY-SA 4.0) with its landing gear taken up — a fan’s model, not Lucasfilm’s.',
  ],
  reality: [
    'A ship of its size could be built; what none can do is cross a galaxy in hours. Light takes some 100,000 years.',
  ],
};

const NOSTROMO: FictionAbout = {
  kind: 'Starship',
  photos: [
    publishedStill(
      'nostromo-landing-legs',
      { studio: ALIEN_STUDIO, site: 'American Cinematographer', width: 640, height: 335 },
      'The Nostromo, as Alien shows it',
      'The Nostromo alone in space, its landing legs out before it sets down on the planetoid — a frame of the film from the magazine’s 1979 issue.',
      'https://theasc.com/articles/behind-the-scenes-of-alien',
    ),
    publishedStill(
      'nostromo-leaving-the-refinery',
      { studio: ALIEN_STUDIO, site: 'American Cinematographer', width: 640, height: 427 },
      'The Nostromo leaving its refinery, as Alien shows it',
      'The Nostromo from behind, its three engines lit, pulling away from the refinery it tows, a planet’s brown limb at the left.',
      'https://theasc.com/articles/behind-the-scenes-of-alien',
    ),
    publishedStill(
      'nostromo-descending',
      { studio: ALIEN_STUDIO, site: 'Propstore', width: 640, height: 272 },
      'The Nostromo coming down to LV-426, as Alien shows it',
      'The ship from below, a dark mass in the planetoid’s murky air, its landing lights blazing and its legs out — a frame of the film.',
      'https://propstore.com/blog/nostromo-a-legend-born-and-born-again-2/',
    ),
  ],
  story: [
    'The Nostromo is the towing ship of Alien (1979), seven crew in hypersleep on the long haul home with an ore refinery in tow, woken early by a signal from LV-426 — and the place where the film’s creature hunts them.',
  ],
  canon: [
    'The film’s opening text and its dialogue: a commercial towing vehicle, registration 180924609, crew seven, towing a refinery processing 20 million tons of mineral ore, ten months from Earth. Over LV-426 it settles into an equatorial orbit, leaves the refinery there and lands. Its length was 800 ft, 244 m, in the production’s own design (The Book of Alien, 1979); the licensed Weyland-Yutani Report (2014) makes it 334 m. Both shown, the first drawn.',
  ],
  invented: [
    'Its orbit: 300 km above LV-426’s equator, its bow along its motion; the film gives no height. The refinery, two miles long in the design, is not drawn. Its model is doclusifer2’s “Crucero Remolcador Nostromo” (Sketchfab, CC BY 4.0), a fan’s model of the film’s ship, given its textures for the web and compressed, nothing removed; lit by ζ² Reticuli.',
  ],
  reality: [
    'ζ² Reticuli is real and 39 light years from the Sun. Ten months from there to Earth is some fifty times the speed of light: the film’s ships go faster than light, as no known physics allows.',
  ],
};

const ENTERPRISE_KELVIN: FictionAbout = {
  kind: 'Starship',
  photos: [
    officialStill(
      'enterprise-riverside',
      STARTREK_COM_KELVIN,
      'The Enterprise under construction at Riverside, as Star Trek (2009) shows it',
      'Kirk looks up at the Enterprise in its frame at the Riverside shipyard, Iowa, years before its launch.',
      'https://www.startrek.com/news/star-trek-and-the-motion-picture-new-fans',
    ),
    officialStill(
      'enterprise-at-saturn',
      STARTREK_COM_KELVIN,
      'The Enterprise at Saturn, as Star Trek (2009) shows it',
      'The Enterprise rising out of Saturn’s rings to face Nero’s Narada.',
      'https://www.startrek.com/news/enterprise-starfleets-finest-flagships',
    ),
    officialStill(
      'enterprise-kelvin-bridge',
      { ...STARTREK_COM_KELVIN, height: 267 },
      'The Enterprise’s bridge, as Star Trek (2009) shows it',
      'Spock and Kirk on the Enterprise’s white bridge, Chekov and Sulu at the helm and the bridge crew at their stations behind them.',
      'https://www.startrek.com/news/star-trek-and-the-motion-picture-new-fans',
    ),
  ],
  story: [
    'The USS Enterprise of Star Trek (2009) is the original ship rebuilt for a new timeline — the “Kelvin timeline”, split from the original series’ when a ship from the future destroys the USS Kelvin. Launched in 2258 under Captain Pike, it is soon Kirk’s.',
  ],
  canon: [
    'The film: registry NCC-1701, its maiden voyage in 2258, built at the Riverside shipyard in Iowa. Its length is never said on screen; the official supplementary material — Star Trek: The Art of the Film (2009) and the Blu-ray’s featurette — gives 725 m, after earlier figures from 366 m to 1,200 m during production; its crew about 1,100, by the official touring exhibit. Shown unverified, as Memory Alpha cites them.',
  ],
  invented: [
    'Where it is: in Earth orbit, 1,000 km up, where the film launches it and gathers the fleet before it leaves for Vulcan. Not at the Vulcan drawn by 40 Eridani A, which is the original series’ — in this ship’s timeline Vulcan is destroyed that same year. Its model is LoganRolphh’s “Star trek online | U.S.S. Enterprise (Kelvin)” (Sketchfab, CC BY 4.0), the ship as a game draws it, given its textures for the web and compressed, nothing removed; lit by the Sun.',
  ],
  reality: [
    'Nothing near its size has flown: the ISS, the largest thing ever put in orbit, is 109 m across, and this is 725 m. A ship this size in a 1,000 km orbit would go round Earth every 105 minutes.',
  ],
};

const TMA_1: FictionAbout = {
  kind: 'Artefact',
  photos: [
    publishedStill(
      'tma-1-excavation',
      { studio: TURNER, site: 'American Cinematographer', width: 640, height: 290 },
      'TMA-1 in its excavation at Tycho, as 2001 shows it',
      'Floyd’s party walking down into the floodlit pit toward the monolith, in the film’s lunar night.',
      'https://theasc.com/articles/filming-2001-a-space-odyssey',
    ),
    publishedStill(
      'tma-1-pit-and-mountains',
      { studio: TURNER, site: 'NASA History', width: 576, height: 326 },
      'The excavation at Tycho from above, as 2001 shows it',
      'The floodlit pit from above its end: the monolith on its floor, suited figures walking down the ramp at the right, the Moon’s jagged mountains beyond the walls — a frame of the film.',
      'https://www.nasa.gov/history/50-years-ago-1968-welcomed-2001/',
    ),
    publishedStill(
      'tma-1-touched',
      { studio: TURNER, site: 'Screen Rant', width: 640, height: 320 },
      'TMA-1 touched, as 2001 shows it',
      'A suited astronaut reaching out a gloved hand to the monolith’s black face, the floodlights glaring behind him — a frame of the film.',
      'https://screenrant.com/2001-space-odyssey-most-breathtaking-moments-stanley-kubrick-sci-fi-classic/',
    ),
  ],
  story: [
    'TMA-1 — Tycho Magnetic Anomaly One — is the black slab dug up on the Moon in 2001: A Space Odyssey (1968). Struck by the first sunlight in four million years, it sends one piercing signal toward Jupiter, and Discovery is sent after it.',
  ],
  canon: [
    'The film’s dialogue: found “near the crater Tycho”, “buried 40 feet below the lunar surface”, “deliberately buried” some four million years ago, its one signal “aimed at Jupiter”. Clarke’s novel, written alongside the film, makes it 11 ft high and 1¼ by 5 ft across, in the ratio “1 to 4 to 9”, the squares of the first three integers (though 1¼ : 5 : 11 is really 1 : 4 : 8.8), three million years buried and some 15 m down, its signal aimed at Japetus, a moon of Saturn. The novel’s figures are quoted at second hand and shown unverified.',
  ],
  invented: [
    'The spot: on Tycho’s floor, 5 km north of its central peak — the film says only near the crater. Its broad face to the north. It stands on the ground, not at the bottom of the film’s excavation, which the Moon’s surface here does not have. Its shape is drawn here, a black box in the novel’s proportions, the novel’s 11 ft high.',
  ],
  reality: [
    'Tycho is real: 85 km across, about 108 million years old, its rays the brightest on the full Moon. The Moon has no global magnetic field, only weak patches frozen into its crust, so a strong buried anomaly would stand out as the film’s does.',
  ],
};

const BIG_BROTHER: FictionAbout = {
  kind: 'Artefact',
  photos: [
    publishedStill(
      'big-brother-jupiter',
      { studio: TURNER, site: 'Centauri Dreams', width: 550, height: 226 },
      'Big Brother over Jupiter, as 2010 shows it',
      'The monolith between Jupiter and Io, something bursting from its face, with the Leonov and Discovery before it — from the 1984 film.',
      'https://www.centauri-dreams.org/2020/07/31/the-peoples-space-odyssey-2010-the-year-we-make-contact/',
    ),
    publishedStill(
      'discovery-leonov-and-the-dark-spot',
      { studio: TURNER, site: 'Looper', width: 640, height: 360 },
      'Discovery and the Leonov before Jupiter, as 2010 shows them',
      'Discovery with the Leonov fastened along it, dark against Jupiter, as a black spot spreads over the planet at the left — from the 1984 film.',
      'https://www.looper.com/355019/the-untold-truth-of-2010-the-year-we-make-contact/',
    ),
  ],
  story: [
    'In 2010: Odyssey Two (1982) Clarke moves the second monolith where the 1968 film had shown it, to Jupiter: “Big Brother”, a slab the same shape as TMA-1 but two kilometres long, waiting between Jupiter and its moon Io, where Discovery was left adrift. Peter Hyams filmed the novel in 1984.',
  ],
  canon: [
    'The novel puts it at the Lagrange point L1 between Jupiter and Io, and gives it as two kilometres long; both are taken from secondary sources and shown unverified. In the novel of 2001 the second monolith stood instead on Japetus, at the centre of the white oval on its face.',
  ],
  invented: [
    'Its pose: its broad face turned to Io, its height across the plane of Io’s orbit. L1 itself is worked out here: inside Io’s orbit by the Hill radius, (μ/3)^⅓ of Io’s distance — some 10,500 km — moving with Io. Its shape is drawn here, in TMA-1’s proportions, 2 km high.',
  ],
  reality: [
    'L1 is a real place, but an unstable one: anything left there drifts away within days unless it keeps station. Jupiter–Io L1 lies deep in Jupiter’s radiation belts, in the torus of ions Io’s volcanoes feed — about the harshest place in the Solar System to park.',
  ],
};

const RAMA: FictionAbout = {
  kind: 'Starship',
  photos: [],
  story: [
    'Rendezvous with Rama (1973): in 2131 a body taken for an asteroid, designated 31/439, turns out to be a hollow cylinder 50 km long, spinning every four minutes, passing through the Solar System on its way between the stars. The crew of the Endeavour has a few weeks inside it before it swings past the Sun and leaves.',
  ],
  canon: [
    'From the novel, quoted at second hand and shown unverified: a cylinder 50 km long and 20 km across; at least ten trillion tons; a spin of once in four minutes; found while still outside Jupiter’s orbit, moving at more than 100,000 km/h on a hyperbola that takes it round the Sun within twenty million kilometres and out again — then, near the Sun, under its own drive, away toward the Large Magellanic Cloud.',
  ],
  invented: [
    'Its orbit, from the novel’s figures: a perihelion of 20 million km (0.134 AU) and 100,000 km/h at Jupiter’s distance give an eccentricity of 1.065 — 20.8 km/s left over far from the Sun, 117 km/s at closest approach. Its way out is aimed at the Large Magellanic Cloud, in the plane least inclined to the ecliptic that does so: 85°, since the cloud lies near the south ecliptic pole. Its perihelion on 1 July 2131, the novel giving no day. Its own drive is not drawn: it stays on the hyperbola. Its shape is drawn here, a grey cylinder in the novel’s proportions; the ends’ rings and the hull’s panels are this app’s.',
  ],
  reality: [
    'Things do come through from between the stars: ʻOumuamua in 2017, comet Borisov in 2019 and 3I/ATLAS in 2025, each on a hyperbola about the Sun, as Rama’s. All three were far smaller — a few hundred metres to a few kilometres — and none was anyone’s ship.',
  ],
};

const DISCOVERY: FictionAbout = {
  kind: 'Starship',
  photos: [
    publishedStill(
      'discovery-in-space',
      { studio: TURNER, site: 'American Cinematographer', width: 640, height: 287 },
      'Discovery, as 2001: A Space Odyssey shows it',
      'Discovery at full length among the stars, its engines nearest, the sphere of its command module at the far end — a frame of the film.',
      'https://theasc.com/articles/filming-2001-a-space-odyssey',
    ),
    publishedStill(
      'discovery-pod-bay',
      { studio: TURNER, site: 'American Cinematographer', width: 640, height: 360 },
      'Discovery’s pod bay, as 2001 shows it',
      'The sphere of Discovery’s command module close up, a pod coming out of the lit pod bay, the long spine and its antenna beyond — a frame of the film.',
      'https://theasc.com/articles/filming-2001-a-space-odyssey',
    ),
    publishedStill(
      'discovery-and-leonov-at-io',
      { studio: TURNER, site: 'Space.com', width: 640, height: 360 },
      'Discovery and the Leonov, as 2010 shows them',
      'The Leonov close in the foreground at the left, Discovery small beyond it, Jupiter above and Io’s orange surface below — from the 1984 film.',
      'https://www.space.com/entertainment/space-movies-shows/looking-back-at-2010-the-criminally-underrated-sequel-to-2001-a-space-odyssey',
    ),
    publishedStill(
      'discovery-against-the-light',
      { studio: TURNER, site: 'Looper', width: 640, height: 359 },
      'Discovery against a blaze of light, as 2010 shows it',
      'Discovery seen from its sphere’s end, the spine and dish beyond, before a blazing light ringed in red — from the 1984 film.',
      'https://www.looper.com/355019/the-untold-truth-of-2010-the-year-we-make-contact/',
    ),
  ],
  story: [
    'Discovery is the ship of 2001: A Space Odyssey (1968), sent to Jupiter after the signal TMA-1 sent there: Bowman and Poole awake, three scientists asleep, and HAL 9000, the computer that turns on them. In 2010: Odyssey Two (1982) and its film (1984) the Leonov finds it nine years later, adrift between Jupiter and Io by the monolith Big Brother, and brings HAL back.',
  ],
  canon: [
    'Clarke’s novel of 2001 makes it “almost 400 feet long”, with a sphere 40 feet across at its head; quoted at second hand and shown unverified. The 1968 film gives no length; its models were 15 and 54 feet long. An 800 ft often quoted for the 1984 film has no source we could find, and is not used. That 2010 finds it by Big Brother, at the Jupiter–Io L1 point, is the novel’s as secondary sources give it, and the 1984 film shows the two together.',
  ],
  invented: [
    'How far from the monolith: 10 km ahead of the L1 point along Io’s motion, so Big Brother stands behind it in view. Its tumble in 2010 is not drawn: it holds still, its sphere toward Io. Its model is uperesito’s “Discovery 1” (Sketchfab, CC BY 4.0) — whose page says it came from the Celestia Motherlode, so its first author may be another — given its textures for the web and compressed, nothing removed; scaled to the novel’s 400 ft and lit by the Sun.',
  ],
  reality: [
    'No crewed ship has gone past the Moon. Jupiter has been reached by robots only — Pioneer, Voyager, Galileo, Juno — and Io’s neighbourhood is among the harshest places there are: Jupiter’s radiation belts would kill a crew in days.',
  ],
};

const ENDURANCE: FictionAbout = {
  kind: 'Starship',
  photos: [
    publishedStill(
      'endurance-and-ranger',
      { studio: INTERSTELLAR_STUDIO, site: 'DNEG, the film’s visual-effects house', width: 640, height: 467 },
      'The Endurance and a Ranger, as Interstellar shows them',
      'A Ranger docked at the Endurance’s hub among the ring’s modules, seen from below, Earth behind — the ship still in Earth orbit, before Saturn.',
      'https://www.dneg.com/show/interstellar',
    ),
    publishedStill(
      'endurance-at-saturn',
      { studio: INTERSTELLAR_STUDIO, site: 'Looper', width: 640, height: 359 },
      'The Endurance at Saturn, as Interstellar shows it',
      'The Endurance a tiny ring beside Saturn’s dark limb, the rings in the lower right — a frame of the film.',
      'https://www.looper.com/875821/the-most-pause-worthy-moments-in-interstellar/',
    ),
    publishedStill(
      'endurance-in-the-wormhole',
      { studio: INTERSTELLAR_STUDIO, site: 'Digital Trends', width: 640, height: 427 },
      'The Endurance in the wormhole, as Interstellar shows it',
      'The Endurance whole, its twelve modules in a ring about the hub, in the streaked pink light of the passage through the wormhole — a frame of the film.',
      'https://www.digitaltrends.com/movies/interstellar-10-anniversary-feature/',
    ),
    publishedStill(
      'endurance-and-lander-over-ice',
      { studio: INTERSTELLAR_STUDIO, site: 'Looper', width: 640, height: 359 },
      'The Endurance over an icy world, as Interstellar shows it',
      'The Endurance from above over a white, icy world, debris spraying from it, a Lander small below it at the left — the page does not name the world. A frame of the film.',
      'https://www.looper.com/875821/the-most-pause-worthy-moments-in-interstellar/',
    ),
  ],
  story: [
    'The Endurance is the ship of Interstellar (2014): a ring of twelve modules that NASA, in secret, sends through the wormhole near Saturn to follow the Lazarus missions to Gargantua’s planets. It carries two Rangers, the small craft that fly down to a planet and back, and a Lander, the heavy one, and spins for gravity.',
  ],
  canon: [
    'The film, as dialogue and what it shows: twelve modules in a ring; its crew Cooper, Brand, Romilly and Doyle, with the robots TARS and CASE; two years to Saturn. Its size is the production’s: fxguide gives the miniature built by New Deal Studios as 14 ft at 1:15 — 64 m across. The largest Ranger built was 14 m, as Mat Irvine gives it (Scale Model News, 2015). No length for the Lander is published that we found. All shown unverified.',
  ],
  invented: [
    'Where they are: on the wormhole’s own circle about Saturn, the Endurance 10 km short of it with its bow toward it — the moment before the film takes it through. The Ranger and the Lander ride docked to it in the film; here they are drawn apart, 300 m ahead and behind, so each can be found and seen. The Lander’s 20 m is this app’s. The models are devPilot’s “Interstellar | Endurance [High Fidelity]”, ReiSakisaka’s “Interstellar Ranger” and Crusty Bread’s “Lander exterior model from Interstellar” (Sketchfab, all CC BY 4.0), given their textures for the web and compressed, nothing removed; lit by the Sun.',
  ],
  reality: [
    'A spinning ring for gravity is real engineering, studied since the 1950s and never flown at this size. Saturn takes real probes some seven years, swinging past other planets on the way; the film’s two years would need a far stronger engine than any flown.',
  ],
};

const INTERSTELLAR_WORMHOLE: FictionAbout = {
  kind: 'Wormhole',
  photos: [
    publishedStill(
      'wormhole-endurance',
      {
        studio: '© Paramount Pictures and Warner Bros. Entertainment Inc.',
        site: 'Smithsonian Magazine',
        width: 640,
        height: 415,
      },
      'The wormhole, as Interstellar shows it',
      'The wormhole whole, a sphere showing the sky of another galaxy, with the Endurance a small ring before it — a frame from the film’s trailer.',
      'https://www.smithsonianmag.com/science-nature/would-astronauts-survive-interstellar-trip-through-wormhole-180953269/',
    ),
    publishedStill(
      'wormhole-edge',
      {
        studio: '© Warner Bros. Entertainment Inc.',
        site: 'James, von Tunzelmann, Franklin & Thorne (Am. J. Phys. 83, 486, 2015), fig. 12',
        width: 550,
        height: 565,
        licence: 'CC BY-NC-ND 3.0, from O. James et al., “Visualizing Interstellar’s Wormhole”, Am. J. Phys. 83, 486 (2015), doi:10.1119/1.4916949',
      },
      'The wormhole’s edge, close up',
      'The edge of the wormhole, the other galaxy smeared around it and the stars beside it streaked — cropped from the film by the visual-effects team who made it.',
      'https://arxiv.org/abs/1502.03809',
    ),
    publishedStill(
      'wormhole-close-with-endurance',
      { studio: INTERSTELLAR_STUDIO, site: 'DNEG, the film’s visual-effects house', width: 640, height: 360 },
      'The wormhole close to, as Interstellar shows it',
      'The Endurance a small ring before the wormhole’s face, the dust clouds of the other galaxy bright through it and its edge curving below — DNEG’s image from the film.',
      'https://www.dneg.com/news/visualizing-interstellars-wormhole',
    ),
  ],
  story: [
    'In Interstellar (2014) a wormhole appears near Saturn, placed there — the film suggests — by someone in the future. Cooper’s crew takes the Endurance through it to the planets of the black hole Gargantua, in another galaxy, looking for a home for a dying Earth.',
  ],
  canon: [
    'Its geometry is the production’s own, published by Kip Thorne — the film’s scientific adviser and executive producer — with the visual-effects team that drew it (James, von Tunzelmann, Franklin & Thorne, “Visualizing Interstellar’s Wormhole”, American Journal of Physics, 2015): a throat of radius 1 km, chosen by Nolan; a very short wormhole, its throat 10 m long; its lensing spread over 50 m; its gravity Earth’s or less. Seen from outside it is a sphere through which the far galaxy shows, bent into an Einstein ring at its edge. The film says it is near Saturn and appeared 48 years earlier.',
  ],
  invented: [
    'Where it is about Saturn: on a circle 800,000 km out, between Rhea’s and Titan’s orbits. Its look is this app’s: a sphere 2 km across, showing an invented galaxy’s sky, bent straight through at the middle and ever more toward the edge. That bending is a likeness of the paper’s, not its equations.',
  ],
  reality: [
    'Wormholes are allowed by general relativity, but keeping one open takes matter of negative energy density, which no known physics provides in any useful amount, and none has ever been seen. Thorne worked on the question in earnest in the 1980s; Interstellar grew out of it.',
  ],
};

const TRISOLARIS: FictionAbout = {
  kind: 'Planet',
  photos: [
    publishedStill(
      'trisolaris-scorched',
      { studio: '© Netflix', site: 'VFX Voice', width: 640, height: 272, note: 'Image from the series' },
      'The San-Ti world burnt, as 3 Body Problem shows it',
      'Sophon on the San-Ti world in a chaotic era, its ground molten after the three suns rose — from Netflix’s 3 Body Problem (2024), episode 3.',
      'https://vfxvoice.com/seizing-the-opportunity-to-visualize-the-3-body-problem/',
    ),
    publishedStill(
      'trisolaris-suns',
      { studio: '© Netflix', site: 'Post Magazine', width: 580, height: 247, note: 'Image from the series' },
      'A sun in the San-Ti sky, as 3 Body Problem shows it',
      'Sophon floating in a golden, cloudy sky before a great white sun, a second disc overlapping it — from Netflix’s 3 Body Problem (2024).',
      'https://www.postmagazine.com/Press-Center/Daily-News/2024/-I-3-Body-Problem-I-VFX-producer-Steve-Kullback.aspx',
    ),
    publishedStill(
      'trisolaris-pink-desert',
      { studio: '© Netflix', site: 'Cartoon Brew', width: 640, height: 272, note: 'Image from the series' },
      'The San-Ti world in the game, as 3 Body Problem shows it',
      'A trail of footprints across a pink, cracked desert toward a pyramid on the horizon under a low sun, a robed figure on it — the San-Ti world as the series’ virtual-reality game shows it, Netflix’s 3 Body Problem (2024).',
      'https://www.cartoonbrew.com/vfx/3-body-problem-vfx-supervisor-stefen-fangmeier-on-balancing-interplanetary-realities-in-netflixs-ambitious-new-sci-fi-series-239189.html',
    ),
  ],
  story: [
    'In Liu Cixin’s The Three-Body Problem (2006; in English 2014) Trisolaris is the home of a civilization whose world wanders among three suns — burnt when one comes close, frozen when all three are far, its people dehydrating themselves to wait out the chaos. When a signal from Earth reaches them, they send a fleet. Netflix’s 3 Body Problem (2024) calls them the San-Ti.',
  ],
  canon: [
    'The novel places it at Alpha Centauri, the nearest stars, about four light years away; it gives stable and chaotic eras, and a fleet that will take some 450 years to reach Earth (the series says 400). No size, mass or orbit is given. Taken from summaries, shown unverified.',
  ],
  invented: [
    'Its size and mass, Earth’s; its orbit, about α Centauri B where B gives Earth’s sunlight, 0.71 AU, in the plane of A and B’s own orbit. The real system is not the novel’s, so the chaos is not drawn — the world goes round B steadily. B and not A, since A’s habitable zone is where this app draws Avatar’s Polyphemus. Its surface is this app’s drawing: dark rock, old salt seas, ground cracked by heat and cold.',
  ],
  reality: [
    'α Centauri is real: A and B, two Sun-like stars 11 to 35 AU apart on an 80-year orbit, and Proxima, a red dwarf some 13,000 AU away. A planet close about A or B keeps a steady orbit; no world there has three suns of comparable pull. One planet is confirmed in the system, Proxima b, about Proxima.',
  ],
};

const ARRAKIS: FictionAbout = {
  kind: 'Planet and its moons',
  photos: [
    publishedStill(
      'arrakis-worm',
      { studio: '© Legendary and Warner Bros. Entertainment Inc.', site: 'DNEG, the film’s visual-effects house', width: 640, height: 268 },
      'A sandworm in Arrakis’ deep desert, as Dune shows it',
      'A sandworm rising out of the open desert at dusk before Paul and Jessica — from Denis Villeneuve’s Dune (2021).',
      'https://www.dneg.com/show/dune',
    ),
    publishedStill(
      'arrakis-dunes',
      { studio: '© Warner Bros. Entertainment Inc.', site: 'VFX Voice', width: 640, height: 338 },
      'The dunes of Arrakis, as Dune: Part Two shows them',
      'Sand seas to the horizon, Paul and Chani small on a crest — from Dune: Part Two (2024).',
      'https://vfxvoice.com/?p=13144059',
    ),
    publishedStill(
      'arrakeen',
      { studio: '© Legendary and Warner Bros. Entertainment Inc.', site: 'VFX Voice', width: 640, height: 446 },
      'Arrakeen, as Dune shows it',
      'Arrakeen from above, a city of terraced, slatted stone blocks filling a valley among bare rock mountains — from Denis Villeneuve’s Dune (2021).',
      'https://vfxvoice.com/?p=13134336',
    ),
    publishedStill(
      'arrakis-harvester',
      { studio: '© Warner Bros. Entertainment Inc.', site: 'VFX Voice', width: 640, height: 302 },
      'A spice harvester on Arrakis, as Dune: Part Two shows it',
      'The struts and tracks of a spice harvester over open sand, dust rising, figures small beneath it — from Dune: Part Two (2024).',
      'https://vfxvoice.com/?p=13144059',
    ),
  ],
  story: [
    'Arrakis — Dune — is Frank Herbert’s desert planet (1965): no open water, its sand seas ridden by the giant sandworms whose spice makes interstellar travel possible. The Atreides are given it and betrayed on it; Paul becomes Muad’Dib, named for the desert mouse whose shape the Fremen see on the second moon.',
  ],
  canon: [
    'The novel’s glossary: “the planet known as Dune; third planet of Canopus”; two moons, the first larger, with a human fist on its face, the second smaller, with the kangaroo mouse. No open water anywhere. Herbert gives no figure for its size, its day, its year, its gravity or its moons’ orbits.',
  ],
  invented: [
    'Its size and mass, Earth’s. Its orbit: 95 AU from Canopus, where that star gives a little more than Earth’s sunlight — Canopus is some 10,700 times as bright as the Sun — so its year would be about three centuries. The moons’ sizes, 1,200 and 700 km in radius, and orbits. The planes, by a seed. The Dune Encyclopedia (1984) gives other figures, but the franchise has since set it aside, so they are not used. Its surface is this app’s drawing: ergs from pole to pole, belts of rock, small white caps at the poles.',
  ],
  reality: [
    'Canopus is real, the second brightest star in the night sky: a bright giant about 310 light years away, some 71 times the Sun’s radius and nearly ten times its mass (Domiciano de Souza et al. 2021). It is only about 30 million years old, too young for a world to have grown life of its own; no planet is known about it.',
  ],
};

const CALADAN: FictionAbout = {
  kind: 'Planet',
  photos: [
    publishedStill(
      'caladan-herald-ship',
      { studio: '© 2021 Warner Bros. Entertainment Inc.', site: 'DNEG, the film’s visual-effects house', width: 640, height: 268 },
      'Caladan, as Dune shows it',
      'The Emperor’s herald’s round ship on a wet plain among Caladan’s forested mountains, the Atreides settlement below at the right — from Dune (2021).',
      'https://www.dneg.com/show/dune',
    ),
    officialStill(
      'caladan-beach',
      { studio: '© Legendary and Warner Bros. Entertainment Inc.', name: 'warnerbros.com', width: 640, height: 270 },
      'Caladan’s shore, as Dune shows it',
      'Paul on a grey beach under a cliff, the sea and dark mountains beyond, boxy ships in the overcast sky — from Dune (2021).',
      'https://www.warnerbros.com/movies/dune',
    ),
    publishedStill(
      'caladan-assembly',
      { studio: '© 2021 Warner Bros. Entertainment Inc.', site: 'VFX Voice', width: 640, height: 270 },
      'The Atreides assembled on Caladan, as Dune shows it',
      'The Atreides ranks drawn up on a wet stone court before the herald’s party, banners between them, forest and cliffs behind — from Dune (2021).',
      'https://vfxvoice.com/?p=13134336',
    ),
  ],
  story: [
    'Caladan is the Atreides’ world in Frank Herbert’s Dune (1965), where Paul grows up: a world of seas, the family’s castle on its cliffs above the ocean, its people fishermen and growers of pundi rice. The novel opens there, the night before the family leaves it for Arrakis.',
  ],
  canon: [
    'The novel’s glossary: “third planet of Delta Pavonis; birthworld of Paul-Muad’Dib”; pundi rice, its chief export. An epigraph calls it “a paradise world for our form of life”. Herbert gives no figure for its size, its day, its year or any moons.',
  ],
  invented: [
    'Its size and mass, Earth’s. Its orbit: 1.11 AU from δ Pavonis, where the star — 1.24 times as bright as the Sun (Rains et al. 2020) — gives Earth’s sunlight, so its year is 1.14 of ours. Its plane, by a seed. Its surface is this app’s drawing: seas over three quarters of it, green and brown coasts and islands, heavy weather.',
  ],
  reality: [
    'δ Pavonis is real: a G8 subgiant 19.9 light years away, a little heavier and brighter than the Sun and richer in metals, 1.2 times its radius as measured by interferometry (Rains et al. 2020). It is among the nearby stars thought best placed to keep a temperate planet; none is known about it.',
  ],
};

const GIEDI_PRIME: FictionAbout = {
  kind: 'Planet',
  photos: [
    publishedStill(
      'giedi-prime-arena',
      { studio: '© Legendary and Warner Bros. Entertainment Inc.', site: 'DNEG, the film’s visual-effects house', width: 640, height: 448 },
      'Giedi Prime, as Dune: Part Two shows it',
      'The Harkonnen arena, colourless under the black sun, great ships along its stands and ranks massed on its floor — from Dune: Part Two (2024).',
      'https://www.dneg.com/show/dune-part-two',
    ),
    publishedStill(
      'giedi-prime-feyd-in-the-arena',
      { studio: '© Legendary and Warner Bros. Entertainment Inc.', site: 'VFX Voice', width: 640, height: 338 },
      'Feyd-Rautha in the Giedi Prime arena, as Dune: Part Two shows it',
      'Feyd-Rautha raising a knife on the colourless arena floor, a fallen man at his feet, black stands crowded behind — from Dune: Part Two (2024).',
      'https://vfxvoice.com/?p=13144059',
    ),
    publishedStill(
      'giedi-prime-fireworks',
      { studio: '© Legendary and Warner Bros. Entertainment Inc.', site: '/Film', width: 640, height: 359 },
      'Fireworks over Giedi Prime, as Dune: Part Two shows it',
      'Fireworks bursting like ink blots of white light over the Harkonnens’ black buildings at night — from Dune: Part Two (2024).',
      'https://www.slashfilm.com/1645765/denis-villeneuve-dune-2-black-and-white-fireworks-goal/',
    ),
  ],
  story: [
    'Giedi Prime is the homeworld of House Harkonnen in Frank Herbert’s Dune (1965), the Atreides’ enemies: Baron Vladimir Harkonnen rules the Imperium’s spice from it until the Emperor gives Arrakis to Leto Atreides. By Heretics of Dune (1984), millennia later, it is called Gammu.',
  ],
  canon: [
    'The novel’s glossary: “the planet of Ophiuchi B (36), homeworld of House Harkonnen”, a “median-viable planet” of little photosynthesis. It gives no number among its star’s planets, and Herbert no figure for its size, its day, its year or any moons. Denis Villeneuve’s Dune: Part Two (2024) shows it under a black sun, its light without colour — the film’s, not the novel’s.',
  ],
  invented: [
    'Its size and mass, Earth’s. Its orbit: 0.55 AU from 36 Ophiuchi B, where that star — a third as bright as the Sun — gives about Earth’s sunlight, so its year is 0.44 of ours; and inside the 0.6 AU or so that A’s close pass every 470 years leaves stable. Its plane, by a seed. The Dune Encyclopedia (1984) makes it the third planet with a 2.6-year year, which B’s light and A’s pull would not allow; it is not used. Its surface is this app’s drawing: more land than sea, little green, grey seas under a brown haze.',
  ],
  reality: [
    '36 Ophiuchi is real, three orange dwarfs 19.4 light years away: A and B, each about four-fifths of the Sun’s mass, on a 470-year orbit so eccentric they come within 6.5 AU of each other and swing out to some 150 (Irwin, Yang & Walker 1996), and C 4,400 AU off. No planet is known about any of them; a temperate one about B would be kept (Jankowski et al. 2026). The app draws A and B each on that orbit.',
  ],
};

const INSTALLATION_04: FictionAbout = {
  kind: 'Ring world',
  photos: [
    officialStill(
      'installation-04-and-threshold',
      { studio: HALO_STUDIO, name: 'Halo Waypoint', width: 640, height: 332 },
      'Installation 04 and Threshold, as Halo: Campaign Evolved shows them',
      'A Forerunner structure on a cliff over a beach, the ring’s band climbing into the sky before the pink giant Threshold — from the 2026 remake of the first game’s campaign; the studio’s watermark strip cut from its foot.',
      'https://www.halowaypoint.com/news/introducing-halo-campaign-evolved',
    ),
    publishedStill(
      'installation-04-marines-on-the-beach',
      { studio: HALO_STUDIO, site: 'xbox.com', width: 640, height: 360, note: 'Image from the franchise' },
      'Installation 04, as Halo: Combat Evolved Anniversary shows it',
      'Marines moving up a beach from a landed Pelican, the ring’s band climbing into the sky at the left and the vast purple curve of Threshold above — a screenshot from the game’s store page.',
      'https://www.xbox.com/en-US/games/store/halo-combat-evolved-anniversary/C1XFHQSGWGD1',
    ),
    publishedStill(
      'installation-04-ring-over-the-sea',
      { studio: HALO_STUDIO, site: 'xbox.com', width: 640, height: 360, note: 'Image from the franchise' },
      'The ring over the sea, as Halo: Combat Evolved Anniversary shows it',
      'A Forerunner structure on a beach, and beyond the sea the ring’s band rising from the horizon into the sky — a screenshot from the game’s store page.',
      'https://www.xbox.com/en-US/games/store/halo-combat-evolved-anniversary/C1XFHQSGWGD1',
    ),
    publishedStill(
      'installation-04-pelican-over-the-sea',
      { studio: HALO_STUDIO, site: 'Halo Waypoint', width: 640, height: 273, note: 'Image from the franchise' },
      'Over the ring’s sea, as Halo: Campaign Evolved shows it',
      'The Master Chief at a Pelican’s open door over a wide sea, two more Pelicans flying beside — from the 2026 remake; the page does not say where on the ring. Its letterbox bars, with the studio’s watermark, cut off.',
      'https://www.halowaypoint.com/news/introducing-halo-campaign-evolved',
    ),
  ],
  story: [
    'Installation 04, Alpha Halo, is the ring of Halo: Combat Evolved (Bungie, 2001): an ancient world in the shape of a band, ten thousand kilometres across, land and sea and sky on its inner face. In September 2552 the UNSC Pillar of Autumn, fleeing the fall of Reach, finds it hanging beside the gas giant Threshold, and the Master Chief learns what it was built for.',
  ],
  canon: [
    'From Bungie’s and 343 Industries’ own books and site, as Halopedia’s footnotes cite them, all shown unverified until read at their source: 10,000 km across and 318 km wide, with 0.992 g, an air of nitrogen and oxygen at one atmosphere and its weather kept between −23 and 40 °C (Halo: The Essential Visual Guide, 2011); built about 97,445 BCE (Halo Waypoint); at the L1 point between Threshold and its largest moon, Basis (Halo Waypoint; the Sybex guide of 2001, from Bungie’s story bible). Threshold is the seventh and largest of Soell’s planets, 214,604 km across, with twelve moons (Halo Waypoint), “purplish-orange” in Halo: The Flood (2003). Soell has nine planets and an asteroid belt (Halo 5), lies in the Orion Arm, and is near ε Eridani (Halo Wars 2). The campaign ends with the ring destroyed.',
  ],
  invented: [
    'Where Soell is: 20 light years from the real ε Eridani, in a direction seeded from its name; the canon says only that it is near. Its star: Sun-like, nobody gives its type. Threshold’s mass, Jupiter’s, and its orbit, at Jupiter’s distance from a Sun-like star. Basis: 2,500 km in radius, 500,000 km from Threshold, so that both fill the ring’s sky as the game shows them; at that distance the L1 point is 14,000 km from Basis. The ring is drawn still, its axis upright to Threshold’s orbit, so Soell lies in its plane and lights its inner face — as it turns, that face would pass from day to night; to give 0.992 g it would turn once every 75 minutes. Its walls, a twelfth of its width high, and its land — grass and forest, grey cliffs, snow, lakes and narrow seas under thin cloud — are this app’s own drawing, not the game’s art.',
  ],
  reality: [
    'No such ring exists, but the idea is real engineering: a band spun for gravity, as Larry Niven’s far larger Ringworld (1970) and studies of space habitats since the 1970s have it. At 10,000 km across, turning for 0.992 g, its rim would move at 7 km/s; holding together against that asks for a material at the limit of what flawless carbon nanotubes could do in theory, and nothing made comes close.',
  ],
};

const REACH: FictionAbout = {
  kind: 'Planet',
  photos: [
    officialStill(
      'reach-highlands',
      { studio: HALO_STUDIO, name: 'xbox.com' },
      'Reach, as Halo: Reach shows it',
      'A Falcon over Reach’s misty highlands, a tower standing in the haze beyond — a screenshot from the game’s store page.',
      'https://www.xbox.com/en-US/games/store/halo-reach/BTD24M1QCD56',
    ),
    publishedStill(
      'reach-city-from-a-falcon',
      { studio: HALO_STUDIO, site: 'xbox.com', width: 640, height: 359, note: 'Image from the franchise' },
      'A city on Reach, as Halo: Reach shows it',
      'A Spartan at a Falcon’s open side over a city’s towers in rain under a pink sky, the sea beyond — a screenshot from the game’s store page, which does not name the city.',
      'https://www.xbox.com/en-US/games/store/halo-reach/9NLGW5MXWKJ6',
    ),
    publishedStill(
      'reach-moon-at-night',
      { studio: HALO_STUDIO, site: 'xbox.com', width: 640, height: 360, note: 'Image from the franchise' },
      'Reach at night, as Halo: Reach shows it',
      'A Spartan with a sniper rifle on a misty hillside among bare trees, a moon high in the sky and an aurora above — a soft 720p screenshot from the game’s store page, which does not say which moon it is.',
      'https://www.xbox.com/en-US/games/store/halo-reach/BTD24M1QCD56',
    ),
  ],
  story: [
    'Reach is the human world of Halo: Reach (Bungie, 2010): the UNSC’s great military stronghold, where the Spartans were trained, and the planet whose fall to the Covenant in August 2552 the game follows to its end. Halo: Combat Evolved begins with the Pillar of Autumn escaping it.',
  ],
  canon: [
    'From Bungie, as Halopedia’s footnotes cite it, all shown unverified until read at their source: the second planet of ε Eridani, with 1.08 g, a 27-hour day and a 390-day year (Bungie.net, 2010); 15,273 km across (Bungie, 2010); an air of oxygen and nitrogen at one atmosphere, from −26 to 42 °C (Halo: The Essential Visual Guide, 2011). Two moons: Csodaszarvas, the larger, ringed, with a thick air and solid ground, and Turul, the smaller, barren and barely round, captured long ago (Bungie.net; Halo: Reach). The Halo Encyclopedia puts ε Eridani 10.5 light years from the Sun, as it is.',
  ],
  invented: [
    'Its mass, 1.55 Earths, worked out from Bungie’s gravity and diameter; its orbit, 0.98 AU, worked out from its 390-day year about ε Eridani’s measured mass, 0.82 Suns. Its plane, and its moons’, that of the real planet ε Eridani b. The moons’ sizes — Turul 150 km, Csodaszarvas 1,900 km — and their distances, 60,000 and 300,000 km, are chosen. The surfaces are this app’s own drawing.',
  ],
  reality: [
    'ε Eridani is real: a young orange dwarf, under a billion years old, 10.5 light years away, a third as bright as the Sun. It has one known planet, ε Eridani b, a giant about Jupiter’s mass 3.5 AU out (Thompson et al. 2025), and two belts of dust. At Reach’s 0.98 AU it would get only a third of the sunlight Earth does: too cold for the world the game shows without a far stronger greenhouse than Earth’s. In 1960 Frank Drake listened to ε Eridani in the first search for alien radio signals; nothing was heard.',
  ],
};

const GARGANTUA: FictionAbout = {
  kind: 'Black hole',
  photos: [
    publishedStill(
      'gargantua',
      { studio: INTERSTELLAR_STUDIO, site: 'DNEG, the film’s visual-effects house', width: 640, height: 466 },
      'Gargantua, as Interstellar shows it',
      'The black hole nearly edge-on: its disc a bright line across the black shadow, and the far side of the disc bent up over it and down under it into a ring — DNEG’s image, made by tracing light through the hole’s curved space.',
      'https://www.dneg.com/show/interstellar',
    ),
    publishedStill(
      'gargantua-over-a-shallow-sea',
      { studio: INTERSTELLAR_STUDIO, site: 'DNEG, the film’s visual-effects house', width: 640, height: 466 },
      'Gargantua over Miller’s planet, as Interstellar shows it',
      'Gargantua’s shadow and the arc of its disc filling the sky over a flat grey sea, a Ranger small on the water at the horizon — the page does not name the world; the film’s world of shallow sea is Miller’s.',
      'https://www.dneg.com/show/interstellar',
    ),
    publishedStill(
      'ranger-over-an-icy-world',
      { studio: INTERSTELLAR_STUDIO, site: 'DNEG, the film’s visual-effects house', width: 640, height: 466 },
      'A Ranger over an icy world, Gargantua beyond, as Interstellar shows them',
      'A Ranger’s wing over a world of ice and frozen cloud, Gargantua blazing over its limb — the page does not name the world; the film’s icy one is Mann’s.',
      'https://www.dneg.com/show/interstellar',
    ),
    publishedStill(
      'millers-wave',
      { studio: INTERSTELLAR_STUDIO, site: 'Looper', width: 640, height: 359 },
      'A wave on Miller’s planet, as Interstellar shows it',
      'A wave as high as a mountain range rising across the horizon of a grey sea under scattered cloud — Miller’s planet, which the page does not name. A frame of the film.',
      'https://www.looper.com/875821/the-most-pause-worthy-moments-in-interstellar/',
    ),
    publishedStill(
      'edmunds-planet-wreck',
      { studio: INTERSTELLAR_STUDIO, site: 'Screen Rant', width: 640, height: 320 },
      'Edmunds’ planet, as Interstellar shows it',
      'Edmunds’ wrecked pod under fallen boulders, a tattered flag on a pole above it, a dry rocky plain and low hills beyond — a frame of the film.',
      'https://screenrant.com/interstellar-edmunds-death-rockslide-blackhole-time-explained/',
    ),
  ],
  story: [
    'Gargantua is the black hole of Interstellar (Christopher Nolan, 2014), on the far side of the wormhole near Saturn. Three worlds go round it that the Lazarus missions scouted for a new home: Miller’s, so close to it that an hour there is seven years outside; Mann’s, frozen; and Edmunds’, where the film ends, Brand setting up the first camp.',
  ],
  canon: [
    'Kip Thorne, the film’s scientific adviser, gives Gargantua 100 million times the Sun’s mass, a horizon about a billion kilometres round, and a spin within one part in 100 trillion of the most a black hole can have — what Miller’s time needs (The Science of Interstellar, 2014, as space.com’s excerpt prints it). The film’s images were made by tracing light through a spinning hole’s space, its spin there 0.6 of the most; its disc thin and “anemic”, about the Sun’s surface temperature, its Doppler shift — one side far brighter and bluer — left out by Nolan’s choice (James, von Tunzelmann, Franklin & Thorne 2015, as its summaries give it). The film gives Miller’s planet a shallow sea and waves as tall as mountains, Mann’s ice under frozen clouds, Edmunds’ rock and breathable air. All shown unverified until read in print.',
  ],
  invented: [
    'Where it is: the film names no galaxy, only that the wormhole leads to another. Thorne likens Gargantua to the black hole at the centre of Andromeda, so it is put at the centre of a real spiral of Andromeda’s type and size, its distance measured, picked from the Cosmicflows-4 catalogue by a seed: ESO 328-41, 208 million light years away. It is drawn without spin — the hole this app’s lensing knows — so its horizon is 295 million km across, twice Thorne’s, and its shadow and disc are traced ray by ray, without Doppler shift as in the film. The disc runs from 3.6 to 12 horizons in its galaxy’s plane. Miller’s world goes round at 3.1 horizons, just inside the disc’s edge, where about this hole time runs 1.39 times slower, not the film’s 61,000; Edmunds’ at 2,090 AU, where the disc — 4.4 million Suns’ light at 4,500 K — gives Earth’s sunlight; Mann’s three times farther, with a ninth of it. The worlds’ sizes, Earth’s; their surfaces, this app’s drawing.',
  ],
  reality: [
    'Black holes of 100 million Suns are real and common at the centres of big galaxies: Andromeda’s has some 140 million. The film’s images are among the most exact ever made of one and gave Thorne and its visual-effects team two papers. The first image of a real black hole, M87* by the Event Horizon Telescope in 2019, shows the same thing, a ring of light bent round a shadow. No planet is known about any black hole, and the discs of real ones this big that feed are far hotter than the film’s, shining in ultraviolet and X-rays.',
  ],
};

/** Each page by its key (ids.ts). */
/*
The Expanse, left out for now (Maxi, 2026-12-07; core/fiction.ts): its two pages, kept to put back.

const CERES_STATION: FictionAbout = {
  kind: 'Dwarf planet · the real Ceres',
  photos: [
    officialStill(
      'ceres-holdens-message',
      { studio: EXPANSE_STUDIO, name: 'syfy.com, The Expanse', width: 640, height: 360 },
      'A street on Ceres, as The Expanse shows it',
      'A crowded street under Ceres’s arched ceiling of sky screens, balconies stacked high on one side, where Holden’s message plays on a big screen — from the first season’s third episode, “Remember the Cant”.',
      'https://www.syfy.com/the-expanse/photos/remember-the-cant-season-1-episode-3',
    ),
    officialStill(
      'ceres-riot',
      { studio: EXPANSE_STUDIO, name: 'syfy.com, The Expanse', width: 640, height: 360 },
      'Belters gathering on Ceres, as The Expanse shows them',
      'Belters crowding a street on Ceres with clubs and placards — “Our water, our air”, “OPA for life” — as tension builds towards the riot, in the first season’s third episode, “Remember the Cant”.',
      'https://www.syfy.com/the-expanse/photos/remember-the-cant-season-1-episode-3',
    ),
    officialStill(
      'ceres-administrative-plaza',
      { studio: EXPANSE_STUDIO, name: 'syfy.com, The Expanse', width: 640, height: 360 },
      'The Administrative Plaza of Ceres, as The Expanse shows it',
      'Miller, in his hat, and Havelock with a station official in the white offices of Ceres’s Administrative Plaza — the Ceres Station emblem on the wall, a UN flag, gardens through the window. From the first season’s second episode, “The Big Empty”.',
      'https://www.syfy.com/the-expanse/photos/the-big-empty-season-1-episode-2',
    ),
    officialStill(
      'ceres-dockmasters-office',
      { studio: EXPANSE_STUDIO, name: 'syfy.com, The Expanse', width: 640, height: 360 },
      'The docks of Ceres, as The Expanse shows them',
      'Miller with the dock master in his office on Ceres’s docks, its long windows onto the dock behind them and a screen showing a globe — from the first season’s second episode, “The Big Empty”.',
      'https://www.syfy.com/the-expanse/photos/the-big-empty-season-1-episode-2',
    ),
  ],
  story: [
    'Leviathan Wakes (2011), the first of James S. A. Corey’s nine Expanse novels, and the series made from them (Syfy 2015–2018, Amazon 2019–2022) open on Ceres, a few centuries on: hollowed out and spun, the busiest port of the Belt, where food from Ganymede, water from Saturn’s rings and metal from the asteroids change hands. Detective Miller works its tunnels, and the search he is sent on for a missing girl, Julie Mao, sets the rest going.',
  ],
  canon: [
    'From the novel, its own words as readers’ ebook highlights reproduce them, shown unverified until read in print: spinning it up to 0.3 g took Tycho Manufacturing half a generation; the station keeps a 24-hour day of light; the curve of its inner levels is close enough to see. Its six million people, and a million more passing through, are the plot summaries’ and fan wikis’, which cite no page. The series, on Syfy’s own pages, has it spun by engines at its poles.',
  ],
  invented: [
    'Nothing is drawn over Ceres: it keeps its own orbit, size, spin and the surface Dawn mapped, and the fiction adds its name, its panel and this page. The turn that would give 0.3 g at its surface, once in about 42 minutes, is worked out here and not drawn — the novel gives no figure, and the place where its 0.3 g is felt, deep inside or near the surface, is not said.',
  ],
  reality: [
    'Ceres is real: 939 km across, the largest body in the Belt and a third of its mass, with ice under its dark crust and bright salts in Occator crater, mapped by NASA’s Dawn from 2015 to 2018. It turns once in 9 hours; anything much faster than 2¼ hours would throw its own surface off, so a Ceres spun for 0.3 g would have to be held together by what was built in it.',
  ],
};

const THE_RING: FictionAbout = {
  kind: 'Gate',
  photos: [
    officialStill(
      'the-ring',
      { studio: EXPANSE_STUDIO, name: 'syfy.com, The Expanse', width: 640, height: 360 },
      'The Ring, as The Expanse shows it',
      'The Ring, a thin circle of the protomolecule’s making, alone among the stars beyond Uranus — from the third season’s seventh episode, “Delta-V”.',
      'https://www.syfy.com/the-expanse/photos/delta-v-season-3-episode-7',
    ),
    officialStill(
      'the-ring-slow-zone',
      { studio: EXPANSE_STUDIO, name: 'syfy.com, The Expanse', width: 640, height: 360 },
      'Inside the Ring, as The Expanse shows it',
      'The Thomas Prince through the gate and inside the slow zone, in its blue-green haze, the Ring’s rim below — from the third season’s tenth episode, “Dandelion Sky”.',
      'https://www.syfy.com/the-expanse/photos/dandelion-sky-season-3-episode-10',
    ),
    officialStill(
      'the-ring-station',
      { studio: EXPANSE_STUDIO, name: 'syfy.com, The Expanse', width: 640, height: 360 },
      'The Station in the slow zone, as The Expanse shows it',
      'A ball of blue-white light in the slow zone, where a nuclear blast set off at the Station is held within its field, part of a ship at the left — from the third season’s twelfth episode, “Congregation”.',
      'https://www.syfy.com/the-expanse/photos/congregation-season-3-episode-12',
    ),
    officialStill(
      'the-ring-gates',
      { studio: EXPANSE_STUDIO, name: 'syfy.com, The Expanse', width: 640, height: 360 },
      'The gates beyond the Ring, as The Expanse shows them',
      'Round openings onto other stars, row on row in the slow zone’s blue — the gates, as the third season shows them in “Dandelion Sky”; SYFY’s recap does not name them.',
      'https://www.syfy.com/the-expanse/photos/dandelion-sky-season-3-episode-10',
    ),
  ],
  story: [
    'At the end of Caliban’s War (2012) the protomolecule that came down on Venus at the end of Leviathan Wakes leaves it as a structure and flies out past the planets, to stop beyond the orbit of Uranus. Abaddon’s Gate (2013) — and the series’ third season — is about what it is: a ring, a gate to a starless “slow zone” and, through it, to some thirteen hundred other stars. Later novels are set on the worlds beyond.',
  ],
  canon: [
    'From Abaddon’s Gate, its own words as readers’ highlights reproduce them: an artificially sustained Einstein–Rosen bridge. The rest is the plot summaries’ and fan wikis’, no page cited, and shown unverified: a thousand kilometres across (one summary says miles, which looks like a slip); two AU beyond Uranus’s orbit; behind it a starless sphere about a million kilometres across, with a station at its centre about 5 km across, where anything moving faster than 600 m/s is caught and stopped; and, round that sphere’s edge, 1,373 gates.',
  ],
  invented: [
    'Which way it lies from the Sun: the canon gives only how far, so its direction is seeded from its name, in the plane of the planets. Held still there, as the fan wikis say it is, and not on an orbit; its face toward the Sun. Its band, 15 km wide and 12 km deep, grey and grainy, is the drawing’s, after the series’ thin hoop; open, the stars showing through it, as the series shows it from outside. The slow zone, its station and the other gates are not drawn.',
  ],
  reality: [
    'An Einstein–Rosen bridge is a real solution of Einstein’s equations, from 1935, but it pinches shut faster than light could cross it; held open, as Thorne and Morris showed in 1988, it would need matter of negative energy, which nobody has found in any amount that would do. Nothing can stay still 21 AU from the Sun either: let go there, it falls in in about 17 years.',
  ],
};
*/

const PREY_STUDIO = '© 2017 Bethesda Softworks LLC, a ZeniMax Media company';
const MOONCRASH_STUDIO = '© 2018 Bethesda Softworks LLC, a ZeniMax Media company';
const PREY_TOUR = 'https://bethesda.net/en/news/prey-guided-tour-of-talos-i';
const PREY_STEAM = 'https://store.steampowered.com/app/480490/Prey/';
const MOONCRASH_STEAM = 'https://store.steampowered.com/app/865670/';

const TALOS_I_PAGE: FictionAbout = {
  kind: 'Space station',
  photos: [
    officialStill(
      'talos-i-scale',
      { studio: PREY_STUDIO, name: 'bethesda.net, Prey', width: 480, height: 640 },
      'Talos I to scale, as Bethesda’s infographic draws it',
      'The whole station, 720 m long, a tower crossed by long arms, beside the International Space Station, the Empire State Building, the Titanic and others drawn to the same scale.',
      PREY_TOUR,
    ),
    officialStill(
      'talos-i-blueprint',
      { studio: PREY_STUDIO, name: 'bethesda.net, Prey', width: 534, height: 640 },
      'Talos I’s blueprint, as Bethesda published it',
      'The station cut away in an in-world engineering drawing, its sectors labelled from the Arboretum under the dome at the top down to the reactor at its foot.',
      PREY_TOUR,
    ),
    officialStill(
      'talos-i-eva',
      { studio: PREY_STUDIO, name: 'prey.bethesda.net, Prey', width: 640, height: 360 },
      'Outside Talos I, as Prey shows it',
      'Morgan Yu floating in a spacesuit outside the station’s gold-ribbed hull, TranStar’s name along it, a dark globe far below.',
      'https://web.archive.org/web/20160824154131/https://prey.bethesda.net/assets/images/features/f3-2.jpg',
    ),
    publishedStill(
      'talos-i-lobby-earth',
      { studio: PREY_STUDIO, site: 'the game’s Steam page', width: 640, height: 360, note: 'Image from the franchise' },
      'Talos I’s lobby, Earth beyond it, as Prey shows them',
      'Morgan Yu in the station’s Art Deco lobby, Earth hanging beyond its tall windows — the publisher’s screenshot, its logo in the corner.',
      PREY_STEAM,
    ),
    officialStill(
      'talos-i-lobby',
      { studio: PREY_STUDIO, name: 'bethesda.net, Prey', width: 640, height: 360 },
      'Talos I’s lobby, as Prey shows it',
      'The lobby’s brass rails, gilded statues and glowing TranStar sign: the station’s look, a future in the style of the 1930s.',
      PREY_TOUR,
    ),
    publishedStill(
      'talos-i-guts',
      { studio: PREY_STUDIO, site: 'the game’s Steam page', width: 640, height: 360, note: 'Image from the franchise' },
      'Inside the GUTS, as Prey shows them',
      'The station’s weightless utility tunnels, signs pointing to the Magnetosphere and the cargo tunnel.',
      PREY_STEAM,
    ),
    officialStill(
      'talos-i-kletka-unit',
      { studio: PREY_STUDIO, name: 'bethesda.net, Prey', width: 297, height: 192 },
      'Kletka’s unit, as the blueprint draws it',
      'The containment unit at the station’s core, left from the old Kletka, 23 m across and 40 m long — a detail of the blueprint.',
      PREY_TOUR,
    ),
  ],
  story: [
    'Talos I is the station of Prey (Arkane Studios, 2017), set in a history where Kennedy survived and the space race never ended. Begun in 1963 as Kletka, a secret Soviet–American station built to hold an alien caught in orbit, it was bought by the TranStar Corporation and grown into a research station near the Moon. Morgan Yu wakes on it in 2032, among the shape-shifting Typhon that got loose.',
  ],
  canon: [
    'The publisher’s own pages: it orbits the Moon (its Steam page); it is TranStar’s (bethesda.net, 2016); 720 metres long, in Bethesda’s infographic beside the ISS’s 109 — its blueprint says 921 by 505 by 326 m, and also not to scale. The lobby’s own exhibit, as IGN’s screenshots show it: Kletka of 1963 gave it its skeleton, and it has been in full use since 2030. A TranScribe, as the Prey wiki transcribes it, has it drift at “the LaGrange point”, naming none; a loading screen calls it home to hundreds. Those two shown unverified.',
  ],
  invented: [
    'Which point it is at: the Earth–Moon L1 point, between the two, about 58,000 km from the Moon. The game says only that it orbits the Moon, and a TranScribe that it drifts at a Lagrange point; from L1 Earth shows through its windows, as the publisher’s pictures show it, where from L2 the Moon would hide it. Gundam’s Side 5 is drawn at that point too, so Talos I is drawn 15,000 km behind it along the Moon’s motion. Its model is DozzaBB’s “Talos One - 2022” (Thingiverse, CC BY-SA), a print kit he remodelled from the game’s station; the bronze and gold are painted here, the kit having no colours.',
  ],
  reality: [
    'The largest thing built in space is the International Space Station, 109 m across; Talos I would be nearly seven times longer. The Earth–Moon L1 point is real, and spacecraft have flown about such points, but it is unstable: a station there would drift off within weeks without firing its engines.',
  ],
};

const PYTHEAS_PAGE: FictionAbout = {
  kind: 'Moon base',
  photos: [
    publishedStill(
      'pytheas-labs-earth',
      { studio: MOONCRASH_STUDIO, site: 'the game’s Steam page', width: 640, height: 337, note: 'Image from the franchise' },
      'Pytheas Labs, Earth beyond, as Prey: Mooncrash shows them',
      'The angular, pyramid-shaped Pytheas Labs on the grey lunar ground, Earth’s night side in the black sky.',
      MOONCRASH_STEAM,
    ),
    publishedStill(
      'pytheas-crater',
      { studio: MOONCRASH_STUDIO, site: 'the game’s Steam page', width: 640, height: 360, note: 'Image from the franchise' },
      'Under Pytheas’s dome, as Prey: Mooncrash shows it',
      'Inside the crater base under its dome, a sign pointing to Pytheas Labs, the Crew Annex and MoonWorks.',
      MOONCRASH_STEAM,
    ),
    publishedStill(
      'pytheas-interior',
      { studio: MOONCRASH_STUDIO, site: 'the game’s Steam page', width: 640, height: 337, note: 'Image from the franchise' },
      'Inside Pytheas, as Prey: Mooncrash shows it',
      'A plant-filled atrium with a sweeping staircase, signs to the escape pods and the labs.',
      MOONCRASH_STEAM,
    ),
  ],
  story: [
    'Pytheas is TranStar’s base on the Moon in Prey: Mooncrash (Arkane Studios, 2018), the expansion to Prey. Something has gone wrong there too, and a hacker in orbit relives, again and again, the last hours of five of its people trying to get off the Moon.',
  ],
  canon: [
    'From the game’s own text, an in-game book as IGN’s screenshots show it: it lies deep in a crater at the lunar pole, in permanent shadow, among ice, and helium-3, hydrogen and platinum are mined beneath it. Its Steam page calls it a secret TranStar moon base.',
  ],
  invented: [
    'Which pole and which crater: the game names neither, so it is put at the centre of Shackleton, the south pole’s best-known crater, mostly in permanent shadow. What is drawn is one building, Pytheas Labs, a white pyramid 40 m high as the game shows it — the height, and the shape as this app’s own, are not the game’s.',
  ],
  reality: [
    'Shackleton is real, 21 km across and 4.2 km deep at the Moon’s south pole, its floor never lit by the Sun; ice is thought to lie in such craters, and NASA’s Artemis program plans to land near them for it. Helium-3 is in the Moon’s soil too, a few parts per billion, brought by the solar wind; mining it is an idea, not yet a plan anyone has funded.',
  ],
};

const CHARON_RELAY: FictionAbout = {
  kind: 'Mass relay',
  photos: [],
  story: [
    'Mass Effect (BioWare, 2007–2012) is set in the 2180s, among relays left across the galaxy by a vanished people, each throwing ships to another light years off in moments. Humanity finds its first in 2149: Charon, Pluto’s moon, was one all along, under a shell of ice. Through it humans reach Arcturus, and from there the galaxy.',
  ],
  canon: [
    'From the games, as the Fextralife wikis and PC Gamer’s timeline quote them — the Codex itself was not read here, so all is shown unverified: Charon was a relay once encased in ice and taken for a moon; Pluto is the “gravitational anchor” of the relay to Arcturus; it was found in 2149 from the Prothean data dug up on Mars in 2148; and freeing it made Pluto’s orbit round, in 2157. No source looked at gives a relay’s size.',
  ],
  invented: [
    'Nothing drawn is the game’s: this is the real Charon, as it is, with its name and its page — today, in the game’s history, it would still be in its ice, taken for a moon.',
  ],
  reality: [
    'Charon is real, 1,212 km across, half Pluto’s width, so large the two go round a point between them. New Horizons flew past in 2015 and saw canyons, smooth plains and a reddish cap at its pole; nothing under its ice but more ice and rock.',
  ],
};

const THEMIS: FictionAbout = {
  kind: 'Gas giant',
  photos: [],
  story: [
    'In Mass Effect the relay at Charon leads to Arcturus, and there, at the L5 point of the gas giant Themis, humanity builds Arcturus Station, the capital of its Systems Alliance and its fleet’s home. In Mass Effect 3 (2012) the Reapers destroy it.',
  ],
  canon: [
    'From Mass Effect 3’s galaxy map, as the Fextralife wiki gives it, so shown unverified: Themis is a gas giant of hydrogen and helium, 3.5 AU from Arcturus, its day 14.1 hours; the station is at its L5 point, and 45,000 people died with it.',
  ],
  invented: [
    'Themis’s size and mass, Jupiter’s; its orbit’s plane, seeded; its colours, this app’s. Arcturus Station is not drawn: no picture of it, nor any size or shape, was found in the games’ pages or the art books’ previews, and one made up here would be nobody’s.',
  ],
  reality: [
    'Arcturus is real, the brightest star of the northern sky: a red giant 37 light years away, 25 times the Sun’s width and some 170 times its light, older than the Sun and passing through our neighbourhood fast. No planet is known about it. At 3.5 AU a planet would get 14 times the sunlight Earth does.',
  ],
};

const SUNRISE = '© Sotsu · Sunrise';
const ORIGIN_SITE = 'gundam-the-origin.net, Mobile Suit Gundam THE ORIGIN';
const GUNDAM_OFFICIAL = 'gundam-official.com, Mobile Suit Gundam';
const BANDAI_CHANNEL = 'Bandai Channel, Sunrise’s streaming site';
const NGR = (id: string): string =>
  `https://gundam-official.com/news/i/special-series/native-gundam-remastered/special-series_native-gundam-remastered_${id}`;

const GUNDAM_SIDES: FictionAbout = {
  kind: 'Space colonies',
  photos: [
    officialStill(
      'gundam-earth-sphere-map',
      { studio: SUNRISE, name: ORIGIN_SITE, width: 640, height: 364 },
      'The Earth Sphere, as THE ORIGIN maps it',
      'Earth, the Moon and their five Lagrange points, the seven Sides in their orbits about them — Solomon by Sides 1 and 4, Luna II by Side 7.',
      'https://www.gundam-the-origin.net/en/world/orientation02.html',
    ),
    officialStill(
      'gundam-colony-interior',
      { studio: SUNRISE, name: ORIGIN_SITE, width: 640, height: 360 },
      'Inside a colony, as THE ORIGIN shows it',
      'A city of towers and domes on a colony’s land strip, under its cloudy sky, the far side of the cylinder overhead.',
      'https://www.gundam-the-origin.net/en/world/orientation01.html',
    ),
    officialStill(
      'gundam-colony-drop',
      { studio: SUNRISE, name: GUNDAM_OFFICIAL, width: 200, height: 153 },
      'A colony falling on Earth, as Mobile Suit Gundam opens',
      'A colony torn open, dropped on a city by Zeon at the start of the war — a frame from the first episode.',
      NGR('20070717_10p'),
    ),
  ],
  story: [
    'Mobile Suit Gundam (Sunrise, 1979) is set in the Universal Century, the calendar humanity starts when it begins moving its people off Earth into colonies in space. By U.C. 0079 half of it lives in them, in seven clusters, the Sides, at the Earth–Moon Lagrange points; Side 3, the farthest, declares itself the Principality of Zeon and goes to war with the Earth Federation — the One Year War.',
  ],
  canon: [
    'From THE ORIGIN’s official site, read: Side 1, Zahn, and Side 4, Moore, in a stable orbit about L5; Side 2, Hatte, and Side 6, Riah, about L4; Side 3, Munzo, in a halo orbit about L2; Side 5, Loum, about L1; Side 7, Noa, the last built, at L3. Its colonies are of O’Neill’s Island Three type, 6.4 km across and 36.0 km long, three land strips and three windows, each with a mirror to light it; Side 3’s are closed, without windows, lit by solar plants floating about them. The 1979 setting notes, as Japanese Wikipedia cites them, give 36 to 40 colonies a Side and 1.3 billion people.',
  ],
  invented: [
    'Each Side is drawn as one of its colonies, alone: the thirty-odd of a Side would spread over thousands of kilometres. Where two share a point, each is drawn 15,000 km from it along the Moon’s motion; which way a colony points is not given, and here its axis is toward the Moon. Its model is Hagia’s “Space Colony - O’Neill Cylinder” (Sketchfab, CC BY 4.0), a fan’s build after Gundam’s colonies: slimmer than THE ORIGIN’s, so at 36 km long it is 5.2 km across, and inside it a map of Earth stands for the land; Side 3’s are drawn as it without its mirrors, keeping its windows. THE ORIGIN’s site once puts Side 1 at L4, in a passage read in order; its own table and map put it at L5, as drawn.',
  ],
  reality: [
    'The colonies are Gerard O’Neill’s: in 1974–76 he and NASA’s summer studies drew up cylinders like these, Island Three, 8 km across and 32 km long, spun to Earth’s gravity, lit by hinged mirrors, and proposed L4 and L5 for them, where a thing stays without firing its engines. None has been built.',
  ],
};

const SOLOMON_PAGE: FictionAbout = {
  kind: 'Fortress',
  photos: [
    officialStill(
      'solomon-assault',
      { studio: SUNRISE, name: GUNDAM_OFFICIAL, width: 400, height: 300 },
      'Solomon under attack, as Mobile Suit Gundam shows it',
      'The fortress’s great star-shaped rock lit by gunfire and explosions as the Federation fleet attacks — a frame from episode 35.',
      NGR('20080318_168p'),
    ),
    officialStill(
      'solomon-solar-system',
      { studio: SUNRISE, name: GUNDAM_OFFICIAL, width: 180, height: 135 },
      'The Solar System over Solomon, as Mobile Suit Gundam shows it',
      'The Federation’s grid of mirrors, the Solar System, focusing a blinding spot of sunlight on Solomon’s rock — a frame from episode 35.',
      NGR('20080318_168p'),
    ),
    officialStill(
      'solomon-map-l5',
      { studio: SUNRISE, name: ORIGIN_SITE, width: 300, height: 180 },
      'Solomon at L5, as THE ORIGIN maps it',
      'Solomon marked beside Sides 1 and 4 at L5 on the Earth Sphere map — a detail of it.',
      'https://www.gundam-the-origin.net/en/world/orientation02.html',
    ),
  ],
  story: [
    'In Mobile Suit Gundam, Solomon is Zeon’s fortress at L5, an asteroid hollowed and armed to shield Side 3. The Federation takes it in December 0079, burning its defences with a field of mirrors, the Solar System; renamed Konpei Island, it is the Federation’s base after the war.',
  ],
  canon: [
    'THE ORIGIN’s official map puts it at L5, beside Sides 1 and 4; Tomino’s novels, as Gundam Unofficial translates them, in the space Side 1 had been. Gundam Officials (2001), as Japanese Wikipedia cites it, has it an asteroid brought from the belt to be mined. No official page gives its size: some 20 km across is a fan site’s, MechaBay’s, and shown unverified. The day it falls is given as the 24th, 25th or 27th of December.',
  ],
  invented: [
    'Drawn at the L5 point itself, Sides 1 and 4 drawn 15,000 km either side; its shape this app’s, a flat rock with four points as episode 35 shows it, olive-grey, its ports lit — not the studio’s model.',
  ],
  reality: [
    'Asteroids that size are real — Eros is 34 km long — and bringing one to the Moon’s orbit has been studied: NASA’s Asteroid Redirect Mission meant to bring a boulder of a few metres, and was cancelled in 2017.',
  ],
};

const MOBILE_SUITS_PAGE: FictionAbout = {
  kind: 'Mobile suits',
  photos: [
    officialStill(
      'mobile-suits-ep04',
      { studio: SUNRISE, name: BANDAI_CHANNEL, width: 640, height: 480 },
      'The Gundam and Char’s Zaku, as Mobile Suit Gundam shows them',
      'Char’s red Zaku swinging its heat hawk at the Gundam, its shield up, among the stars — a frame from episode 4.',
      'https://www.b-ch.com/titles/929/004',
    ),
    officialStill(
      'mobile-suits-ep18',
      { studio: SUNRISE, name: BANDAI_CHANNEL, width: 640, height: 480 },
      'The Gundam, as Mobile Suit Gundam shows it',
      'The Gundam swinging its beam javelin, a burst of light at its tip — a frame from episode 18.',
      'https://www.b-ch.com/titles/929/018',
    ),
    officialStill(
      'mobile-suits-ep21',
      { studio: SUNRISE, name: BANDAI_CHANNEL, width: 640, height: 480 },
      'A Zaku beside its soldiers, as Mobile Suit Gundam shows it',
      'A green Zaku standing behind a line of Zeon soldiers in the desert — a frame from episode 21.',
      'https://www.b-ch.com/titles/929/021',
    ),
    officialStill(
      'mobile-suits-ep15',
      { studio: SUNRISE, name: BANDAI_CHANNEL, width: 640, height: 480 },
      'A Zaku, as Mobile Suit Gundam shows it',
      'A green Zaku with its machine gun, its single eye lit, over a jungle — a frame from episode 15.',
      'https://www.b-ch.com/titles/929/015',
    ),
  ],
  story: [
    'Mobile Suit Gundam’s war is fought in mobile suits, humanoid machines some eighteen metres tall, piloted from a cockpit in the chest. Zeon’s Zaku II is the one most of its army flies; the Federation answers with Operation V, whose prototype, the RX-78-2 Gundam, is being tested at Side 7 when Zeon’s Zakus get in. Amuro Ray, a boy who lives there, climbs into it and fights them off — the series’ first episode.',
  ],
  canon: [
    'The first episode, and gundam-official.com’s commentary on it: the Gundam at Side 7, three Zakus getting in, Amuro taking the Gundam. Their heights — 18.0 m for the Gundam to the top of its head, 17.5 m for the Zaku — are the 1979 setting’s as Gundam Unofficial, a fan site, gives them, shown unverified.',
  ],
  invented: [
    'Where they are: outside Side 7, 30 km from its colony along the Moon’s motion, the Zaku 300 m beyond the Gundam — the episode has them inside it. Both turned to face the Sun, so they are seen lit. Their shapes: Davix’s “Gundam RX-78”, his own take after many references, and Kanin Pungeen’s “MS-06F Zaku II”, its rig set in the pose it stands in (both Sketchfab, CC BY 4.0) — fans’ models, not the studio’s.',
  ],
  reality: [
    'An 18 m RX-78-2 was built life-size by Bandai: one stood in Odaiba, Tokyo, from 2009, and one that could move its arms, legs and head stood at Yamashita Pier in Yokohama from 2020 to 2024, 25 tonnes on a frame it could not walk off.',
  ],
};

const A_BAOA_QU_PAGE: FictionAbout = {
  kind: 'Fortress',
  photos: [
    officialStill(
      'a-baoa-qu-igloo',
      { studio: SUNRISE, name: BANDAI_CHANNEL, width: 640, height: 360 },
      'A Baoa Qu, as MS IGLOO draws it',
      'The fortress, a broad disc over a cone dotted with lights, the Moon beside it and swarms of craft about — from Mobile Suit Gundam MS IGLOO: Apocalypse 0079, episode 2.',
      'https://www.b-ch.com/titles/924/002',
    ),
    officialStill(
      'a-baoa-qu-fleet',
      { studio: SUNRISE, name: GUNDAM_OFFICIAL, width: 180, height: 135 },
      'A Baoa Qu and the fleets, as Mobile Suit Gundam shows it',
      'The fortress with warships about it before the last battle — a frame from episode 42.',
      NGR('20080506_197p'),
    ),
    officialStill(
      'a-baoa-qu-interior',
      { studio: SUNRISE, name: BANDAI_CHANNEL, width: 640, height: 480 },
      'Inside A Baoa Qu, as Mobile Suit Gundam shows it',
      'The Gundam firing its beam rifle upward in a rock-walled passage of the fortress — a frame from episode 43, the series’ last.',
      'https://www.b-ch.com/titles/929/043',
    ),
  ],
  story: [
    'A Baoa Qu is Zeon’s last fortress in Mobile Suit Gundam, guarding Side 3 at L2. The war’s last battle is fought there, from 31 December 0079 to the ceasefire on 1 January 0080; the series ends inside it.',
  ],
  canon: [
    'Gundam Officials (2001), as Japanese Wikipedia cites it: settled in L2’s orbit, two asteroids brought as colony material. The novel Gundam II (1987, p. 53): a disc-shaped “umbrella” over a cone; the Gundam Archive (1999) adds a tower. gundam-official.com’s commentary on episode 42, read: a cross seen face on, its N and S fields. No official page gives its size: some 13.5 km by 9 km is a fan site’s, MechaBay’s, shown unverified.',
  ],
  invented: [
    'Drawn 15,000 km behind the L2 point along the Moon’s motion, Side 3 at the point: the books put it on Earth’s side of Side 3, which is not drawn. Its axis toward the Moon, the disc that way; its shape this app’s, after MS IGLOO’s, not the studio’s model.',
  ],
  reality: [
    'L2 is real, some 64,000 km beyond the Moon; China’s Queqiao relay went there in 2018 to pass signals from the Moon’s far side. It is not stable: anything there must fire its engines to stay.',
  ],
};

/** Doom Eternal's own copyright line: id Software's game, Bethesda's to publish. */
const DOOM_STUDIO = '© 2020 Bethesda Softworks LLC, a ZeniMax Media company';

const BFG_10000_PAGE: FictionAbout = {
  kind: 'Cannon',
  photos: [
    publishedStill(
      'bfg-10000-mars',
      { studio: DOOM_STUDIO, site: 'DoomWiki', width: 640, height: 360, note: 'Image from the franchise' },
      'The BFG-10000 on Phobos, Mars beyond, as Doom Eternal shows it',
      'The great green-lit gun on its turret in Stickney, raised toward Mars, which fills half the sky.',
      'https://doomwiki.org/wiki/File:BFG10000.jpg',
    ),
    publishedStill(
      'bfg-10000-stickney',
      { studio: DOOM_STUDIO, site: 'DoomWiki', width: 640, height: 268, note: 'Image from the franchise' },
      'The BFG-10000 and its outpost, as Doom Eternal shows them',
      'The cannon on its ringed base among the UAC outpost’s walkways and domes on the grey ground of Phobos, Mars huge behind.',
      'https://doomwiki.org/wiki/File:Mars_core.jpg',
    ),
    publishedStill(
      'bfg-10000-mars-core',
      { studio: DOOM_STUDIO, site: 'DoomWiki', width: 640, height: 360, note: 'Image from the franchise' },
      'Inside the hole the BFG-10000 blasts into Mars, as Doom Eternal shows it',
      'At the end of the shaft the cannon opened, the glowing green and orange way down toward the core of Mars, the Slayer’s gun in view.',
      'https://doomwiki.org/wiki/File:Mars_Core_aftermath.jpg',
    ),
  ],
  story: [
    'The BFG-10000 is the great gun on Phobos in Doom Eternal (id Software, 2020). With Mars overrun by Hell and no way down to the Argent energy at its core, the Slayer goes to Phobos, fights his way through the cannon’s outpost and fires it into Mars, blasting a hole to the core — then takes the BFG-9000 that powered it.',
  ],
  canon: [
    'From the game itself, its seventh mission, “Mars Core”: the cannon stands on Phobos, an orbital defence gun, and is fired at Mars to open the way to its core; at its heart is a BFG-9000. That it stands in Stickney, Phobos’s great crater, on an old UAC mining and relay outpost, is known here only as DoomWiki gives it from the game, and shown unverified.',
  ],
  invented: [
    'Its size: the game gives none, so it is drawn 1.5 km from breech to muzzle, a sixth of Stickney’s width. It stands at the crater’s centre, 1° N, 49° W, its barrel turned east toward the face of Phobos that always looks at Mars. Its shape is GameHorizons’ model, made for a Space Engineers mod after the game’s and not the game’s own.',
  ],
  reality: [
    'Stickney is real, 9 km across on a moon only 27 km long; the blow that made it nearly broke Phobos apart. Phobos goes round Mars every 7 h 39 min, 6,000 km above it, closer than any other moon to its planet, and is slowly spiralling in: in some 50 million years it will break up or strike Mars.',
  ],
};

/** Dead Space 3's publisher, as its pages credit the game. */
const DEAD_SPACE_STUDIO = '© 2013 Electronic Arts Inc.';

const TAU_VOLANTIS_PAGE: FictionAbout = {
  kind: 'Ice world',
  photos: [
    publishedStill(
      'tau-volantis-planet',
      { studio: DEAD_SPACE_STUDIO, site: 'the Dead Space Wiki', width: 640, height: 301, note: 'Image from the franchise' },
      'Tau Volantis from space, in Dead Space 3’s art',
      'The planet whole, white under its storms, a cyclone turning on its face.',
      'https://deadspace.fandom.com/wiki/File:Tauvolantis_001.jpg',
    ),
    publishedStill(
      'brethren-moon-overview',
      { studio: DEAD_SPACE_STUDIO, site: 'the Dead Space Wiki', width: 640, height: 555, note: 'Image from the franchise' },
      'A Brethren Moon, as Dead Space 3’s art shows it',
      'The moon whole: a shell of rock, and out of it its head and its tentacles.',
      'https://deadspace.fandom.com/wiki/File:Brethren_moon_overview.png',
    ),
    publishedStill(
      'brethren-moon-free',
      { studio: DEAD_SPACE_STUDIO, site: 'the Dead Space Wiki', width: 640, height: 360, note: 'Image from the franchise' },
      'Tau Volantis’s moon set free, in Dead Space 3',
      'The moon wakes at the game’s end, its tentacles uncoiling in a red haze.',
      'https://deadspace.fandom.com/wiki/File:DS3_Moon_Free.jpg',
    ),
    publishedStill(
      'brethren-moon-art',
      { studio: DEAD_SPACE_STUDIO, site: 'the Dead Space Wiki', width: 640, height: 495, note: 'Image from the franchise' },
      'A Brethren Moon, in Dead Space 3’s art',
      'Its head out of the shell, its mouth open and its eyes lit.',
      'https://deadspace.fandom.com/wiki/File:Bloodymoon_art.png',
    ),
    publishedStill(
      'tau-volantis-surface',
      { studio: DEAD_SPACE_STUDIO, site: 'the Dead Space Wiki', width: 640, height: 284, note: 'Image from the franchise' },
      'On Tau Volantis, in Dead Space 3’s art',
      'Its frozen ground, spires of rock standing out of the ice.',
      'https://deadspace.fandom.com/wiki/File:Tauvolantis_002.jpg',
    ),
    publishedStill(
      'tau-volantis-orbit',
      { studio: DEAD_SPACE_STUDIO, site: 'the game’s Steam page', width: 640, height: 360, note: 'Image from the franchise' },
      'Over Tau Volantis, as Dead Space 3 shows it',
      'Wrecks of the old fleet in orbit, the white, cloud-wrapped planet below.',
      'https://store.steampowered.com/app/1238060/Dead_Space_3/',
    ),
  ],
  story: [
    'Tau Volantis is the frozen world of Dead Space 3 (Visceral Games, 2013). Isaac Clarke follows a trail of old signals there, to where an expedition two centuries before found the source of the Markers and was lost. Under its ice is the machine that holds the planet’s moon still: the moon is a Brethren Moon, a Necromorph the size of a world, and at the game’s end it wakes.',
  ],
  canon: [
    'EA’s own page for the game calls it an icy planet. The game shows the moon above it, a Brethren Moon held still by the alien machine until Isaac shuts it down. Prima’s official guide to the game puts it about the real star HR 8799 and makes it three-quarters of Earth across — known here only as search results quote the guide, and shown unverified.',
  ],
  invented: [
    'Its orbit: 4.5 AU from HR 8799, where the star’s five suns of light give it a quarter of Earth’s sunlight, cold enough for its ice; in about the plane of the star’s real planets. Its mass is Earth’s density at its size. The Brethren Moon goes round it 60,000 km out, drawn 5,000 km from head to tentacles, awake as at the game’s end — its size and its orbit are not the game’s. Its shape is Christian Day’s sculpture of it, not the game’s model.',
  ],
  reality: [
    'HR 8799 is real, a young white star about 130 light years away in Pegasus, and one of the first whose planets were photographed, in 2008: four giants, five to ten times Jupiter’s mass, 15 to 70 AU out, still warm from forming. Between them and the star lies a belt of dust, and another beyond them. No rocky planet is known there, frozen or otherwise.',
  ],
};

/** Warhammer 40,000's ships, as Games Workshop's licensed game Battlefleet Gothic: Armada shows them. */
const FISTS_FLEET_PAGE: FictionAbout = {
  kind: 'Fleet',
  photos: [
    publishedStill(
      'battle-barge-fists',
      { studio: '© 2016 Games Workshop Limited', site: 'the Space Marines expansion’s Steam page', width: 640, height: 360, note: 'Image from the franchise' },
      'An Imperial Fists battle barge, in Battlefleet Gothic: Armada',
      'Broadside on, gold, the chapter’s fist on its prow, firing its lance.',
      'https://store.steampowered.com/app/462260/',
    ),
    publishedStill(
      'battle-barge-planet',
      { studio: '© 2016 Games Workshop Limited', site: 'the Space Marines expansion’s Steam page', width: 640, height: 360, note: 'Image from the franchise' },
      'Battle barges over a world, in Battlefleet Gothic: Armada',
      'Space Marine battle barges and a strike cruiser in orbit, a blue world below.',
      'https://store.steampowered.com/app/462260/',
    ),
    publishedStill(
      'battle-barge-fleet',
      { studio: '© 2016 Games Workshop Limited', site: 'the Space Marines expansion’s Steam page', width: 640, height: 360, note: 'Image from the franchise' },
      'A Space Marine fleet, in Battlefleet Gothic: Armada',
      'A battle barge and its strike cruisers among a station’s towers.',
      'https://store.steampowered.com/app/462260/',
    ),
    publishedStill(
      'battle-barge-ultramarines',
      { studio: '© 2016 Games Workshop Limited', site: 'the Space Marines expansion’s Steam page', width: 640, height: 360, note: 'Image from the franchise' },
      'An Ultramarines battle barge, in Battlefleet Gothic: Armada',
      'Blue and gold, its engines lit, in a field of rock.',
      'https://store.steampowered.com/app/462260/',
    ),
  ],
  story: [
    'In the forty-first millennium of Warhammer 40,000 (Games Workshop, 1987), the Imperium of Man holds a million worlds from Terra, and its Space Marines — superhuman soldiers in chapters of a thousand — go to war in their own fleets. The battle barge is their largest warship, carrying up to three companies to a world and bombarding it from orbit; the strike cruiser is their fast one, for raids and boarding. The Imperial Fists, whose chapter built Terra’s defences, keep watch over the throneworld.',
  ],
  canon: [
    'The Lexicanum, the setting’s fan encyclopedia, gives a battle barge as five to seven and a half miles long and carrying three companies, the Imperial Fists as Terra’s defenders, their fortress the Phalanx in the Solar System — all known here only as search results quote it, shown unverified. Battlefleet Gothic, the tabletop game of the setting’s fleets, classes the battle barge a battleship and the strike cruiser a cruiser.',
  ],
  invented: [
    'Where they are: on a circle about Earth 100,000 km from its centre — no book puts a ship anywhere so exact. The Imperial Fists’ strike cruiser is 30 km ahead of their barge. The barge 10 km long, the middle of their range; the strike cruiser 4 km. Their shapes are jimjimjimmyjim’s, shared on Thingiverse — a battle barge, the Baleful Edict by its file’s name, and a strike cruiser — which by their files’ names look taken from Battlefleet Gothic: Armada’s own models rather than made anew. They come without colours: they are painted here as Armada paints the Imperial Fists’ ships — a pale sand gold, bronze towers, gun decks near black.',
  ],
  reality: [
    'Nothing of the kind exists. The largest thing in orbit, the ISS, is 109 m across; a ship ten kilometres long, built as warships are, would weigh some billions of tonnes — more than everything ever launched, many million times over.',
  ],
};

const NAVY_AT_MARS_PAGE: FictionAbout = {
  kind: 'Fleet',
  photos: [
    publishedStill(
      'imperial-cruiser-orks',
      { studio: '© 2016 Games Workshop Limited', site: 'the game’s Steam page', width: 640, height: 360, note: 'Image from the franchise' },
      'An Imperial cruiser, in Battlefleet Gothic: Armada',
      'An Imperial Navy cruiser, its prow a gilded eagle, closing with Ork ships above a blue world.',
      'https://store.steampowered.com/app/363680/',
    ),
    publishedStill(
      'imperial-cruiser-battle',
      { studio: '© 2016 Games Workshop Limited', site: 'the game’s Steam page', width: 640, height: 360, note: 'Image from the franchise' },
      'Imperial cruisers in battle, in Battlefleet Gothic: Armada',
      'Cruisers trading fire among asteroids, a cathedral-spired hull in the foreground.',
      'https://store.steampowered.com/app/363680/',
    ),
    publishedStill(
      'imperial-cruiser-line',
      { studio: '© 2019 Games Workshop Limited', site: 'Battlefleet Gothic: Armada 2’s Steam page', width: 640, height: 360, note: 'Image from the franchise' },
      'Imperial capital ships, in Battlefleet Gothic: Armada 2',
      'A line of gothic hulls, gun decks along their flanks, under fire.',
      'https://store.steampowered.com/app/573100/',
    ),
  ],
  story: [
    'Mars is the first forge world of the Adeptus Mechanicus, the tech-priests who worship the Machine God, the Omnissiah, and build the Imperium’s ships. The Imperial Navy’s cruisers, kilometres long and built like cathedrals, come from the Ring of Iron, the yards that go round the planet; the Mechanicus keeps its own warships too.',
  ],
  canon: [
    'The Lexicanum gives the Ring of Iron as Mars’s orbital shipyards about its equator and the largest man-made structure in the galaxy — known here only as search results quote it, shown unverified. Battlefleet Gothic gives the Firestorm as an escort frigate.',
  ],
  invented: [
    'The Mechanicus’s ship and its name: MrMetalhorrore’s own design, a year’s work shared on Sketchfab — not a ship from the books. Where they are: on Mars’s areostationary circle, 20,428 km from its centre, where the Ring of Iron would keep over its equator, the Firestorm 15 km behind the Mechanicus’s ship. Their lengths: 6 km, about a battleship’s, and 1.5 km, about what fan sources give an escort. The Ring itself is not drawn. The Firestorm’s shape is jimjimjimmyjim’s, by its detail and his other files likely taken from Battlefleet Gothic: Armada’s own models. Neither comes with colours: the Mechanicus’s ship is painted in its red, black and bronze; the Firestorm as Armada 2 paints the Navy’s line — a near-black hull, crimson walls, gilt towers and prow.',
  ],
  reality: [
    'Mars has two small moons and a few orbiters a few metres across; nothing is built there. Phobos, the larger moon, is 27 km long — the Ring of Iron, if it went round Mars at this height, would be 128,000 km around.',
  ],
};

export const FICTION_ABOUTS: Readonly<Record<FictionAboutKey, FictionAbout>> = {
  pandora: PANDORA,
  polyphemus: POLYPHEMUS,
  'polyphemus-family': POLYPHEMUS_FAMILY,
  adrian: ADRIAN,
  'hail-mary': HAIL_MARY,
  petrova: PETROVA,
  erid: ERID,
  'blip-a': BLIP_A,
  vulcan: VULCAN,
  'death-star': DEATH_STAR,
  'death-star-ii': DEATH_STAR_II,
  yavin: YAVIN,
  tatooine: TATOOINE_PAGE,
  alderaan: ALDERAAN_PAGE,
  hoth: HOTH_PAGE,
  dagobah: DAGOBAH_PAGE,
  bespin: BESPIN_PAGE,
  coruscant: CORUSCANT_PAGE,
  naboo: NABOO_PAGE,
  mustafar: MUSTAFAR_PAGE,
  kashyyyk: KASHYYYK_PAGE,
  'millennium-falcon': MILLENNIUM_FALCON_PAGE,
  endor: ENDOR,
  'lv-426': LV_426,
  'lv-223': LV_223,
  nostromo: NOSTROMO,
  'enterprise-kelvin': ENTERPRISE_KELVIN,
  'tma-1': TMA_1,
  'big-brother': BIG_BROTHER,
  rama: RAMA,
  'interstellar-wormhole': INTERSTELLAR_WORMHOLE,
  endurance: ENDURANCE,
  discovery: DISCOVERY,
  trisolaris: TRISOLARIS,
  arrakis: ARRAKIS,
  caladan: CALADAN,
  'giedi-prime': GIEDI_PRIME,
  'installation-04': INSTALLATION_04,
  reach: REACH,
  gargantua: GARGANTUA,
  // The Expanse, left out for now (core/fiction.ts): 'ceres-station': CERES_STATION, 'the-ring': THE_RING,
  'talos-i': TALOS_I_PAGE,
  pytheas: PYTHEAS_PAGE,
  'charon-relay': CHARON_RELAY,
  themis: THEMIS,
  'gundam-sides': GUNDAM_SIDES,
  solomon: SOLOMON_PAGE,
  'a-baoa-qu': A_BAOA_QU_PAGE,
  'gundam-mobile-suits': MOBILE_SUITS_PAGE,
  'bfg-10000': BFG_10000_PAGE,
  'tau-volantis': TAU_VOLANTIS_PAGE,
  'imperial-fists-battle-barge': FISTS_FLEET_PAGE,
  'pride-of-the-omnissiah': NAVY_AT_MARS_PAGE,
};
