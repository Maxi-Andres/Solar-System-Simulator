// Builds the ground about Spirit, Opportunity and InSight from the HiRISE team's terrain models
// (SOURCE.md), as moon-terrain/build.mjs does on the Moon: a grid of heights and an orthophoto
// over a box about each, and the ground about the box from the global MOLA-HRSC blend.
//
// The terrain models are read from the HiRISE archive a block at a time. Their orthophotos are
// JPEG 2000, which Node cannot read: each is downloaded whole into a folder of its own and
// decoded first by jp2raw.py into <name>.raw beside it.
//
// usage: node hirise.mjs <site|all> <orthophoto dir> <out dir>    site: spirit | opportunity | insight
//   writes, as build.mjs does, heights.bin, ortho.webp, context.bin and terrain.json
//
// Every file is equirectangular on Mars, east longitudes 0-360, as its PDS label gives it.
import fs from 'node:fs';
import path from 'node:path';

import { fromUrl } from 'geotiff';
import sharp from 'sharp';

import { featherAlpha } from '../moon-terrain/feather.mjs';

const R = 3396190;
const DEG = Math.PI / 180;
const HIRISE_DTM = 'https://hirise.lpl.arizona.edu/PDS/DTM';
/** Mars's elevation the world over, 200 m a pixel: MOLA, and HRSC where it has some. */
const GLOBAL_DEM =
  'https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Mars/HRSC_MOLA_Blend/Mars_HRSC_MOLA_BlendDEM_Global_200mp_v2.tif';

/** How far the box reaches from the site every way, metres, where the terrain model has some. */
const BOX_HALF_M = 2500;
/** Metres between the grid's points. */
const GRID_STEP_M = 10;
/** The orthophoto's longer side at most, pixels. */
const ORTHO_LONG_SIDE = 4096;
/** How far in from where the camera's pixels end the photo fades to the map beneath. */
const FEATHER_M = 150;
const HEIGHT_STEP_M = 0.1;
const CONTEXT_HALF_DEG = 1.25;
const CONTEXT_STEP_DEG = 0.01;

/**
 * Each site: where the hardware is (web/src/core/landingSites.ts, tools/src/catalog.ts), the
 * terrain model's folder and product, and the orthophoto of the pair drawn.
 */
const SITES = {
  // Spirit at Troy, beside Home Plate in the Columbia Hills.
  spirit: {
    lat: -14.6076,
    lon: 175.529,
    dir: 'PSP/ORB_001500_001599/PSP_001513_1655_PSP_001777_1650',
    dtm: 'DTEEC_001513_1655_001777_1650_U01',
    ortho: 'PSP_001513_1655_RED_C_01_ORTHO',
  },
  // Opportunity where it stopped, in Perseverance Valley on Endeavour crater's western rim.
  opportunity: {
    lat: -2.3344,
    lon: 354.651,
    dir: 'ESP/ORB_018700_018799/ESP_018701_1775_ESP_018846_1775',
    dtm: 'DTEEC_018701_1775_018846_1775_U01',
    ortho: 'ESP_018701_1775_RED_C_01_ORTHO',
  },
  // InSight on Elysium Planitia; the pair was taken in 2014 to choose its landing site.
  insight: {
    lat: 4.502384,
    lon: 135.623447,
    dir: 'ESP/ORB_037200_037299/ESP_037262_1845_ESP_036761_1845',
    dtm: 'DTEEC_037262_1845_036761_1845_U01',
    ortho: 'ESP_037262_1845_RED_C_01_ORTHO',
  },
};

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

/** A PDS3 label's map: its size, and its lines' and samples' latitudes and longitudes. */
function pdsMap(label, name) {
  const value = (key) => {
    const match = label.match(new RegExp(`^\\s*${key}\\s*=\\s*"?([^"\\r\\n<]+)`, 'm'));
    if (match === null) throw new Error(`${name}: no ${key} in its label`);
    return match[1].trim();
  };
  const number = (key) => Number.parseFloat(value(key));
  const resolution = number('MAP_RESOLUTION'); // pixels a degree
  const centreLat = number('CENTER_LATITUDE');
  const centreLon = number('CENTER_LONGITUDE');
  const lineOffset = number('LINE_PROJECTION_OFFSET');
  const sampleOffset = number('SAMPLE_PROJECTION_OFFSET');
  return {
    value,
    number,
    lines: number('LINES'),
    samples: number('LINE_SAMPLES'),
    latOf: (line) => (lineOffset - line) / resolution,
    lonOf: (sample) => centreLon + (sample - sampleOffset) / (resolution * Math.cos(centreLat * DEG)),
    lineOf: (lat) => lineOffset - lat * resolution,
    sampleOf: (lon) => sampleOffset + (lon - centreLon) * resolution * Math.cos(centreLat * DEG),
  };
}

