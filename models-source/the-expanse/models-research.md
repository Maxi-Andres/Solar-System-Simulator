# The Expanse: candidate 3D models for the Fiction layer

Researched 2026-12-07. Nothing was downloaded. Sketchfab facts come from its public API
(`/v3/search`, `/i/models/{uid}`, `/i/models/{uid}/textures`). Printables facts come from its
GraphQL API (`print { license stls { name fileSize } }`). Thingiverse facts were read from the
thing pages in a browser.

How the numbers were worked out:
- Triangle and vertex counts for Sketchfab are the API's `faceCount`/`vertexCount`, which match
  `metadata.totalTriangle`.
- For STL-only sources (Printables, Thingiverse), triangles are **estimated** from binary STL
  size: (bytes − 84) / 50. Every Printables file size checked divides exactly, so those STLs are
  binary. For the Syfy files, the matching OBJ sizes back up the estimate.
- Texture lists come from `/i/models/{uid}/textures` (name and largest size).
- Sketchfab's download archives can't be seen without a login. A downloadable Sketchfab model
  always offers glTF, GLB and USDZ, which Sketchfab converts itself. The "source" column is
  the author's original upload (`originalFileName`.`ext`), which comes as the "original format"
  download.
- STL has no materials or UVs. An STL-only model would come in as flat grey geometry, which the
  app would have to shade with a material of its own.
- Game rips: none of the candidates' descriptions mention ripped, extracted or game-asset
  content, or the Telltale game. One spam upload, "The Expanse A Telltale Series Deluxe Edition
  ROM" (64 triangles), is excluded.

Licence key: **BY** = CC BY 4.0, **BY-NC**, **BY-NC-SA**, **BY-SA** (ShareAlike: your adaptation
must carry the same licence), **ND** (no derivatives; compression may count as a change),
**CC0** (public domain).

---

## 1. Rocinante (must-have)

