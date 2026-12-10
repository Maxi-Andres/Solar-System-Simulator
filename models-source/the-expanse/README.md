# The Expanse: set aside (Maxi, 2026-12-07)

The Expanse was taken out of the Fiction layer before its first batch was committed: "dejalo
comentado". This folder keeps everything needed to put it back.

## Already written, unregistered

- **Records:** `web/src/core/expanse.ts` holds Ceres Station (an overlay on the real Ceres) and the
  Ring (a gate held still 21.19 AU from the Sun). They are registered from `web/src/core/fiction.ts`,
  where the import and the two spreads are commented out.
- **Pages:** Ceres Station's and the Ring's are in `web/src/descriptions/fiction/abouts.ts`, inside a
  block comment. Their ids are commented out in `web/src/descriptions/fiction/ids.ts`.
- **About text:** the lines in `web/src/ui/about/FictionSection.tsx` are kept as JSX comments.
- **Tests:** `web/src/core/expanse.test.ts` still checks the records. Search is skipped until the
  records are registered again.
- **Kept on purpose:** the code these records brought — the `gate` and `real` looks, the `fixed`
  placement and `FictionWork.series` — stays in use-ready form.

## Photos

`photos/` holds the 26 stills, each checked by eye. Each comes as a ≤ 640 px copy and an
`-large` copy (≤ 800 px).

- **Wired before the set-aside:** Ceres (4) and the Ring (4).
- **Waiting on their records:** Eros (5), Tycho Station (4), the Rocinante (5) and the Canterbury (4).
  Their page entries are in `photos/pages-snippet.ts.txt`.

To put any of them back, move the files to `web/public/photos/fiction/film/`.

## Models

`models-research.md` ranks every candidate that was found.

| What | File | Licence | Note |
| --- | --- | --- | --- |
| Rocinante | `rocinante/mcrn_tachi_expanse_tv_show.glb` (76 MB) | CC BY 4.0, Jakub.Vildomec, Sketchfab | 140,863 triangles, four materials, ten 4K maps |
| Eros | `sources/near-a-msi-5-erosshape-v1_0_64q.bds` | NASA, public domain | See below |
| Tycho Station | `sources/tycho-station_branch-3-v12.stl` | CC BY-NC 4.0, ewr2san, Printables 5439 | 381,346 triangles, untextured |
| Canterbury | `sources/canterbury-syfy-thing-1235667.zip` | CC BY on Thingiverse; the description says "©2017 All Rights Reserved" | See below |

**Eros:** Gaskell's shape model from NEAR's images, Q = 64, as NAIF's DSK file. It has 25,350
vertices and 49,152 plates. `tools/dsk2obj.py` turns it into an OBJ in km, in the EROS_FIXED frame.

**Canterbury:** SYFY's official print kit, version 1. The parts lie on the print bed and do not come
assembled. `tools/assemble_canterbury.py` puts the six OBJ parts together as the kit's own photos
show the ship, giving 1,435,590 triangles. Maxi looked at the result: "igual está bien". Where the
Top part goes is the least sure.

The large files are kept locally only (see `.gitignore`). `tools/preview.py` renders a contact sheet
of any STL or OBJ.
