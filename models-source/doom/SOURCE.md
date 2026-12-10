# BFG-10000 (Doom Eternal, 2020): source model

- **Title:** BFG 10000 (Doom Eternal, Custom Mesh)
- **Author:** GameHorizons (@tanbe2010), https://sketchfab.com/tanbe2010
- **Source:** https://sketchfab.com/3d-models/bfg-10000-doom-eternalcustom-mesh-6eee147e8ad54844b0237249f6ff20f8
- **Licence:** CC BY 4.0 (Sketchfab's licence box: "CC Attribution").
- **Downloaded:** 2026-12-09, through Maxi's Sketchfab session, as the converted GLB with 4k textures.

| File | What | Size |
| --- | --- | --- |
| `bfg_10000_doom_eternalcustom_mesh.glb` | the model as Sketchfab gives it: 69.1k triangles, its own textures at 4096 px | 143 MB |

The file is over GitHub's 100 MB limit, so it is kept locally and listed in `.gitignore`.

**What the author says:** it is "not the 1 to 1 in-game mesh", but a custom mesh made for a Space Engineers mod, with textures of its own. The cannon's design is id Software's (© ZeniMax Media); the About panel says so.

**What was done to it:** `models-source/death-star/build.mjs` re-encoded its textures to WebP at 2048 px and meshopt-compressed its geometry. No triangle was removed.

```
cd models-source/death-star
node build.mjs ../doom/bfg_10000_doom_eternalcustom_mesh.glb ../../web/public/models/fiction/bfg-10000.glb 2048 85 meshopt
```

The output is `web/public/models/fiction/bfg-10000.glb`, 6.2 MB.

**How it sits** (texturedShip.ts): the barrel is 2279.6 units long along +z, muzzle at +z, the turret's foot at -y. It is drawn 1.5 km long, a length the game never gives.
