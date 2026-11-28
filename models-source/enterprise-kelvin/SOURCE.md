# USS Enterprise (Kelvin timeline) — source model

- **Title:** Star trek online | U.S.S. Enterprise (Kelvin)
- **Author:** LoganRolphh — https://sketchfab.com/LoganRolphh
- **Source:** https://sketchfab.com/3d-models/star-trek-online-uss-enterprise-kelvin-14d7ae545ddf41f18c126531a8493160
- **Licence:** CC BY 4.0 — http://creativecommons.org/licenses/by/4.0/ (as stated in the glTF `asset.extras`)
- **Downloaded:** 2026-11-28, from Sketchfab, by Maxi.

The same model, two downloads (geometry identical: 37 meshes, 28,761 triangles, 10 materials, 14 textures):

| File | Textures | Size |
| --- | --- | --- |
| `enterprise-kelvin-textures-small.glb` | smaller PNGs | 5.5 MB |
| `enterprise-kelvin-textures-large.glb` | larger PNGs | 21 MB |

The app's asset, `web/public/models/fiction/enterprise-kelvin.glb`, is built from the small one
(Maxi: "usá los más ligeros") by `../death-star/build.mjs` — textures to WebP, geometry quantised and
meshopt-compressed, no triangle removed: 1.3 MB.

    node ../death-star/build.mjs enterprise-kelvin-textures-small.glb ../../web/public/models/fiction/enterprise-kelvin.glb 2048 85 meshopt

**Licence notes:** BY — credit the author wherever the model is shown, with the licence and the
changes made. The title says the model is the Enterprise as the game Star Trek Online draws it; the
ship's design is the 2009 film's (© Paramount). A fan's upload: the game's own rights are not the
uploader's to license, which is said where it is credited.
