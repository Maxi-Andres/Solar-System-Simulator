# Gundam's mobile suits: source models

Both were downloaded from Sketchfab on 2026-12-09, through Maxi's session. Both are fans' models, not Sunrise's or Bandai's.

| In the app | Model | Author | Source | Licence | File here |
| --- | --- | --- | --- | --- | --- |
| RX-78-2 Gundam | "Gundam RX-78" (glTF) | Davix | https://sketchfab.com/3d-models/gundam-rx-78-60142fe11f9d41ddb412e1b67ee855ad | CC BY 4.0 | `gundam-rx-78.zip` |
| Zaku II | "MS-06F Zaku II" (glTF) | Kanin Pungeen (artoriusmodel) | https://sketchfab.com/3d-models/ms-06f-zaku-ii-6cade729fc2b4a5585dd5dc4c88bc473 | CC BY 4.0 | `ms-06f-zaku-ii.zip` |

**The Gundam:** Davix made it as a school project, adding details from many references, so it is his own take on the design. It has 16,106 triangles and one material in specular-glossiness, with 4k maps.

**The Zaku:** it has 72,951 triangles and one 1k colour map. It is rigged, with 10 animations.

## How they were built

`build.mjs` builds both. Every triangle is kept; the script checks this.

- **Materials:** specular-glossiness, which three.js no longer reads, is converted to metal-roughness.
- **The Gundam's material:** it is marked as blended because of a few translucent texels (its visor). It is drawn opaque, so the whole figure is not drawn unsorted.
- **The Zaku's rig:** the app's material draws no skin. So each vertex is moved where its joints put it, as glTF and three.js do (joint world matrix times inverse bind matrix). Then the skin and the animations are dropped.
- **Textures and geometry:** textures are re-encoded as WebP, at most 2048 px. Geometry is quantised and meshopt-compressed.

```
cd models-source/gundam-mobile-suits
node build.mjs <unzipped rx-78>/scene.gltf ../../web/public/models/fiction/rx-78-2.glb 2048 85 opaque
node build.mjs <unzipped ms-06f>/scene.gltf ../../web/public/models/fiction/zaku-ii.glb 2048 85
```

The results are 2.4 MB and 1.8 MB.

## Tried and set aside

Ryanwill679's "Zaku II (rigged)" (CC BY 4.0, 100k triangles, 4k PBR maps) is the finer model, but its file does not hold together outside Sketchfab:
- three.js draws it in pieces, the head and shoulders metres from the body;
- its parts' vertices are not in one bind space.

So it is set aside. The 290 MB download was not kept.