/** A HiRISE terrain model on the archive: heights, metres, NaN where it has nothing. */
async function remoteDtm(url) {
  const label = (await bytes(url, 0, 40000)).toString('latin1');
  const map = pdsMap(label, url);
  if (map.value('SAMPLE_TYPE') !== 'PC_REAL' || map.number('SAMPLE_BITS') !== 32) throw new Error(`${url}: not 32-bit floats`);
  const start = (map.number('\\^IMAGE') - 1) * map.number('RECORD_BYTES');
  return {
    ...map,
    /** Lines line0..line1-1, samples sample0..sample1-1, read as whole lines a block at a time. */
    async window(line0, line1, sample0, sample1) {
      const width = sample1 - sample0;
      const out = new Float32Array((line1 - line0) * width);
      const lineBytes = map.samples * 4;
      const blockLines = Math.max(1, Math.floor(BLOCK_BYTES / lineBytes));
      for (let first = line0; first < line1; first += blockLines) {
        const last = Math.min(line1, first + blockLines);
        const buffer = await bytes(url, start + first * lineBytes, start + last * lineBytes - 1);
        for (let line = first; line < last; line += 1) {
          const base = (line - first) * map.samples + sample0;
          for (let s = 0; s < width; s += 1) {
            const v = buffer.readFloatLE((base + s) * 4);
            out[(line - line0) * width + s] = v < -1e30 ? Number.NaN : v;
          }
        }
      }
      return out;
    },
  };
}

/** An orthophoto decoded by jp2raw.py: 8-bit grey, NaN where it is 0, the camera's nothing. */
function localOrtho(dir, name) {
  const map = pdsMap(fs.readFileSync(path.join(dir, `${name}.LBL`), 'latin1'), name);
  const file = path.join(dir, `${name}.raw`);
  if (fs.statSync(file).size !== map.lines * map.samples) throw new Error(`${file}: not ${map.samples} x ${map.lines}`);
  return {
    ...map,
    async window(line0, line1, sample0, sample1) {
      const width = sample1 - sample0;
      const out = new Float32Array((line1 - line0) * width);
      const fd = fs.openSync(file, 'r');
      const buffer = Buffer.alloc(width);
      for (let line = line0; line < line1; line += 1) {
        fs.readSync(fd, buffer, 0, width, line * map.samples + sample0);
        for (let s = 0; s < width; s += 1) out[(line - line0) * width + s] = buffer[s] === 0 ? Number.NaN : buffer[s];
      }
      fs.closeSync(fd);
      return out;
    },
  };
}

/**
 * The global blend over a square about a place, read in one window: heights between its four
 * nearest points, and the mean of its points within a context step of a place.
 */
