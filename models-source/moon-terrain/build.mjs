// Builds the ground about a landing site on the Moon from the LRO camera team's NAC terrain models
// (SOURCE.md): a grid of heights and an orthophoto over a box about the site, read from the PDS
// a row at a time, without downloading the files whole, and the ground about the box from LOLA.
//
// usage: node build.mjs <site> <out dir>      site: one of SITES, or 'all' (out dir then holds
//                                              a folder for each)
//   writes heights.bin  the heights, uint16 little-endian, rows north to south, columns west to
//                       east, each (metres - heightMinM) / HEIGHT_STEP_M
//          ortho.webp   the orthophoto over the same box, north at the top, transparent where
//                       the camera has nothing
//          context.bin  the heights about it, CONTEXT_HALF_DEG every way from the box's middle,
//                       every CONTEXT_STEP_DEG, int16 metres, rows north to south, from LOLA
//          terrain.json the box, the grids' sizes, heightMinM and the sources
//
// Every file is in metres above the 1,737.4 km sphere, equirectangular: the NAC products as their
// PDS labels give them, LOLA's global model centred on longitude 0 with x = R * longitude.
import fs from 'node:fs';
import path from 'node:path';

import { fromUrl } from 'geotiff';
import sharp from 'sharp';

import { featherAlpha } from './feather.mjs';

const R = 1737400;
const DEG = Math.PI / 180;
/** The LRO camera team's archive; it sends each file on to the PDS's own store. */
const NAC_DTM = 'https://pds.lroc.im-ldi.com/data/LRO-L-LROC-5-RDR-V1.0/LROLRC_2001/DATA/SDP/NAC_DTM';
/** LOLA's elevation the world over, 118 m a pixel, int16 half-metres (USGS Astrogeology). */
const GLOBAL_DEM = 'https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Lunar_LRO_LOLA_Global_LDEM_118m_Mar2014.tif';

/** How far the box reaches from the site every way, metres, where the terrain model has some. */
const BOX_HALF_M = 2500;
/** Metres between the grid's points. */
const GRID_STEP_M = 10;
/** The orthophoto's longer side at most, pixels. */
const ORTHO_LONG_SIDE = 4096;
// How far in from where the camera's pixels end the photo fades to the map beneath (feather.mjs).
const FEATHER_M = 150;
const HEIGHT_STEP_M = 0.1;
const CONTEXT_HALF_DEG = 1.25;
const CONTEXT_STEP_DEG = 0.01;

/**
 * Each site: where the hardware is (web/src/core/landingSites.ts), the terrain model's folder and
 * product, and the orthophoto drawn from it -- the one nearest 1-2 m a pixel.
 */
const SITES = {
  'apollo-11': { lat: 0.67416, lon: 23.47314, dir: 'APOLLO11', dtm: 'APOLLO11_E008N0234', ortho: 'APOLLO11_M150361817_2M' },
  'apollo-12': { lat: -3.0128, lon: 336.5781, dir: 'APOLLO12', dtm: 'APOLLO12_E030S3365', ortho: 'APOLLO12_M120005333_2M' },
  'apollo-14': { lat: -3.64589, lon: 342.52806, dir: 'APOLLO14', dtm: 'APOLLO14_E034S3425', ortho: 'APOLLO14_M150633128_2M' },
  'apollo-15': { lat: 26.13239, lon: 3.6333, dir: 'APOLLO15', dtm: 'APOLLO15_E261N0036', ortho: 'APOLLO15_M111571816_2M' },
  'apollo-16': { lat: -8.9734, lon: 15.5011, dir: 'APOLLO16', dtm: 'APOLLO16_E091S0155', ortho: 'APOLLO16_MOSAIC_2M' },
  'apollo-17': { lat: 20.1911, lon: 30.7723, dir: 'APOLLO17', dtm: 'APOLLO17_E203N0308', ortho: 'APOLLO17_MOSAIC_120CM' },
  'lunokhod-2': { lat: 25.8323, lon: 30.9222, dir: 'LUNOKHOD2', dtm: 'LUNOKHOD2_E258N0307', ortho: 'LUNOKHOD2_MOSAIC_150CM' },
  'change-3': { lat: 44.1214, lon: 340.4883, dir: 'CHANGE3', dtm: 'CHANGE3_E444N3406', ortho: 'CHANGE3_M1144922100_160CM' },
  'change-4': { lat: -45.4561, lon: 177.5885, dir: 'CHANGE4', dtm: 'CHANGE4_E458S1775', ortho: 'CHANGE4_M1303619844_140CM' },
  'change-6': { lat: -41.6385, lon: 206.0148, dir: 'CHANGE6', dtm: 'CHANGE6_E421S2060', ortho: 'CHANGE6_M1487691414_110CM' },
};