| # | Title | Author | URL | Licence | DL | Tris / verts | Textures | Source | Read |
|---|---|---|---|---|---|---|---|---|---|
| **1** | MCRN Tachi [Expanse TV Show] | Jakub.Vildomec | https://sketchfab.com/3d-models/mcrn-tachi-expanse-tv-show-76fc983ab08c449b9042491a00e621cf | **CC Attribution (BY 4.0)** | yes | 140,899 / 82,882 (65k quads) | PBR metal/rough, **17 maps, all 4096²**: 4 materials (Primary, Secondary, PDC, Texts), each with BaseColor/Metallic/Roughness/Normal/AO; Texts has BaseColor+Opacity | RocinanteFinal.fbx, 3.6 MB archive | **Best BY option.** Clean show livery (charcoal and orange, hull number 158, "TACHI" lettering), from Ryan Dening's concept art for the show. The author says "few minor things" are his own. 209 likes, 2.2k downloads. The lettering is a separate decal material with opacity, so it can be hidden or swapped to show it as the Rocinante. |
| 2 | The Corvette Class Light Frigate [The Expanse] | wintermute666 (Anton Perfilev) | https://sketchfab.com/3d-models/the-corvette-class-light-frigate-the-expanse-5cc7b9ac82db44a18aa9d37afe1498d2 | **CC Attribution-NonCommercial-ShareAlike (BY-NC-SA)** | yes | 208,133 / 117,114 | PBR metalness, **16 maps**: Fore and Aft sections at 4096² (BaseColor/Metal/Rough/Normal/AO), Nozzle-and-PDCs at 2048² **with emissive** | Tachi_LP.fbx, 4.9 MB | The highest-quality Roci on Sketchfab: 602 likes, 7.8k downloads, Substance texturing and an emissive drive. Also from Ryan Dening's concept art. **Licence:** NC is fine for this project, but SA means the compressed GLB must also be released as BY-NC-SA, and must say so. |
| 3 | Rocinante from the Expanse | Martin (taichl) | https://www.printables.com/model/136343-rocinante-from-the-expanse | **CC BY** on Printables (the same model is CC BY-SA on Thingiverse, thing:5517037; use the Printables copy) | yes | `roci_whole.stl` 26.9 MB → **≈537k tris** (the whole kit is 51 STLs, 43 MB) | **none** (STL) | STL | The most faithful *shape*: the late season 6 Roci with CSL plating, railgun, PDCs, torpedo tubes, landing legs and air-bridge. The best-known Expanse print (3.7k likes). Geometry only, so the app would have to supply the paint. |
| 4 | Rosinante | mohamedhussien | https://sketchfab.com/3d-models/rosinante-9fb2988e9ede4721bff2145a3d07b7fd | **CC Attribution (BY)** | yes | 194,182 / 113,977 | PBR, 1 material, **5 maps at 8192²** (BaseColor/AO/Metal/Rough/Normal) | sketchfab.fbx, **91 MB** archive, 3ds Max 2017 | Right silhouette, but painted a heavily weathered gold and rust, not the show's charcoal and red. Odd tags (marvel, milano_gotg, truman). 34 likes. The 8K maps would have to come down to 2K. |
| 5 | The Expanse – The Rocinante (v1) / v2.0 | SYFY (official, Syfy Labs with Voodoo Manufacturing) | https://www.thingiverse.com/thing:1235975 · https://www.thingiverse.com/thing:2060060 | Thingiverse field: **CC BY** (but see the Syfy licence note below) | yes | v1: about 1.5M tris (≈75 MB of part STLs), **OBJ also offered**; v2.0: ≈240k (11.8 MB STL) | none | STL + OBJ (v1) | Official, but a 2016 print kit split into parts, simplified, with pegs. The season 1 shape. |
| 6 | Rocinante | Rostenbach | https://sketchfab.com/3d-models/rocinante-886f84cae06645fbad80a12f48163bdd | CC Attribution (BY) | yes | 56,610 / 31,257 | none (13 flat materials) | rocinante.dae | Stylised and low detail, with flat colours. Only worth it as a fallback. |
| — | Rocinante | krichwow | https://sketchfab.com/3d-models/rocinante-1553cd046b21485e8a9c082030a0edd4 | none shown (not downloadable) | **no** | 92,790 | 1 atlas at 4K, PBR | — | Very nice (season 3-style Navy livery, 80 likes) but **not downloadable**. Ask the author? |
| — | Others not downloadable | Enzi1984 (432k, exploded view), TigerclawAUT (778k, untextured, free on Cults3D), awinkler "Roci" (877k), virgodmonkey "Gas Hauler Rocinante" (Editorial, paid $15), calicocody "Connaught and Rocinante" | — | — | no | — | — | — | Excluded. Not downloadable or not free. |
| — | Expanse: Tachi (Low Poly), MCM_Rocinante_Big_Back_Thruster_V2 | merlincodes / moderncolin | — | BY | yes | 5.5k / 135k (thruster only) | — | — | Too crude, or only a part of the ship. |

**Recommendation:** **Jakub.Vildomec's MCRN Tachi** (CC BY 4.0, 141k tris, 17 PBR maps at
4K). It is fully open (BY), textured to the show's livery, and its decal layer lets it pass as
the Rocinante. If the owner accepts BY-NC-SA, **wintermute666's** version is the finer model (208k,
emissive drive, the most popular), with the ShareAlike duty noted above. Martin's Printables
model is the most accurate and detailed *geometry* (≈537k, late-season Roci), but it is untextured.

## 2. Canterbury (ice hauler)

