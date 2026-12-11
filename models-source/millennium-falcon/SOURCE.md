# Millennium Falcon: source model

Downloaded from Sketchfab on 2026-12-11, through Maxi's session. Maxi chose it. It is a fan's model, not Lucasfilm's.

| In the app | Model | Author | Source | Licence | File here |
| --- | --- | --- | --- | --- | --- |
| Millennium Falcon | "Millennium Falcon" (glTF) | NintendObi-Wan (NOW3D) | https://sketchfab.com/3d-models/millennium-falcon-1640e90339484bfe9d6c5f1902d26839 | CC BY 4.0 | `millennium-falcon.zip`, kept locally only: at 100.9 MB it is over the repository's 100 MB limit (.gitignore) |

It is a remix of Stym's "Millennium Falcon" (https://sketchfab.com/3d-models/millennium-falcon-6a27ba566af142708743ccb8b4668d4b), which is under **CC BY-SA 4.0**. NintendObi-Wan took the landing gear up. Both are credited in the app. The remix's CC BY does not lift the original's share-alike, so the built file is shared under CC BY-SA 4.0 too.

Its texture names (`Tex_0095_1.dds`) suggest the original was taken from a game's files, but neither author says so.

## The model

- 156,437 triangles, 8 materials, already in metal-roughness, 4k maps.
- It comes banked: rolled about 24° and yawed about 5.5° in the file. The app's frame (`web/src/scene/fiction/looks/texturedShip.ts`) uses the hull's principal axes, measured from the triangles' area-weighted spread:
  - up (0.4072, 0.9133, -0.0057);
  - forward (-0.0951, 0.0485, 0.9943), toward the mandibles;
  - 21.04 long, 15.50 wide and 4.77 high.

Scaled to the canon's 34.52 m length, that is 25.43 m wide and 7.8 m high, against the canon's 25.61 m and 7.8 m.

## How it was built

`build.mjs` is the mobile suits' build. Every triangle is kept, and the script checks this. Textures are re-encoded as WebP at most 2048 px, and geometry is quantised and meshopt-compressed.

```
cd models-source/millennium-falcon
node build.mjs <unzipped>/scene.gltf ../../web/public/models/fiction/millennium-falcon.glb 2048 85
```

The result is 9.7 MB.
