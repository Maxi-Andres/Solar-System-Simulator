# Nostromo — source model

- **Title:** Crucero Remolcador Nostromo
- **Author:** doclusifer2 — https://sketchfab.com/doclusifer2
- **Source:** https://sketchfab.com/3d-models/crucero-remolcador-nostromo-9c2dfefc0da04f629c1844bea28b32b9
- **Licence:** CC BY 4.0 — http://creativecommons.org/licenses/by/4.0/ (as stated in the glTF `asset.extras`)
- **Downloaded:** 2026-11-28, from Sketchfab, by Maxi.

| File | What | Size |
| --- | --- | --- |
| `nostromo.glb` | the model as Sketchfab converts it: 87 meshes, 92,775 triangles, 75 materials, 41 small JPEG textures, interior included | 8.4 MB |
| `nostromo-source-package.zip` | Sketchfab's source package: the author's original archive (`source/Nostromo.zip`) and the textures | 18 MB |

The app's asset, `web/public/models/fiction/nostromo.glb`, is built from `nostromo.glb` by
`../death-star/build.mjs` — textures to WebP, geometry quantised and meshopt-compressed, no triangle
removed: 2.7 MB.

    node ../death-star/build.mjs nostromo.glb ../../web/public/models/fiction/nostromo.glb 2048 85 meshopt

**Licence notes:** BY — credit the author wherever the model is shown (the About's Fiction section,
the Nostromo's page), with the licence and the changes made (re-encoded, compressed). Adapting it is
allowed. The ship's design is the film's (Alien, 1979, © 20th Century Studios); this is a fan's model of it.
