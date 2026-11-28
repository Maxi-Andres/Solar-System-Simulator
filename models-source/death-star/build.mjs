// Builds the web assets of the two Death Stars from the source GLBs (SOURCE.md in each folder):
// the textures re-encoded as WebP at most `size` pixels a side, identical ones kept once, everything else -- geometry,
// materials, node layout -- left exactly as it is. A format change only: the first model's licence
// (CC BY-NC-ND 4.0) allows no other.
//
// usage: node build.mjs <source.glb> <out.glb> [size=2048] [quality=85] [meshopt]
//   meshopt: also quantise and meshopt-compress the geometry -- no triangle removed, positions to
//   16 bits of the model's extent. For the CC BY models only (the Nostromo, the Enterprise): never
//   the first Death Star, whose licence allows a format change and nothing else.
//   node build.mjs ../nostromo/nostromo.glb ../../web/public/models/fiction/nostromo.glb 2048 85 meshopt
//   node build.mjs ../enterprise-kelvin/enterprise-kelvin-textures-small.glb ../../web/public/models/fiction/enterprise-kelvin.glb 2048 85 meshopt
//   node build.mjs death-star-textures-4k.glb ../../web/public/models/fiction/death-star.glb
//   node build.mjs ../death-star-ii/death-star-ii-textures-4k.glb ../../web/public/models/fiction/death-star-ii.glb 2048 70
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { PropertyType } from '@gltf-transform/core';
import { dedup, meshopt, quantize, textureCompress } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { createRequire } from 'node:module';
import fs from 'node:fs';

// sharp, the image encoder, is the tools package's (tools/package.json): not installed twice.
const sharp = createRequire(new URL('../../tools/package.json', import.meta.url))('sharp');

const [source, out, size = '2048', quality = '85', geometry = ''] = process.argv.slice(2);
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(source);
const before = fs.statSync(source).size;
await doc.transform(
  // The same image stored more than once (the second model's fourteen maps are a few, repeated):
  // kept once. Nothing drawn changes.
  dedup({ propertyTypes: [PropertyType.TEXTURE] }),
  textureCompress({
    encoder: sharp,
    targetFormat: 'webp',
    resize: [Number(size), Number(size)],
    quality: Number(quality),
  }),
);
if (geometry === 'meshopt') {
  await doc.transform(quantize({ quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 14 }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
}
doc.getRoot().getAsset().generator =
  geometry === 'meshopt'
    ? 'Solar-System-Simulator build (gltf-transform, sharp, meshoptimizer): textures to WebP, geometry quantised and compressed, nothing removed'
    : 'Solar-System-Simulator build (gltf-transform, sharp): textures to WebP only';
await io.write(out, doc);
console.log(JSON.stringify({ source, out, before, after: fs.statSync(out).size }));