| # | Title | Author | URL | Licence | DL | Tris | Textures | Formats | Read |
|---|---|---|---|---|---|---|---|---|---|
| **1** | The Expanse – The Canterbury (v1) | SYFY (official) | https://www.thingiverse.com/thing:1235667 | Thingiverse field: **CC BY** (see the Syfy licence note) | yes | **≈1.4M** (6 parts ≈69 MB of binary STL, plus 5.9 MB of pegs) | none | **STL + OBJ** (7 OBJs, about 54 MB) and a .thing | Official: Syfy released it from the show. A recognisable boxy hauler, simplified for printing and split into parts with peg holes. The heaviest geometry of any candidate, so meshopt would have a lot to compress. |
| 1b | The Canterbury single print | ryanthecoder | https://www.thingiverse.com/thing:1247681 | CC BY (remix of Syfy's) | yes | ≈1.49M (one 74.4 MB STL) | none | STL | The same Syfy geometry joined into one piece. Easier to bring in than seven parts. Credit both ryanthecoder and SYFY. |
| 1c | The Expanse – The Canterbury v2.0 | SYFY | https://www.thingiverse.com/thing:2060037 | CC BY | yes | ≈1.5M (7 STLs, 75 MB) | none | STL only | The same model plus a stand. v1 is better because it has OBJs. |
| 2 | Canerbury [sic] | iedalton | https://sketchfab.com/3d-models/canerbury-b8848e069de24adeaad8490da275d189 | **CC Attribution (BY)** | yes | 26,156 / 14,018 | none (7 flat materials) | canerbury.fbx | "Based on the Canterbury from The Expanse TV show". A low-poly blocky hull with hexagonal tank ends. Crude, but it is a GLB with materials. |

There is no textured Canterbury on Sketchfab, and none on Printables.
**Recommendation:** Syfy's official geometry, as **ryanthecoder's single-piece CC BY remix** or
the v1 OBJ parts, with a material of the app's own. Iedalton's model is the only Sketchfab GLB,
but it is too crude for the owner's taste.
Bonus: Syfy's **The Knight** (the Canterbury's shuttle), CC BY, https://www.thingiverse.com/thing:1235700 (v1) and thing:2060044 (v2.0).

## 3. Tycho Station

| # | Title | Author | URL | Licence | DL | Tris | Textures | Formats | Read |
|---|---|---|---|---|---|---|---|---|---|
| **1** | Tycho Station from The Expanse | ewr2san | https://www.printables.com/model/5439-tycho-station-from-the-expanse | **CC BY-NC 4.0** | yes | whole-station file `tycho-station_branch-3-v12.stl` 19.1 MB → **≈381k**. The newer "B4" split files total ≈20.8 MB (≈415k) and add the side antennas and construction gantry. | none | STL | The only Tycho model found. The show's spinning ring and habitat disk with its long spire, plus a Behemoth dock part. Marked "work in progress" (last updated 2019), but "mostly complete". NC is acceptable here. |

No Tycho Station exists on Sketchfab: the search for "tycho" only turns up an artist account
called Tycho_Magnetic_Anomaly. Syfy's Thingiverse "Tycho Station" is only a logo.
**Recommendation:** ewr2san's model (BY-NC), with the app's own material. Otherwise a
shape of the app's own.

## 4. The Ring gate

Nothing usable exists. There is no Expanse ring on Sketchfab. On Printables, "Rocinante Ring Gate
Bookends" by malexmave (https://www.printables.com/model/1182960, BY-NC-SA) is a bookend
diorama, not a gate. **Recommendation:** draw it as a shape of the app's own: a torus about
1,000 km across with a faceted, organic surface. It is simple enough that a model adds nothing.

## 5. Nice-to-have

