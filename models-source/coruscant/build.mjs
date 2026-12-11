// Builds Coruscant's surface maps from Mateusz Woliński's model (SOURCE.md): its sphere's own maps,
// which are equirectangular -- u the longitude about the mesh's z, v the latitude, the top row its
// south pole -- squeezed into a 4096-square image. Each is resampled to 4096 by 2048, the
// equirectangular shape, and turned so its top row is the north pole; nothing else is changed.
//
// usage: node build.mjs <unzipped dir> <out dir>
//   writes city-albedo.webp (the base colour), city-lights.webp (the emissive map: the lights) and
//   clouds.webp (the cloud layer's cover, from its alpha, as grey).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const need = createRequire(new URL('../death-star/package.json', import.meta.url));
const sharp = need('sharp');

const [source, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const textures = path.join(source, 'textures');
const equirect = (file) => sharp(path.join(textures, file)).resize(4096, 2048, { fit: 'fill', kernel: 'lanczos3' }).flip();

await equirect('planet_baseColor.jpeg').webp({ quality: 90 }).toFile(path.join(out, 'city-albedo.webp'));
await equirect('planet_emissive.jpeg').webp({ quality: 90 }).toFile(path.join(out, 'city-lights.webp'));
// The clouds' colour is a flat grey; their cover is the alpha. Kept as grey, half the size: soft.
await sharp(path.join(textures, 'clouds_baseColor.png'))
  .extractChannel('alpha')
  .resize(2048, 1024, { fit: 'fill', kernel: 'lanczos3' })
  .flip()
  .webp({ quality: 90 })
  .toFile(path.join(out, 'clouds.webp'));
for (const file of fs.readdirSync(out)) console.log(file, fs.statSync(path.join(out, file)).size);