/** Runs `task` over 0..count-1, `limit` at a time. */
async function pool(count, limit, task) {
  let next = 0;
  const worker = async () => {
    while (next < count) {
      const i = next++;
      await task(i);
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
}

/** Bytes asked of the archive at once. */
const BLOCK_BYTES = 32 * 1024 * 1024;

/** Tries a request six times, waiting longer each time: the archives turn one away now and then. */
async function retried(attempt) {
  for (let n = 1; ; n += 1) {
    try {
      return await attempt();
    } catch (error) {
      if (n === 6) throw error;
      console.log(`  retrying (${error.message})`);
      await new Promise((resolve) => setTimeout(resolve, 5000 * n * n));
    }
  }
}

/** A byte range of a file. */
async function bytes(url, from, to) {
  return retried(async () => {
    const response = await fetch(url, { headers: { Range: `bytes=${from}-${to}` } });
    if (response.status !== 206) throw new Error(`${url}: HTTP ${response.status} for a range`);
    return Buffer.from(await response.arrayBuffer());
  });
}

/**
 * A PDS3 image with its label in front: where it is, its rows and samples, and a reader of a
 * window of it, as numbers -- NaN where it has nothing.
 */
async function pdsImage(url) {
  // The archive's address sends it on; the store's is asked from then on.
  const head = await retried(() => fetch(url, { method: 'HEAD', redirect: 'follow' }));
  if (!head.ok) throw new Error(`${url}: HTTP ${head.status}`);
  const store = head.url;
  const label = (await bytes(store, 0, 40000)).toString('latin1');
  const value = (key) => {
    const match = label.match(new RegExp(`^\\s*${key}\\s*=\\s*"?([^"\\r\\n<]+)`, 'm'));
    if (match === null) throw new Error(`${url}: no ${key} in its label`);
    return match[1].trim();
  };
  const number = (key) => Number.parseFloat(value(key));
  const recordBytes = number('RECORD_BYTES');
  const start = (number('\\^IMAGE') - 1) * recordBytes;
  const lines = number('LINES');
  const samples = number('LINE_SAMPLES');
  const type = value('SAMPLE_TYPE');
  const bits = number('SAMPLE_BITS');
  const scaling = label.includes('SCALING_FACTOR') ? number('SCALING_FACTOR') : 1;
  const offset = /^\s*OFFSET\s*=/m.test(label) ? number('OFFSET') : 0;
  const resolution = number('MAP_RESOLUTION'); // pixels a degree
  const centreLat = number('CENTER_LATITUDE');
  const centreLon = number('CENTER_LONGITUDE');
  const lineOffset = number('LINE_PROJECTION_OFFSET');
  const sampleOffset = number('SAMPLE_PROJECTION_OFFSET');
  const sampleBytes = bits / 8;
  const decode = (buffer, i) => {
    if (type === 'PC_REAL') {
      const v = buffer.readFloatLE(i * 4);
      return v < -1e30 ? Number.NaN : v;
    }
    const v = bits === 16 ? buffer.readInt16LE(i * 2) : buffer.readUInt8(i);
    return v === -32768 || v <= 0 ? Number.NaN : v * scaling + offset;
  };
  return {
    lines,
    samples,
    /** A line's or sample's latitude or longitude, degrees, and back: (fractional) pixel centres. */
    latOf: (line) => (lineOffset - line) / resolution,
    lonOf: (sample) => centreLon + (sample - sampleOffset) / (resolution * Math.cos(centreLat * DEG)),
    lineOf: (lat) => lineOffset - lat * resolution,
    sampleOf: (lon) => sampleOffset + (lon - centreLon) * resolution * Math.cos(centreLat * DEG),
    /**
     * Lines line0..line1-1, samples sample0..sample1-1: read as whole lines, BLOCK_LINES at a
     * time, one request after another -- the archive refuses many small ones at once.
     */
    async window(line0, line1, sample0, sample1) {
      const width = sample1 - sample0;
      const out = new Float32Array((line1 - line0) * width);
      const lineBytes = samples * sampleBytes;
      const blockLines = Math.max(1, Math.floor(BLOCK_BYTES / lineBytes));
      for (let first = line0; first < line1; first += blockLines) {
        const last = Math.min(line1, first + blockLines);
        const from = start + first * lineBytes;
        const buffer = await bytes(store, from, start + last * lineBytes - 1);
        for (let line = first; line < last; line += 1) {
          const base = (line - first) * samples + sample0;
          for (let s = 0; s < width; s += 1) out[(line - line0) * width + s] = decode(buffer, base + s);
        }
      }
      return out;
    },
  };
}

/** LOLA's global model, read between its four nearest points: metres, the longitude any turn. */
async function globalDem() {
  const image = await (await fromUrl(GLOBAL_DEM)).getImage();
  const [ox, oy] = image.getOrigin();
  const [rx, ry] = image.getResolution();
  const rows = new Map();
  const row = (r) => {
    if (!rows.has(r)) rows.set(r, retried(async () => (await image.readRasters({ window: [0, r, image.getWidth(), r + 1] }))[0]));
    return rows.get(r);
  };
  const wrap = (lon) => ((((lon + 180) % 360) + 360) % 360) - 180;
  return async (lat, lon) => {
    const fx = (R * wrap(lon) * DEG - ox) / rx - 0.5;
    const fy = (R * lat * DEG - oy) / ry - 0.5;
    const c = Math.floor(fx);
    const r = Math.floor(fy);
    const s = fx - c;
    const t = fy - r;
    const [a, b] = await Promise.all([row(r), row(r + 1)]);
    const at = (line, k) => line[Math.min(line.length - 1, Math.max(0, k))] * 0.5;
    return (1 - t) * ((1 - s) * at(a, c) + s * at(a, c + 1)) + t * ((1 - s) * at(b, c) + s * at(b, c + 1));
  };
}

async function build(name, site, out, lola) {
  fs.mkdirSync(out, { recursive: true });
  console.log(`${name}:`);
  const dtm = await pdsImage(`${NAC_DTM}/${site.dir}/NAC_DTM_${site.dtm}.IMG`);
  const orthoImage = await pdsImage(`${NAC_DTM}/${site.dir}/NAC_DTM_${site.ortho}.IMG`);

  // The box: BOX_HALF_M from the site every way, within the terrain model's extent.
  const cos = Math.cos(site.lat * DEG);
  const halfLat = BOX_HALF_M / (R * DEG);
  const halfLon = halfLat / cos;
  const box = {
    latMinDeg: Math.max(site.lat - halfLat, dtm.latOf(dtm.lines - 1)),
    latMaxDeg: Math.min(site.lat + halfLat, dtm.latOf(0)),
    lonMinDeg: Math.max(site.lon - halfLon, dtm.lonOf(0)),
    lonMaxDeg: Math.min(site.lon + halfLon, dtm.lonOf(dtm.samples - 1)),
  };
  for (const key of Object.keys(box)) box[key] = Number(box[key].toFixed(5));
  const rows = Math.round(((box.latMaxDeg - box.latMinDeg) * DEG * R) / GRID_STEP_M) + 1;
  const columns = Math.round(((box.lonMaxDeg - box.lonMinDeg) * DEG * R * cos) / GRID_STEP_M) + 1;
  const latOf = (row) => box.latMaxDeg - ((box.latMaxDeg - box.latMinDeg) * row) / (rows - 1);
  const lonOf = (column) => box.lonMinDeg + ((box.lonMaxDeg - box.lonMinDeg) * column) / (columns - 1);
  console.log(
    `  box ${box.latMinDeg} to ${box.latMaxDeg} N, ${box.lonMinDeg} to ${box.lonMaxDeg} E: ` +
      `${columns} x ${rows} heights, ${GRID_STEP_M} m apart`,
  );

  /** An image's window over the box, a margin about it. */
  const windowOver = async (image) => {
    const line0 = Math.max(0, Math.floor(image.lineOf(box.latMaxDeg)) - 2);
    const line1 = Math.min(image.lines, Math.ceil(image.lineOf(box.latMinDeg)) + 3);
    const sample0 = Math.max(0, Math.floor(image.sampleOf(box.lonMinDeg)) - 2);
    const sample1 = Math.min(image.samples, Math.ceil(image.sampleOf(box.lonMaxDeg)) + 3);
    const values = await image.window(line0, line1, sample0, sample1);
    return { values, line0, sample0, width: sample1 - sample0, height: line1 - line0 };
  };

  // ---- Heights: each point the mean of the model's points within half a step of it.
  const heightsWindow = await windowOver(dtm);
  const heights = new Float64Array(rows * columns).fill(Number.NaN);
  const halfLines = GRID_STEP_M / 2 / (R * DEG) * Math.abs(dtm.lineOf(0) - dtm.lineOf(1));
  for (let row = 0; row < rows; row += 1) {
    const centreLine = dtm.lineOf(latOf(row)) - heightsWindow.line0;
    for (let column = 0; column < columns; column += 1) {
      const centreSample = dtm.sampleOf(lonOf(column)) - heightsWindow.sample0;
      let sum = 0;
      let count = 0;
      for (let l = Math.ceil(centreLine - halfLines); l <= Math.floor(centreLine + halfLines); l += 1) {
        for (let s = Math.ceil(centreSample - halfLines); s <= Math.floor(centreSample + halfLines); s += 1) {
          if (l < 0 || s < 0 || l >= heightsWindow.height || s >= heightsWindow.width) continue;
          const v = heightsWindow.values[l * heightsWindow.width + s];
          if (!Number.isNaN(v)) {
            sum += v;
            count += 1;
          }
        }
      }
      if (count > 0) heights[row * columns + column] = sum / count;
    }
  }
  // Where the model has nothing -- the edges of its strip -- LOLA's, brought to its level.
  const lolaAt = new Float64Array(rows * columns);
  await pool(rows, 8, async (row) => {
    for (let column = 0; column < columns; column += 1) lolaAt[row * columns + column] = await lola(latOf(row), lonOf(column));
  });
  let shift = 0;
  let shared = 0;
  for (let k = 0; k < heights.length; k += 1) {
    if (!Number.isNaN(heights[k])) {
      shift += heights[k] - lolaAt[k];
      shared += 1;
    }
  }
  shift /= shared;
  let filled = 0;
  for (let k = 0; k < heights.length; k += 1) {
    if (Number.isNaN(heights[k])) {
      heights[k] = lolaAt[k] + shift;
      filled += 1;
    }
  }
  console.log(`  ${((100 * filled) / heights.length).toFixed(1)}% of it from LOLA, ${shift.toFixed(1)} m to the model's level`);
  let heightMinM = Infinity;
  let heightMaxM = -Infinity;
  for (const h of heights) {
    heightMinM = Math.min(heightMinM, h);
    heightMaxM = Math.max(heightMaxM, h);
  }
  heightMinM = Math.floor(heightMinM);
  if ((heightMaxM - heightMinM) / HEIGHT_STEP_M > 65535) throw new Error('heights overflow uint16');
  const packed = new Uint16Array(rows * columns);
  for (let k = 0; k < packed.length; k += 1) packed[k] = Math.round((heights[k] - heightMinM) / HEIGHT_STEP_M);
  fs.writeFileSync(path.join(out, 'heights.bin'), Buffer.from(packed.buffer));
  console.log(`  heights ${heightMinM} to ${heightMaxM.toFixed(0)} m`);

  // ---- The orthophoto: the camera's own pixels over the box, at most ORTHO_LONG_SIDE a side,
  // grey made the colour of the Moon's own map there, transparent where it has nothing.
  const orthoWindow = await windowOver(orthoImage);
  const groundWidthM = (box.lonMaxDeg - box.lonMinDeg) * DEG * R * cos;
  const groundHeightM = (box.latMaxDeg - box.latMinDeg) * DEG * R;
  const nativeM = (Math.abs(orthoImage.latOf(0) - orthoImage.latOf(1)) * DEG * R);
  const scale = Math.min(1, ORTHO_LONG_SIDE / (Math.max(groundWidthM, groundHeightM) / nativeM));
  const width = Math.round((groundWidthM / nativeM) * scale);
  const height = Math.round((groundHeightM / nativeM) * scale);
  const valid = [];
  for (const v of orthoWindow.values) if (!Number.isNaN(v)) valid.push(v);
  valid.sort((a, b) => a - b);
  const mean = valid.reduce((sum, v) => sum + v, 0) / valid.length;
  const map = sharp(new URL('../../web/public/textures/moon.jpg', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));
  const { width: mapWidth, height: mapHeight } = await map.metadata();
  const mapPixel = (lonDeg, latDeg) => ({
    left: Math.floor(((((lonDeg + 180) % 360) + 360) % 360 / 360) * mapWidth),
    top: Math.floor(((90 - latDeg) / 180) * mapHeight),
  });
  // The map's 3 x 3 pixels about the box's middle -- a pixel is some 5 km -- averaged here:
  // sharp's stats() would describe the whole map, whatever was extracted.
  const middle = mapPixel((box.lonMinDeg + box.lonMaxDeg) / 2, (box.latMinDeg + box.latMaxDeg) / 2);
  const { data: mapData, info: mapInfo } = await map
    .extract({ left: Math.max(0, middle.left - 1), top: Math.max(0, middle.top - 1), width: 3, height: 3 })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const tint = [0, 1, 2].map((c) => {
    let sum = 0;
    for (let k = c; k < mapData.length; k += mapInfo.channels) sum += mapData[k];
    return sum / (mapData.length / mapInfo.channels);
  });
  console.log(`  orthophoto ${width} x ${height}, ${(groundWidthM / width).toFixed(2)} m a pixel; coloured rgb ${tint.map((c) => c.toFixed(0)).join(' ')}`);
  const pixels = Buffer.alloc(width * height * 4);
  // The mean of an image's pixels the photo's pixel at lat, lon covers, over that image's mean.
  const half = 0.5 / scale;
  const sample = (image, window, imageMean, lat, lon) => {
    const fl = image.lineOf(lat) - window.line0;
    const fs_ = image.sampleOf(lon) - window.sample0;
    let sum = 0;
    let count = 0;
    for (let l = Math.round(fl - half + 0.5); l <= Math.round(fl + half - 0.5); l += 1) {
      for (let s = Math.round(fs_ - half + 0.5); s <= Math.round(fs_ + half - 0.5); s += 1) {
        if (l < 0 || s < 0 || l >= window.height || s >= window.width) continue;
        const v = window.values[l * window.width + s];
        if (!Number.isNaN(v)) {
          sum += v;
          count += 1;
        }
      }
    }
    return count === 0 ? NaN : sum / count / imageMean;
  };
  for (let y = 0; y < height; y += 1) {
    const lat = box.latMaxDeg - ((box.latMaxDeg - box.latMinDeg) * (y + 0.5)) / height;
    for (let x = 0; x < width; x += 1) {
      const lon = box.lonMinDeg + ((box.lonMaxDeg - box.lonMinDeg) * (x + 0.5)) / width;
      const v = sample(orthoImage, orthoWindow, mean, lat, lon);
      const k = (y * width + x) * 4;
      if (Number.isNaN(v)) continue;
      for (let c = 0; c < 3; c += 1) pixels[k + c] = Math.max(0, Math.min(255, Math.round(v * tint[c])));
      pixels[k + 3] = 255;
    }
  }
  featherAlpha(pixels, width, height, Math.round(FEATHER_M / (groundWidthM / width)));
  await sharp(pixels, { raw: { width, height, channels: 4 } }).webp({ quality: 85, alphaQuality: 50 }).toFile(path.join(out, 'ortho.webp'));

  // ---- The ground about the box, from LOLA.
  const contextSide = Math.round((2 * CONTEXT_HALF_DEG) / CONTEXT_STEP_DEG) + 1;
  const contextLatMax = (box.latMinDeg + box.latMaxDeg) / 2 + CONTEXT_HALF_DEG;
  const contextLonMin = (box.lonMinDeg + box.lonMaxDeg) / 2 - CONTEXT_HALF_DEG;
  const context = new Int16Array(contextSide * contextSide);
  await pool(contextSide, 8, async (y) => {
    for (let x = 0; x < contextSide; x += 1) {
      context[y * contextSide + x] = Math.round(await lola(contextLatMax - y * CONTEXT_STEP_DEG, contextLonMin + x * CONTEXT_STEP_DEG));
    }
  });
  fs.writeFileSync(path.join(out, 'context.bin'), Buffer.from(context.buffer));

  const header = {
    site: name,
    ...box,
    rows,
    columns,
    heightMinM,
    heightStepM: HEIGHT_STEP_M,
    orthoWidth: width,
    orthoHeight: height,
    orthoColour: false,
    contextLatMaxDeg: contextLatMax,
    contextLonMinDeg: contextLonMin,
    contextStepDeg: CONTEXT_STEP_DEG,
    contextSide,
    sources: {
      heights: `${NAC_DTM}/${site.dir}/NAC_DTM_${site.dtm}.IMG`,
      ortho: `${NAC_DTM}/${site.dir}/NAC_DTM_${site.ortho}.IMG`,
      context: GLOBAL_DEM,
    },
  };
  fs.writeFileSync(path.join(out, 'terrain.json'), `${JSON.stringify(header, null, 2)}\n`);
  for (const file of fs.readdirSync(out)) console.log(`  ${file} ${fs.statSync(path.join(out, file)).size}`);
}

const [which, out] = process.argv.slice(2);
if (out === undefined || (which !== 'all' && SITES[which] === undefined)) {
  console.error(`usage: node build.mjs <${Object.keys(SITES).join('|')}|all> <out dir>`);
  process.exit(1);
}

for (const [name, site] of Object.entries(SITES)) {
  if (which !== 'all' && which !== name) continue;
  await build(name, site, which === "all" ? path.join(out, name) : out, await globalDem());
}
