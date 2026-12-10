// Builds a Warhammer 40,000 ship for web/public/models/fiction/ from a players' model (SOURCE.md):
// an STL, OBJ or GLB, every triangle kept (no simplification). The files have no colours, so each
// face is given a kind of paint by where it is on the hull, and the app's shader paints each kind in
// a ship's own colours (texturedShip.ts, PALETTES) -- one file serving every chapter that flies it:
//
//   0 flank, 1 deck, 2 keel -- the hull's sides, top and underside;
//   3 band -- the upper half of its flanks, below the towers (the Navy's crimson walls);
//   4 recess -- faces set in from the hull's side at that point along it: gun decks, bays;
//   5 gilt -- the highest fifth: the bridge's towers and spires;
//   6 prow -- its last sixth; 7 ram -- its tip;
//   8 engine -- the stern faces that look aft.
//
// Each vertex's colour carries the kind (red, as k / 15), its ambient occlusion (green), and in alpha
// what the shader adds: 1, plating and lit windows; 0.5, an engine's glow; 0, neither. Two
// materials, the paint and the metal (recesses, gilt, ram). Positions quantised, meshopt-compressed.
// Reads the files as data only.
//
// usage: node build.mjs <mesh.stl|obj|glb> <out.glb> <up> <forward> [axis min max]
//   up, forward: the model's axes, as x, y, z, -x, -y or -z.
//   axis min max: keep only triangles whose centre lies in [min, max] on that axis (0, 1, 2).
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';

// glTF-Transform and meshoptimizer are the Death Star build's (../death-star/package.json): not installed twice.
const need = createRequire(new URL('../death-star/package.json', import.meta.url));
const load = (name) => import(pathToFileURL(need.resolve(name)).href);
const { Document, NodeIO } = await load('@gltf-transform/core');
const { ALL_EXTENSIONS } = await load('@gltf-transform/extensions');
const { meshopt, quantize } = await load('@gltf-transform/functions');
const { MeshoptEncoder, MeshoptDecoder } = await load('meshoptimizer');

const [file, out, upArg, forwardArg, axisArg, minArg, maxArg] = process.argv.slice(2);