async function globalDem(latMid, lonMid) {
  const image = await (await fromUrl(GLOBAL_DEM)).getImage();
  const [ox, oy] = image.getOrigin();
  const [rx, ry] = image.getResolution();
  const geographic = image.getGeoKeys().GTModelTypeGeoKey === 2;
  const scale = geographic ? 1 : R * DEG;
  const wrap = (lon) => ((((lon + 180) % 360) + 360) % 360) - 180;
  const columnOf = (lon) => (scale * wrap(lon) - ox) / rx;
  const rowOf = (lat) => (scale * lat - oy) / ry;
  // The context's square, degrees every way, and a margin for the means about its edge.
  const reach = CONTEXT_HALF_DEG + 0.05;
  const left = Math.floor(Math.min(columnOf(lonMid - reach), columnOf(lonMid + reach))) - 4;
  const right = Math.ceil(Math.max(columnOf(lonMid - reach), columnOf(lonMid + reach))) + 4;
  const top = Math.floor(Math.min(rowOf(latMid + reach), rowOf(latMid - reach))) - 4;
  const bottom = Math.ceil(Math.max(rowOf(latMid + reach), rowOf(latMid - reach))) + 4;
  if (left < 0 || right > image.getWidth()) throw new Error('the box crosses the global model’s edge');
  const width = right - left;
  const values = await retried(async () => (await image.readRasters({ window: [left, top, right, bottom] }))[0]);
  const at = (r, c) => {
    const v = values[(r - top) * width + (c - left)];
    if (!(v > -1e4 && v < 3e4)) throw new Error('the global elevation model has a hole');
    return v;
  };
  const pixelM = Math.abs(rx) * (geographic ? R * DEG : 1);
  return {
    height(lat, lon) {
      const fx = columnOf(lon) - 0.5;
      const fy = rowOf(lat) - 0.5;
      const c = Math.floor(fx);
      const r = Math.floor(fy);
      const s = fx - c;
      const t = fy - r;
      return (1 - t) * ((1 - s) * at(r, c) + s * at(r, c + 1)) + t * ((1 - s) * at(r + 1, c) + s * at(r + 1, c + 1));
    },
    mean(lat, lon) {
      const halfRows = (CONTEXT_STEP_DEG * R * DEG) / 2 / pixelM;
      const halfColumns = halfRows / Math.cos(lat * DEG);
      const fx = columnOf(lon) - 0.5;
      const fy = rowOf(lat) - 0.5;
      let sum = 0;
      let count = 0;
      for (let r = Math.ceil(fy - halfRows); r <= Math.floor(fy + halfRows); r += 1) {
        for (let c = Math.ceil(fx - halfColumns); c <= Math.floor(fx + halfColumns); c += 1) {
          sum += at(r, c);
          count += 1;
        }
      }
      return sum / count;
    },
  };
}

