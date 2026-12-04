# Endurance (Interstellar) — source model

- **Title:** Interstellar | Endurance [High Fidelity]
- **Author:** devPilot — https://sketchfab.com/devPilot0615
- **Source:** https://sketchfab.com/3d-models/interstellar-endurance-high-fidelity-e6c8117c8a994e0e9550f81b2ee8b6fc
- **Licence:** CC BY 4.0 — http://creativecommons.org/licenses/by/4.0/ (the glTF `asset.extras` and license.txt)
- **Downloaded:** 2026-12-04, from Sketchfab (glTF).

| File | What | Size |
| --- | --- | --- |
| `interstellar__endurance_high_fidelity.zip` | Sketchfab's glTF download: 254 meshes, 240,216 triangles, 12 materials | 6.7 MB (21 MB unpacked) |

The app's asset, `web/public/models/fiction/endurance.glb`, is built from the unpacked `scene.gltf` by
`../death-star/build.mjs` — textures to WebP, geometry quantised and meshopt-compressed, no triangle
removed: 2.6 MB.

    node ../death-star/build.mjs <unpacked>/scene.gltf ../../web/public/models/fiction/endurance.glb 2048 85 meshopt

**Licence notes:** BY — credit the author wherever the model is shown (the About's Fiction section,
the Endurance's page), with the licence and the changes made. The ship's design is the film's
(Interstellar, 2014, © Paramount Pictures and Warner Bros.); this is a fan's model of it.
