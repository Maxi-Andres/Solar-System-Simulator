// Builds the web assets of Gundam's mobile suits from their Sketchfab downloads (SOURCE.md): every
// triangle kept; materials in specular-glossiness (KHR_materials_pbrSpecularGlossiness, which
// three.js no longer reads) turned to metal-roughness; textures re-encoded as WebP at most `size`
// pixels a side; geometry quantised and meshopt-compressed.
//
// usage: node build.mjs <scene.gltf|.glb> <out.glb> [size=2048] [quality=85] [opaque]
//   opaque: every material drawn opaque -- for a model whose one material is marked as blended
//   for a few translucent texels (the RX-78's visor), which would otherwise draw it all unsorted.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';

// The packages are death-star's (models-source/death-star/package.json): not installed twice.
const need = createRequire(new URL('../death-star/package.json', import.meta.url));
const load = (name) => import(pathToFileURL(need.resolve(name)).href);
const { NodeIO, PropertyType } = await load('@gltf-transform/core');
const { ALL_EXTENSIONS } = await load('@gltf-transform/extensions');
const { dedup, meshopt, metalRough, prune, quantize, textureCompress } = await load('@gltf-transform/functions');
const { MeshoptEncoder } = await load('meshoptimizer');
const sharp = need('sharp');

const [source, out, size = '2048', quality = '85', mode = ''] = process.argv.slice(2);
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(source);
const triangles = () =>
  doc
    .getRoot()
    .listMeshes()
    .flatMap((m) => m.listPrimitives())
    .reduce((n, p) => n + (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3, 0);
const before = triangles();

// A rigged model (the Zaku) baked into the pose it stands in: the app's material draws no skin, so
// each skinned vertex is moved where its joints put it -- the weighted sum of each joint's world
// matrix times its inverse bind matrix, as glTF and three.js both have it -- and the skin is
// dropped, the mesh hung from the scene's root with no transform of its own. No triangle changes;
// only where its corners are said to be.
const multiply = (a, b) => {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
};
const apply = (m, v, w) => [0, 1, 2].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + w * m[12 + r]);
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0];
const moved = new Set();
for (const node of doc.getRoot().listNodes().filter((n) => n.getSkin() !== null && n.getMesh() !== null)) {
  const skin = node.getSkin();
  const inverse = skin.getInverseBindMatrices();
  const joints = skin.listJoints().map((joint, j) => multiply(joint.getWorldMatrix(), inverse === null ? IDENTITY : inverse.getElement(j, [])));
  for (const primitive of node.getMesh().listPrimitives()) {
    const position = primitive.getAttribute('POSITION');
    const normal = primitive.getAttribute('NORMAL');
    const tangent = primitive.getAttribute('TANGENT');
    const joint = primitive.getAttribute('JOINTS_0');
    const weight = primitive.getAttribute('WEIGHTS_0');
    // Each accessor once, even where two primitives share it.
    if (joint !== null && weight !== null && !moved.has(position)) {
      for (let i = 0; i < position.getCount(); i++) {
        const js = joint.getElement(i, []);
        const ws = weight.getElement(i, []);
        const m = new Array(16).fill(0);
        for (let k = 0; k < 4; k++) if (ws[k] !== 0) for (let e = 0; e < 16; e++) m[e] += ws[k] * joints[js[k]][e];
        position.setElement(i, apply(m, position.getElement(i, []), 1));
        if (normal !== null && !moved.has(normal)) {
          const n = apply(m, normal.getElement(i, []), 0);
          const l = Math.hypot(...n) || 1;
          normal.setElement(i, n.map((x) => x / l));
        }
        if (tangent !== null && !moved.has(tangent)) {
          const t4 = tangent.getElement(i, []);
          const t = apply(m, t4, 0);
          const l = Math.hypot(...t) || 1;
          tangent.setElement(i, [...t.map((x) => x / l), t4[3]]);
        }
      }
      for (const a of [position, normal, tangent]) if (a !== null) moved.add(a);
    }
    primitive.setAttribute('JOINTS_0', null).setAttribute('WEIGHTS_0', null);
  }
  node.setSkin(null);
  node.getParentNode()?.removeChild(node);
  for (const s of doc.getRoot().listScenes()) s.removeChild(node);
  node.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]);
  scene.addChild(node);
}
// The animations moved the skin's joints, which are gone: nothing left for them to move.
for (const animation of doc.getRoot().listAnimations()) animation.dispose();
for (const skin of doc.getRoot().listSkins()) skin.dispose();

await doc.transform(metalRough());
if (mode === 'opaque') {
  for (const material of doc.getRoot().listMaterials()) material.setAlphaMode('OPAQUE');
}
await doc.transform(
  // Only what nothing refers to: unused textures and nodes left by the export. No triangle drawn.
  prune({ keepLeaves: true }),
  dedup({ propertyTypes: [PropertyType.TEXTURE] }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [Number(size), Number(size)], quality: Number(quality) }),
  quantize({ quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 14 }),
  meshopt({ encoder: MeshoptEncoder, level: 'high' }),
);
if (triangles() !== before) throw new Error(`triangles changed: ${before} -> ${triangles()}`);
doc.getRoot().getAsset().generator =
  'Solar-System-Simulator build (gltf-transform, sharp, meshoptimizer): materials to metal-roughness, textures to WebP, geometry quantised and compressed, nothing removed';
await io.write(out, doc);
console.log(JSON.stringify({ source, out, triangles: before, bytes: fs.statSync(out).size }));
