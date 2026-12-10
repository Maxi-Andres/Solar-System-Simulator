// Builds web/public/models/fiction/talos-i.glb from DozzaBB's "Talos One - 2022" (SOURCE.md): the
// print kit's parts, which sit assembled in one frame, made one model -- the station's core and its
// thin shields (the kit's thick ones are the same plating made stronger for printing, left out).
// Each STL simplified to an absolute error (32 cm at 0.004), then vertices shared where position and facet
// normal agree, so it shades flat as the kit's facets are; three materials by part; positions and
// normals quantised and meshopt-compressed. Reads the STLs as data only.
//
// usage: node build.mjs <dir of the unzipped kit's files/> <out.glb> [error, kit units]
//   node build.mjs <scratch>/talos-one-2022/files ../../web/public/models/fiction/talos-i.glb 0.004
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

// glTF-Transform and meshoptimizer are the Death Star build's (../death-star/package.json): not installed twice.
const need = createRequire(new URL('../death-star/package.json', import.meta.url));
const load = (name) => import(pathToFileURL(need.resolve(name)).href);
const { Document, NodeIO } = await load('@gltf-transform/core');
const { ALL_EXTENSIONS } = await load('@gltf-transform/extensions');
const { meshopt, quantize } = await load('@gltf-transform/functions');
const { MeshoptEncoder, MeshoptSimplifier } = await load('meshoptimizer');
await MeshoptSimplifier.ready;

const [dir, out, errorArg = '0'] = process.argv.slice(2);
const ERROR = Number(errorArg);

/** The parts, by file, and what each is painted. */
const PARTS = {
  hull: ['Cargo_Bay', 'Deep_Storage', 'GUTS', 'LabsCube', 'LabsCube_001', 'LabsCube_002', 'LabsCube_003', 'Life_Support', 'Lobby', 'untitledCube', 'untitledCube_002'],
  crown: ['Arboretum'],
  shield: ['Shields_1', 'Shields_2', 'Shields_3', 'Shields_4', 'Shields_5', 'Shields_6', 'Shields_7'],
};

/** Dark bronze-grey hull; the Arboretum's crown copper; the shields' plating gold, as the game's pictures show them. */
const FINISH = {
  hull: { color: [0.13, 0.12, 0.115, 1], metal: 0.6, rough: 0.5 },
  crown: { color: [0.62, 0.4, 0.22, 1], metal: 0.8, rough: 0.35 },
  shield: { color: [0.55, 0.36, 0.12, 1], metal: 0.9, rough: 0.3 },
};

/** A binary STL's triangles: nine floats each. */
function readStl(file) {
  const b = fs.readFileSync(file);
  const n = b.readUInt32LE(80);
  if (b.length !== 84 + n * 50) throw new Error(`${file}: not a binary STL`);
  const out = new Float32Array(n * 9);
  for (let i = 0; i < n; i += 1) for (let k = 0; k < 9; k += 1) out[i * 9 + k] = b.readFloatLE(84 + i * 50 + 12 + k * 4);
  return out;
}

/**
 * Simplified to an absolute error in the kit's units (the tower 8.922 long, so 1 is 80.7 m): welded
 * on position, then meshoptimizer's simplifier, which moves no surface farther than the error.
 * 0 keeps every triangle.
 */
function simplify(triangles, error) {
  if (error <= 0) return triangles;
  const positions = [];
  const indices = new Uint32Array(triangles.length / 3);
  const seen = new Map();
  for (let v = 0; v < triangles.length / 3; v += 1) {
    const p = triangles.subarray(v * 3, v * 3 + 3);
    const key = `${Math.round(p[0] * 1e5)},${Math.round(p[1] * 1e5)},${Math.round(p[2] * 1e5)}`;
    let index = seen.get(key);
    if (index === undefined) {
      index = positions.length / 3;
      seen.set(key, index);
      positions.push(p[0], p[1], p[2]);
    }
    indices[v] = index;
  }
  const flat = new Float32Array(positions);
  const [kept] = MeshoptSimplifier.simplify(indices, flat, 3, 0, error, ['ErrorAbsolute']);
  const out = new Float32Array(kept.length * 3);
  for (let i = 0; i < kept.length; i += 1) out.set(flat.subarray(kept[i] * 3, kept[i] * 3 + 3), i * 3);
  return out;
}

/** Triangles as indexed, flat-shaded positions and normals: vertices shared where position and facet normal agree. */
function flatShaded(triangles) {
  const positions = [];
  const normals = [];
  const indices = [];
  const seen = new Map();
  for (let t = 0; t < triangles.length / 9; t += 1) {
    const v = [0, 1, 2].map((k) => Array.from(triangles.subarray(t * 9 + k * 3, t * 9 + k * 3 + 3)));
    // The facet's own normal, from its winding (the file's stored one is not always set).
    const u = v[1].map((c, a) => c - v[0][a]);
    const w = v[2].map((c, a) => c - v[0][a]);
    const nx = u[1] * w[2] - u[2] * w[1];
    const ny = u[2] * w[0] - u[0] * w[2];
    const nz = u[0] * w[1] - u[1] * w[0];
    const len = Math.hypot(nx, ny, nz);
    if (len === 0) continue;
    const normal = [nx / len, ny / len, nz / len];
    for (const p of v) {
      const key = `${p.map((c) => Math.round(c * 1e5)).join(',')}|${normal.map((c) => Math.round(c * 100)).join(',')}`;
      let index = seen.get(key);
      if (index === undefined) {
        index = positions.length / 3;
        seen.set(key, index);
        positions.push(...p);
        normals.push(...normal);
      }
      indices.push(index);
    }
  }
  return { positions: new Float32Array(positions), normals: new Float32Array(normals), indices: new Uint32Array(indices) };
}

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene('Talos I');
let triangles = 0;
const min = [Infinity, Infinity, Infinity];
const max = [-Infinity, -Infinity, -Infinity];
for (const [paint, files] of Object.entries(PARTS)) {
  const f = FINISH[paint];
  const material = doc.createMaterial(paint).setBaseColorFactor(f.color).setMetallicFactor(f.metal).setRoughnessFactor(f.rough);
  for (const name of files) {
    const stl = flatShaded(simplify(readStl(path.join(dir, `${name}.stl`)), ERROR));
    for (let i = 0; i < stl.positions.length; i += 1) {
      const a = i % 3;
      min[a] = Math.min(min[a], stl.positions[i]);
      max[a] = Math.max(max[a], stl.positions[i]);
    }
    triangles += stl.indices.length / 3;
    const primitive = doc
      .createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(stl.positions).setBuffer(buffer))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(stl.normals).setBuffer(buffer))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(stl.indices).setBuffer(buffer))
      .setMaterial(material);
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(primitive)));
  }
}
doc.getRoot().getAsset().extras = {
  title: 'Talos One - 2022',
  author: 'DozzaBB',
  source: 'https://www.thingiverse.com/thing:6734506',
  license: 'CC BY-SA 4.0 (Thingiverse: Creative Commons - Attribution - Share Alike)',
  changes: 'print kit parts joined into one model, thick shields left out, materials added, quantised and meshopt-compressed',
};
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await doc.transform(quantize({ quantizePosition: 16, quantizeNormal: 10 }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
await io.write(out, doc);
console.log('triangles', triangles, 'bounds', min.map((c) => c.toFixed(3)), max.map((c) => c.toFixed(3)), 'bytes', fs.statSync(out).size);