async function build(name, site, orthoDir, out) {
  fs.mkdirSync(out, { recursive: true });
  console.log(`${name}:`);
  const dtmUrl = `${HIRISE_DTM}/${site.dir}/${site.dtm}.IMG`;
  const dtm = await remoteDtm(dtmUrl);
  const orthoImage = localOrtho(orthoDir, site.ortho);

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
  const latMid = (box.latMinDeg + box.latMaxDeg) / 2;
  const lonMid = (box.lonMinDeg + box.lonMaxDeg) / 2;
  const global = await globalDem(latMid, lonMid);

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
  const halfLines = (GRID_STEP_M / 2 / (R * DEG)) * Math.abs(dtm.lineOf(0) - dtm.lineOf(1));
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
  // Where the model has nothing -- the edges of its strip -- the global blend's, brought to its level.
  let shift = 0;
  let shared = 0;
  for (let k = 0; k < heights.length; k += 1) {
    if (!Number.isNaN(heights[k])) {
      shift += heights[k] - global.height(latOf(Math.floor(k / columns)), lonOf(k % columns));
      shared += 1;
    }
  }
  shift /= shared;
  let filled = 0;
  for (let k = 0; k < heights.length; k += 1) {
    if (Number.isNaN(heights[k])) {
      heights[k] = global.height(latOf(Math.floor(k / columns)), lonOf(k % columns)) + shift;
      filled += 1;
    }
  }
  console.log(`  ${((100 * filled) / heights.length).toFixed(1)}% of it from the global blend, ${shift.toFixed(1)} m to the model's level`);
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
  // grey made the colour of Mars's map there, transparent where it has nothing.
  const orthoWindow = await windowOver(orthoImage);
  const groundWidthM = (box.lonMaxDeg - box.lonMinDeg) * DEG * R * cos;
  const groundHeightM = (box.latMaxDeg - box.latMinDeg) * DEG * R;
  const nativeM = Math.abs(orthoImage.latOf(0) - orthoImage.latOf(1)) * DEG * R;
  const scale = Math.min(1, ORTHO_LONG_SIDE / (Math.max(groundWidthM, groundHeightM) / nativeM));
  const width = Math.round((groundWidthM / nativeM) * scale);
  const height = Math.round((groundHeightM / nativeM) * scale);
  let mean = 0;
  let validCount = 0;
  for (const v of orthoWindow.values) {
    if (!Number.isNaN(v)) {
      mean += v;
      validCount += 1;
    }
  }
  mean /= validCount;
  // The map the app draws Mars with (mars-photometric.jpg, Viking's, web/src/scene/drawnTexture.ts),
  // its 5 x 5 pixels about the box's middle -- a pixel is some 15 km -- averaged, so the photo
  // meets the map it fades into: coloured with another map's mean, the box stood out from the
  // plain about it.
  const mapFile = new URL('../../web/public/textures/mars-photometric.jpg', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
  const { width: mapWidth, height: mapHeight } = await sharp(mapFile).metadata();
  const { data: mapData, info: mapInfo } = await sharp(mapFile)
    .extract({
      left: Math.floor(((((lonMid + 180) % 360) + 360) % 360 / 360) * mapWidth) - 2,
      top: Math.floor(((90 - latMid) / 180) * mapHeight) - 2,
      width: 5,
      height: 5,
    })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const tint = [0, 1, 2].map((c) => {
    let sum = 0;
    for (let k = c; k < mapData.length; k += mapInfo.channels) sum += mapData[k];
    return sum / (mapData.length / mapInfo.channels);
  });
  console.log(`  orthophoto ${width} x ${height}, ${(groundWidthM / width).toFixed(2)} m a pixel; coloured rgb ${tint.map((c) => c.toFixed(0)).join(' ')}`);
  const pixels = Buffer.alloc(width * height * 4);
  const half = 0.5 / scale;
  for (let y = 0; y < height; y += 1) {
    const lat = box.latMaxDeg - ((box.latMaxDeg - box.latMinDeg) * (y + 0.5)) / height;
    const fl = orthoImage.lineOf(lat) - orthoWindow.line0;
    for (let x = 0; x < width; x += 1) {
      const lon = box.lonMinDeg + ((box.lonMaxDeg - box.lonMinDeg) * (x + 0.5)) / width;
      const fs_ = orthoImage.sampleOf(lon) - orthoWindow.sample0;
      let sum = 0;
      let count = 0;
      for (let l = Math.round(fl - half + 0.5); l <= Math.round(fl + half - 0.5); l += 1) {
        for (let s = Math.round(fs_ - half + 0.5); s <= Math.round(fs_ + half - 0.5); s += 1) {
          if (l < 0 || s < 0 || l >= orthoWindow.height || s >= orthoWindow.width) continue;
          const v = orthoWindow.values[l * orthoWindow.width + s];
          if (!Number.isNaN(v)) {
            sum += v;
            count += 1;
          }
        }
      }
      if (count === 0) continue;
      const v = sum / count / mean;
      const k = (y * width + x) * 4;
      // Where the brightest channel would pass 255, all three are scaled down together: clipped
      // one at a time, a bright crater rim lost its red first and turned yellow-green.
      const over = Math.max(1, (v * Math.max(...tint)) / 255);
      for (let c = 0; c < 3; c += 1) pixels[k + c] = Math.max(0, Math.round((v * tint[c]) / over));
      pixels[k + 3] = 255;
    }
  }
  featherAlpha(pixels, width, height, Math.round(FEATHER_M / (groundWidthM / width)));
  await sharp(pixels, { raw: { width, height, channels: 4 } }).webp({ quality: 85, alphaQuality: 50 }).toFile(path.join(out, 'ortho.webp'));

  // ---- The ground about the box, from the global blend: each point the mean of its 200 m
  // pixels about it, as build.mjs's.
  const contextSide = Math.round((2 * CONTEXT_HALF_DEG) / CONTEXT_STEP_DEG) + 1;
  const contextLatMax = latMid + CONTEXT_HALF_DEG;
  const contextLonMin = lonMid - CONTEXT_HALF_DEG;
  const context = new Int16Array(contextSide * contextSide);
  for (let y = 0; y < contextSide; y += 1) {
    for (let x = 0; x < contextSide; x += 1) {
      context[y * contextSide + x] = Math.round(global.mean(contextLatMax - y * CONTEXT_STEP_DEG, contextLonMin + x * CONTEXT_STEP_DEG));
    }
  }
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
      heights: dtmUrl,
      ortho: `${HIRISE_DTM}/${site.dir}/${site.ortho}.JP2`,
      context: GLOBAL_DEM,
    },
  };
  fs.writeFileSync(path.join(out, 'terrain.json'), `${JSON.stringify(header, null, 2)}\n`);
  for (const file of fs.readdirSync(out)) console.log(`  ${file} ${fs.statSync(path.join(out, file)).size}`);
}

const [which, orthoDir, out] = process.argv.slice(2);
if (out === undefined || (which !== 'all' && SITES[which] === undefined)) {
  console.error(`usage: node hirise.mjs <${Object.keys(SITES).join('|')}|all> <orthophoto dir> <out dir>`);
  process.exit(1);
}

for (const [name, site] of Object.entries(SITES)) {
  if (which !== 'all' && which !== name) continue;
  await build(name, site, orthoDir, which === 'all' ? path.join(out, name) : out);
}
