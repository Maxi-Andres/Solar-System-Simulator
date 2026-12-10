# Gundam's space colony: source model

- **Title:** Space Colony - O'Neill Cylinder
- **Author:** Hagia, https://sketchfab.com/Hagia
- **Source:** https://sketchfab.com/3d-models/space-colony-oneill-cylinder-d9b2646016a64aa69d7ecdf43d5849c5
- **Licence:** CC BY 4.0 (license.txt in the zip)
- **Downloaded:** 2026-12-09 from Sketchfab (glTF), through Maxi's login

| File | What | Size |
| --- | --- | --- |
| `space_colony_-_oneill_cylinder.zip` | Sketchfab's glTF download: 24 meshes, 79,284 triangles, 18 materials, textures up to 8192 px | 54 MB |

The author says it is "inspired by O'Neill Cylinder and mix of Space Colony of Mobile Suit Gundam". It is the author's own build, not Sunrise's.

**What it has:**
- a cylinder with grey hull panels and window strips;
- three mirrors hinged at the docking end;
- a farm ring of pods at the other end.

Inside it is an emissive map of Earth's land and seas, NASA's Blue Marble turned upside down.

**How its proportions differ:** it is 7.0 times as long as it is wide, against THE ORIGIN's 36.0 by 6.4 km (5.6). It is drawn 36 km long, so it comes out 5.2 km across. Its farm ring is 34.6 km across.

**How it is built for the app:** `../death-star/build.mjs` runs with `2048 85 meshopt`, which re-encodes the textures as WebP of at most 2048 px and compresses the geometry. No triangle is removed. The result is `web/public/models/fiction/gundam-colony.glb`, 3.2 MB:

```
node ../death-star/build.mjs <unzipped>/scene.gltf ../../web/public/models/fiction/gundam-colony.glb 2048 85 meshopt
```

**Side 3's closed colonies:** they use the same file with its three mirrors hidden. Its windows stay, because the model has no closed hull.

**Licence notes:** CC BY means the author is credited wherever the model is shown, with the licence and the changes made. The colony's design is Sunrise's (© Sotsu · Sunrise).
