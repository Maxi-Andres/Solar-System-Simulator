# Warhammer 40,000 ships: source models

None of these is Games Workshop's own release. They were downloaded on 2026-12-09:
- the Thingiverse files as a guest;
- the Sketchfab file through Maxi's session.

| Ship(s) in the app | Model | Author | Source | Licence | File here |
| --- | --- | --- | --- | --- | --- |
| Imperial Fists battle barge | `ShipPawn_BalefulEdict_Mesh.stl`, from "bfg ships" | jimjimjimmyjim | https://www.thingiverse.com/thing:5736614 | CC BY 4.0 | `bfg-ships-5736614.zip` |
| Imperial Fists strike cruiser | "cruiser strike class - bfg - imperium" | jimjimjimmyjim | https://www.thingiverse.com/thing:4135558 | CC BY 4.0 | `strike-cruiser-4135558.zip` |
| Firestorm-class frigate | "firestorm_frigate" | jimjimjimmyjim | https://www.thingiverse.com/thing:7302315 | CC BY-SA 4.0 | `firestorm-frigate-7302315.zip` |
| Pride of the Omnissiah (Adeptus Mechanicus) | "PRIDE OF THE OMNISIA WARHAMMER 40000", the original STL | MrMetalhorrore | https://sketchfab.com/3d-models/pride-of-the-omnisia-warhammer-40000-9d302fc7feaf405ea1734b08492f3eeb | CC BY 4.0 | `pride-of-the-omnissiah.zip` (an STL in a zip in a zip) |

## Where jimjimjimmyjim's models come from

jimjimjimmyjim's models are almost certainly taken from the video game *Battlefleet Gothic: Armada* (Tindalos Interactive, Focus, under Games Workshop's licence), not modelled anew. The evidence:
- **File names:** they follow the game's own asset names (`ShipPawn_…`, `ST_Imperium_Cruiser_Hull_Front_01`).
- **Detail:** it is the game's.
- **His own Sketchfab twin:** XYYminis, the same author, says of a model there that it is "extract from the Battlefleet gothic".

He shares them under CC licences that the game's makers never granted. Maxi chose to use them knowing this (2026-12-09), and the app says so in the ships' about page and the credits.

The Pride of the Omnissiah is a 13-year-old's own design, made over a year and shared under CC BY. Its name is his, not one from the books.

## How they were built

`build.mjs` builds each one. Every triangle is kept.

None of the files has colours, so each face is given a kind of paint by where it is on the hull: flank, deck, keel, band, recess, gilt, prow, ram or engine. The kind is stored in the vertex colours, with the face's ambient occlusion: rays are marched through the model voxelised, so the gun decks and the roots of the towers are in shadow.

The app's shader paints each kind in a ship's own colours (`PALETTES` in `web/src/scene/fiction/looks/texturedShip.ts`), so one file could serve more than one ship. The barge served the Grey Knights' Baleful Edict at Titan too, until it was dropped (2026-12-10) for showing the same ship twice:
- **Imperial Fists:** measured off *Battlefleet Gothic: Armada*'s stills.
- **The Navy:** measured off *Armada 2*'s stills.
- **The Mechanicus:** in Games Workshop's colours for it.

```
cd models-source/warhammer
node build.mjs <unzipped>/files/cruiser_strike_class_-_bfg_-_imperium.stl ../../web/public/models/fiction/strike-cruiser.glb z -x
node build.mjs <unzipped>/files/firestorm_frigate.stl ../../web/public/models/fiction/firestorm.glb z -y
node build.mjs <unzipped>/files/ShipPawn_BalefulEdict_Mesh.stl ../../web/public/models/fiction/battle-barge.glb z -y
node build.mjs <the STL inside the inner zip> ../../web/public/models/fiction/omnissiah.glb z x
```

## Tried and set aside

- **Print kits made of boxes in Tinkercad:**
  - MGL89DK's Ultima battle barge;
  - afterimagedan's strike cruisers;
  - Vez_nan's modular Imperial cruiser;
  - spener89's Dauntless;
  - daboomfex's Gloriana.

  Even painted from the game's stills, with occlusion and grime, Maxi found them toy-like.
- **bhaad's paper-model Firestorm:** set aside for the same reason.
- **jimjimjimmyjim's "imperial cruiser class - bfg - exploded"** (thing 4418545) and his dreadnought: fine detail, but in some 27 modules each with its own origin, and the modules themselves pulled apart for printing. They would have to be assembled by eye.