/** An axis argument as a unit vector. */
function axisOf(arg) {
  const sign = arg.startsWith('-') ? -1 : 1;
  const i = 'xyz'.indexOf(arg.replace('-', ''));
  if (i < 0) throw new Error(`bad axis ${arg}`);
  const v = [0, 0, 0];
  v[i] = sign;
  return v;
}
const UP = axisOf(upArg);
const FORWARD = axisOf(forwardArg);
const SIDE = [UP[1] * FORWARD[2] - UP[2] * FORWARD[1], UP[2] * FORWARD[0] - UP[0] * FORWARD[2], UP[0] * FORWARD[1] - UP[1] * FORWARD[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A binary STL's, a Wavefront OBJ's or a GLB's triangles: nine floats each, in the file's frame. */
async function read(path) {
  const lower = path.toLowerCase();
  if (lower.endsWith('.glb')) {
    await MeshoptDecoder.ready;
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
    const doc = await io.read(path);
    const tris = [];
    for (const node of doc.getRoot().listNodes()) {
      const mesh = node.getMesh();
      if (mesh === null) continue;
      const m = node.getWorldMatrix();
      for (const prim of mesh.listPrimitives()) {
        const pos = prim.getAttribute('POSITION');
        const idx = prim.getIndices();
        const n = idx === null ? pos.getCount() : idx.getCount();
        const p = [0, 0, 0];
        for (let i = 0; i < n; i += 1) {
          pos.getElement(idx === null ? i : idx.getScalar(i), p);
          tris.push(
            m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
            m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
            m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
          );
        }
      }
    }
    return new Float32Array(tris);
  }
  if (lower.endsWith('.obj')) {
    const v = [];
    const tris = [];
    for (const line of fs.readFileSync(path, 'utf8').split('\n')) {
      if (line.startsWith('v ')) v.push(line.trim().split(/\s+/).slice(1, 4).map(Number));
      else if (line.startsWith('f ')) {
        const idx = line
          .trim()
          .split(/\s+/)
          .slice(1)
          .map((s) => {
            const i = parseInt(s.split('/')[0], 10);
            return i < 0 ? v.length + i : i - 1;
          });
        for (let k = 1; k + 1 < idx.length; k += 1) tris.push(...v[idx[0]], ...v[idx[k]], ...v[idx[k + 1]]);
      }
    }
    return new Float32Array(tris);
  }
  const b = fs.readFileSync(path);
  const n = b.readUInt32LE(80);
  if (b.length !== 84 + n * 50) throw new Error(`${path}: not a binary STL`);
  const outArr = new Float32Array(n * 9);
  for (let i = 0; i < n; i += 1) for (let k = 0; k < 9; k += 1) outArr[i * 9 + k] = b.readFloatLE(84 + i * 50 + 12 + k * 4);
  return outArr;
}

let triangles = await read(file);
if (axisArg !== undefined) {
  const axis = Number(axisArg);
  const lo = Number(minArg);
  const hi = Number(maxArg);
  const kept = [];
  for (let t = 0; t < triangles.length / 9; t += 1) {
    const c = (triangles[t * 9 + axis] + triangles[t * 9 + 3 + axis] + triangles[t * 9 + 6 + axis]) / 3;
    if (c >= lo && c <= hi) kept.push(...triangles.subarray(t * 9, t * 9 + 9));
  }
  triangles = new Float32Array(kept);
}
const count = triangles.length / 9;

// Each face's centre and normal, and where it is: along the hull (0 stern, 1 prow), up it, across it.
const faces = [];
for (let t = 0; t < count; t += 1) {
  const v = [0, 1, 2].map((k) => [triangles[t * 9 + k * 3], triangles[t * 9 + k * 3 + 1], triangles[t * 9 + k * 3 + 2]]);
  const u = v[1].map((c, a) => c - v[0][a]);
  const w = v[2].map((c, a) => c - v[0][a]);
  const nrm = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const len = Math.hypot(...nrm);
  if (len === 0) continue;
  const n = nrm.map((c) => c / len);
  const c = [0, 1, 2].map((a) => (v[0][a] + v[1][a] + v[2][a]) / 3);
  faces.push({ t, n, along: dot(c, FORWARD), height: dot(c, UP), across: dot(c, SIDE) });
}
let alongLo = Infinity;
let alongHi = -Infinity;
let heightLo = Infinity;
let heightHi = -Infinity;
let acrossLo = Infinity;
let acrossHi = -Infinity;
for (const f of faces) {
  alongLo = Math.min(alongLo, f.along);
  alongHi = Math.max(alongHi, f.along);
  heightLo = Math.min(heightLo, f.height);
  heightHi = Math.max(heightHi, f.height);
  acrossLo = Math.min(acrossLo, f.across);
  acrossHi = Math.max(acrossHi, f.across);
}
const acrossMid = (acrossLo + acrossHi) / 2;
const length = alongHi - alongLo;

// How far out the hull's side reaches at each point along it: a face well inside that is set into the hull.
const BINS = 80;
const reach = new Float64Array(BINS);
const binOf = (f) => Math.min(BINS - 1, Math.floor(((f.along - alongLo) / length) * BINS));
for (const f of faces) if (Math.abs(dot(f.n, SIDE)) > 0.6) reach[binOf(f)] = Math.max(reach[binOf(f)], Math.abs(f.across - acrossMid));

const KIND = { flank: 0, deck: 1, keel: 2, band: 3, recess: 4, gilt: 5, prow: 6, ram: 7, engine: 8 };
const METAL = new Set([KIND.recess, KIND.gilt, KIND.ram]);

/** A face's kind of paint and its mark: 1 plating and windows, 0.5 engine glow, 0 neither. */
function paint(f) {
  const s = (f.along - alongLo) / length;
  const h = (f.height - heightLo) / (heightHi - heightLo);
  const up = dot(f.n, UP);
  const aft = -dot(f.n, FORWARD);
  const flank = Math.abs(dot(f.n, SIDE)) > 0.6;
  if (s < 0.1 && aft > 0.7) return [KIND.engine, 0.5];
  if (s > 0.97) return [KIND.ram, 0];
  if (h > 0.8) return [KIND.gilt, 0];
  if (flank && Math.abs(f.across - acrossMid) < 0.72 * reach[binOf(f)]) return [KIND.recess, 0];
  if (s > 0.85) return [KIND.prow, 0];
  if (up < -0.5) return [KIND.keel, 0];
  if (up > 0.6) return [KIND.deck, 1];
  if (flank && h > 0.45) return [KIND.band, 1];
  return [KIND.flank, flank ? 1 : 0];
}

// Ambient occlusion, baked into the paint: how much of the open sky each corner of each face sees,
// rays marched through the model voxelised -- what takes a kit of boxes from a toy's look to a hull's,
// its gun decks and the roots of its towers in shadow.
const RES = 360;
const voxel = Math.max(alongHi - alongLo, heightHi - heightLo, acrossHi - acrossLo) / RES;
const lo = [0, 1, 2].map((a) => {
  let m = Infinity;
  for (let i = a; i < triangles.length; i += 3) m = Math.min(m, triangles[i]);
  return m - 2 * voxel;
});
const dims = [0, 1, 2].map((a) => {
  let m = -Infinity;
  for (let i = a; i < triangles.length; i += 3) m = Math.max(m, triangles[i]);
  return Math.ceil((m + 2 * voxel - lo[a]) / voxel) + 1;
});
const grid = new Uint8Array(dims[0] * dims[1] * dims[2]);
const cellIndex = (x, y, z) => {
  const i = Math.floor((x - lo[0]) / voxel);
  const j = Math.floor((y - lo[1]) / voxel);
  const k = Math.floor((z - lo[2]) / voxel);
  if (i < 0 || j < 0 || k < 0 || i >= dims[0] || j >= dims[1] || k >= dims[2]) return -1;
  return (k * dims[1] + j) * dims[0] + i;
};
for (const f of faces) {
  const o = f.t * 9;
  const a = [triangles[o], triangles[o + 1], triangles[o + 2]];
  const e1 = [triangles[o + 3] - a[0], triangles[o + 4] - a[1], triangles[o + 5] - a[2]];
  const e2 = [triangles[o + 6] - a[0], triangles[o + 7] - a[1], triangles[o + 8] - a[2]];
  const steps = Math.max(1, Math.ceil((2 * Math.max(Math.hypot(...e1), Math.hypot(...e2))) / voxel));
  for (let u = 0; u <= steps; u += 1) {
    for (let v = 0; u + v <= steps; v += 1) {
      const c = cellIndex(a[0] + (e1[0] * u + e2[0] * v) / steps, a[1] + (e1[1] * u + e2[1] * v) / steps, a[2] + (e1[2] * u + e2[2] * v) / steps);
      if (c >= 0) grid[c] = 1;
    }
  }
}
// Directions about +z, cosine-weighted (a Fibonacci spiral over the disc), turned onto each normal.
const RAYS = 24;
const dirs = [];
for (let i = 0; i < RAYS; i += 1) {
  const r = Math.sqrt((i + 0.5) / RAYS);
  const phi = i * 2.399963;
  dirs.push([r * Math.cos(phi), r * Math.sin(phi), Math.sqrt(1 - r * r)]);
}
const REACH = 0.06 * Math.max(alongHi - alongLo, heightHi - heightLo, acrossHi - acrossLo);
const MARCH = Math.ceil(REACH / voxel);
function occlusion(p, n) {
  const t = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const b1 = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
  const l1 = Math.hypot(...b1);
  b1[0] /= l1;
  b1[1] /= l1;
  b1[2] /= l1;
  const b2 = [n[1] * b1[2] - n[2] * b1[1], n[2] * b1[0] - n[0] * b1[2], n[0] * b1[1] - n[1] * b1[0]];
  let open = 0;
  for (const d of dirs) {
    const w = [0, 1, 2].map((a) => b1[a] * d[0] + b2[a] * d[1] + n[a] * d[2]);
    let seen = 1;
    for (let s = 2; s <= MARCH; s += 1) {
      const c = cellIndex(p[0] + n[0] * 1.5 * voxel + w[0] * s * voxel, p[1] + n[1] * 1.5 * voxel + w[1] * s * voxel, p[2] + n[2] * 1.5 * voxel + w[2] * s * voxel);
      if (c >= 0 && grid[c] === 1) {
        seen = (s / MARCH) ** 0.5;
        break;
      }
    }
    open += seen;
  }
  return open / RAYS;
}

/** Faces as flat-shaded, coloured positions: three vertices each, each corner shaded by its occlusion. */
function build(list) {
  const positions = new Float32Array(list.length * 9);
  const normals = new Float32Array(list.length * 9);
  const colors = new Float32Array(list.length * 12);
  list.forEach(({ f, kind, mark }, i) => {
    for (let k = 0; k < 3; k += 1) {
      const p = triangles.subarray(f.t * 9 + k * 3, f.t * 9 + k * 3 + 3);
      positions.set(p, i * 9 + k * 3);
      normals.set(f.n, i * 9 + k * 3);
      // Pulled a little toward the face's centre, so a corner tucked against another face is not read inside it.
      const c = [0, 1, 2].map((a) => 0.85 * p[a] + (0.15 * (triangles[f.t * 9 + a] + triangles[f.t * 9 + 3 + a] + triangles[f.t * 9 + 6 + a])) / 3);
      const ao = mark === 0.5 ? 1 : 0.12 + 0.88 * occlusion(c, f.n);
      colors.set([kind / 15, ao, 0, mark], i * 12 + k * 4);
    }
  });
  return { positions, normals, colors };
}

const groups = { paint: [], metal: [] };
for (const f of faces) {
  const [kind, mark] = paint(f);
  groups[METAL.has(kind) ? 'metal' : 'paint'].push({ f, kind, mark });
}

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene('ship');
for (const [name, list] of Object.entries(groups)) {
  if (list.length === 0) continue;
  const mesh = build(list);
  const material = doc
    .createMaterial(name)
    .setBaseColorFactor([1, 1, 1, 1])
    .setMetallicFactor(name === 'metal' ? 0.6 : 0.05)
    .setRoughnessFactor(name === 'metal' ? 0.55 : 0.8);
  const primitive = doc
    .createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(mesh.positions).setBuffer(buffer))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(mesh.normals).setBuffer(buffer))
    .setAttribute('COLOR_0', doc.createAccessor().setType('VEC4').setArray(mesh.colors).setBuffer(buffer))
    .setMaterial(material);
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(primitive)));
}
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await doc.transform(quantize({ quantizePosition: 16, quantizeNormal: 10, quantizeColor: 8 }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
await io.write(out, doc);
const min = [Infinity, Infinity, Infinity];
const max = [-Infinity, -Infinity, -Infinity];
for (const f of faces) {
  for (let k = 0; k < 9; k += 1) {
    min[k % 3] = Math.min(min[k % 3], triangles[f.t * 9 + k]);
    max[k % 3] = Math.max(max[k % 3], triangles[f.t * 9 + k]);
  }
}
console.log(
  JSON.stringify({ triangles: faces.length, paint: groups.paint.length, metal: groups.metal.length, min: min.map((c) => +c.toFixed(3)), max: max.map((c) => +c.toFixed(3)), bytes: fs.statSync(out).size }),
);
