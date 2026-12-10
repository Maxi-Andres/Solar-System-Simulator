# Brethren Moon (Dead Space 3, 2013): source model

- **Title:** Brethren Moons - Dead Space!
- **Author:** Christian Day (@biochrisdd), https://sketchfab.com/biochrisdd
- **Source:** https://sketchfab.com/3d-models/brethren-moons-dead-space-90deaa75c64a4c7693bdf2b386510874
- **Licence:** CC BY 4.0 (Sketchfab's licence box: "CC Attribution").
- **Downloaded:** 2026-12-09, through Maxi's Sketchfab session, as the original GLB from the zip Sketchfab gives.

| File | What | Size |
| --- | --- | --- |
| `brethren-moon.glb` | the model as its author uploaded it (`source/evil moon.glb` in the zip): 323.9k triangles, its colours in its vertices, no maps | 7.1 MB |

**What the author says:** it was sculpted in Nomad Sculpt on the iPad. It is his own sculpture, not the game's model. The creature's design is Visceral Games' (© Electronic Arts); the About panel says so.

**What was done to it:** `models-source/death-star/build.mjs` meshopt-compressed its geometry. No triangle was removed.

```
cd models-source/death-star
node build.mjs ../dead-space/brethren-moon.glb ../../web/public/models/fiction/brethren-moon.glb 2048 85 meshopt
```

The output is `web/public/models/fiction/brethren-moon.glb`, 1.1 MB.

**How it sits** (texturedShip.ts): 1.95 long along x, head at +x, tentacles trailing to -x. It is drawn 5,000 km long, a size the game never gives.