### Donnager
| # | Title | Author | URL | Licence | DL | Tris / verts | Textures | Source | Read |
|---|---|---|---|---|---|---|---|---|---|
| **1** | MCRN Donnager (The Expanse) | strawfinch (owlstraw) | https://sketchfab.com/3d-models/mcrn-donnager-the-expanse-05e9f9006d914fcd96e95fbd452aaa28 | **CC Attribution (BY)** | yes | **1,804,440** / 1,000,386 | 4 *tiling* maps (grey and orange colour 3000², spec 3000², tile normal 912²), 11 materials, not baked PBR | DonnyFBX.fbx, 47 MB | Very faithful (MCRN grey and orange, railguns, hangar), 432 likes, 4.5k downloads. Its description says **"CC0 License Original Author Chris Kuhn"**: this is a re-upload of a CC0 model, so credit Chris Kuhn and strawfinch. I could not find the CC0 original. |
| 2 | Donnager Class from the Expanse | Martin | https://www.printables.com/model/153580-donnager-class-from-the-expanse | CC BY | yes | `donny.stl` 45 MB → ≈903k (+ engines) | none | STL | Accurate kit, untextured. |
| 3 | The Expanse – The Donnager v2.0 | SYFY | https://www.thingiverse.com/thing:2060051 | CC BY (see note) | yes | ≈1.44M (9 STLs, 72 MB) | none | STL | Official print kit. |
| 4 | MCRN Donnager from The Expanse | RezorKenway | https://sketchfab.com/3d-models/mcrn-donnager-from-the-expanse-bbe40c8438614fcb80258c2e4ad7b8a4 | BY | yes | 350,183 | vertex colours only | .3ds | Weaker. Comes with an extra engine. |
| — | Donager | hirotom1122 | https://sketchfab.com/3d-models/donager-2f699b2eeadb46fe9703606cce7f1bde | BY-NC | yes | 53,914 | none | STL | Crude. |

**Recommendation:** strawfinch's model (BY, with CC0 upstream). 1.8M triangles is heavy but
compresses well.
Related, all BY on Sketchfab from the same author: MCRN Dropship (202k,
https://sketchfab.com/3d-models/mcrn-dropship-the-expanse-1f26e13076a740cd99ec3d0f556dc479)
and Epstein's Yacht (334k, https://sketchfab.com/3d-models/epsteins-yacht-the-expanse-137498e7aabb47dfaee3fe2652fadefa).

### Nauvoo / Behemoth / Medina
| # | Title | Author | URL | Licence | DL | Tris | Textures | Read |
|---|---|---|---|---|---|---|---|---|
| **1** | Nauvoo/Behemoth/Medina Station \| The Expanse | RingBuilder | https://www.printables.com/model/729020-nauvoobehemothmedina-station-the-expanse | **CC0** | yes | one STL of 1.2 MB → **≈24k** | none | A simple drum with a spoked front and a cluster of engines. Recognisable, but low detail. |

Nothing exists on Sketchfab. **Recommendation:** RingBuilder's model as a stopgap (CC0, no
duties), or a shape of the app's own. A detailed Nauvoo does not seem to exist under an open licence.

### Ceres Station
Nothing found: Sketchfab only has the real dwarf planet and unrelated "Ceres" models. Draw it as a
shape of the app's own, or use the real Ceres body with a docking structure.

---

## Syfy licence note
All Syfy Thingiverse things (Rocinante, Canterbury, Knight, Donnager, v1 and v2.0) show
**"Creative Commons – Attribution"** in their licence field. Their descriptions also say
*"Syfy is a division of NBCUniversal. ©2017 All Rights Reserved."* The licence field is the
grant Thingiverse records, but the two conflict. Credit "SYFY (Syfy Labs), via Thingiverse,
CC BY", and note the NBCUniversal copyright on the design, as is already done for the other
fiction ships.

## Top pick per item
| Item | Pick | Licence | Tris |
|---|---|---|---|
| Rocinante | Jakub.Vildomec, MCRN Tachi (Sketchfab) | CC BY 4.0 | 140,899 (17 maps at 4K, PBR) |
| Rocinante (alt) | wintermute666, Corvette Class Light Frigate (Sketchfab) | CC BY-NC-SA | 208,133 (16 maps, 4K/2K, emissive) |
| Canterbury | SYFY official (Thingiverse 1235667), single-piece remix 1247681 | CC BY (Syfy note) | ≈1.4–1.5M, untextured STL/OBJ |
| Tycho Station | ewr2san (Printables 5439) | CC BY-NC 4.0 | ≈381k, untextured STL |
| Ring gate | the app's own shape | — | — |
| Donnager | strawfinch (Sketchfab) | CC BY (CC0 upstream, Chris Kuhn) | 1,804,440 |
| Nauvoo/Behemoth | RingBuilder (Printables 729020) | CC0 | ≈24k, untextured STL |
| Ceres Station | nothing found | — | — |
