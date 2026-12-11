# Coruscant

- **Model:** "Coruscant" by Mateusz Woliński (SpatialNeglect, https://sketchfab.com/jeandiz)
- **Source:** https://sketchfab.com/3d-models/coruscant-802db255f49e4e1e8d398213ecc371ae
- **Licence:** CC BY-NC 4.0 (http://creativecommons.org/licenses/by-nc/4.0/). Credit the author; no commercial use.
- **Kept here:** `coruscant.zip`, the glTF as downloaded (40 MB).

The model is two spheres, the planet and a cloud shell, 3,276 triangles between them. Their worth
is their maps, 4096 square each: the city's colour, its lights (the emissive map) and the clouds'
cover (the cloud material's alpha). The spheres' UVs are equirectangular -- u the longitude, v the
latitude, the top row the south pole -- so the maps are used without the meshes, on the app's own
sphere: `build.mjs` resamples each to the equirectangular 2:1 and flips it north up.

The metallic-roughness and cloud normal maps are flat and not used.

How the app draws them: `web/src/scene/fiction/looks/ecumenopolis.ts`. The lights are recoloured
there to amber and a scatter of smaller lights gathered round the map's rings is added, after the
films' night side.

## Build

```
unzip coruscant.zip -d <dir>
node build.mjs <dir> ../../web/public/textures/fiction/coruscant-maps
```
