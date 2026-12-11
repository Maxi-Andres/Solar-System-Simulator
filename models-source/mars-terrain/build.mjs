// Builds the ground about a rover on Mars from USGS's mosaics of HiRISE (SOURCE.md): a grid of
// heights and an orthophoto over the box the rover has driven through, read straight from the
// mosaics on USGS's server, a row at a time, without downloading them whole.
//
// usage: node build.mjs <site> <out dir>      site: gale | jezero
//   writes heights.bin  the heights, uint16 little-endian, rows north to south, columns west to
//                       east, each (metres - heightMinM) / HEIGHT_STEP_M
//          ortho.webp   the orthophoto over the same box, north at the top
//          context.bin  the heights about it, CONTEXT_HALF_DEG every way from the box's middle,
//                       every CONTEXT_STEP_DEG, int16 metres, rows north to south: coarser, from
//                       the global MOLA-HRSC blend, for the ground the box sits in
//          terrain.json the box, the grids' sizes, heightMinM and the sources
//   PARTS=heights,ortho,context (the default) chooses which are built; the others are kept.
//
// Both mosaics are equirectangular on the Mars 2000 sphere, 3,396,190 m, centred on longitude 0:
// x = R * longitude, y = R * latitude, radians -- so a degree of longitude is as many pixels at
// every latitude, and a ground metre east is 1 / cos(latitude) of them.
import fs from 'node:fs';
import path from 'node:path';

import { fromUrl } from 'geotiff';
import sharp from 'sharp';

const R = 3396190;
const DEG = Math.PI / 180;
const S3 = 'https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic';

/** Metres between the grid's points, north-south and east-west. */
const GRID_STEP_M = 20;
/** The orthophoto's longer side, pixels. */
const ORTHO_LONG_SIDE = 4096;
/** The heights' unit in heights.bin, metres. */
const HEIGHT_STEP_M = 0.1;
/** The ground about the box: how far it reaches from the box's middle, and its step, degrees. */
const CONTEXT_HALF_DEG = 1.25;
const CONTEXT_STEP_DEG = 0.01;
/** Mars's elevation the world over, 200 m a pixel: MOLA, and HRSC where it has some. */
const GLOBAL_DEM = `${S3}/Mars/HRSC_MOLA_Blend/Mars_HRSC_MOLA_BlendDEM_Global_200mp_v2.tif`;

const SITES = {
  // Curiosity's traverse, -4.826 to -4.589 N and 137.353 to 137.449 E by December 2026, with
  // the colour mosaic's whole width about it, 137.327 to 137.478 E, and as far south as it goes,
  // 2.7 km past the rover, the way up Mount Sharp it is driving.
  gale: {
    dem: `${S3}/Mars/MSL/MSL_Gale_DEM_Mosaic_1m_v3.tif`,
    ortho: `${S3}/Mars/MSL/MSL_Gale_HiRISE-LRGB_78quads_sharp_cog.tif`,
    colour: true,
    latMinDeg: -4.875,
    latMaxDeg: -4.556,
    lonMinDeg: 137.327,
    lonMaxDeg: 137.478,
  },
  // Perseverance's and Ingenuity's, 18.420 to 18.500 N and 77.218 to 77.463 E, with a kilometre
  // or two about them.
  jezero: {
    // Where HiRISE's mosaics have nothing -- west of 77.2229 E, and a wedge east of it -- CTX's
    // fill in: 20 m heights and a 6 m image, made for the same landing and tied to the same MOLA.
    dem: `${S3}/mars2020_trn/HiRISE/JEZ_hirise_soc_006_DTM_MOLAtopography_DeltaGeoid_1m_Eqc_latTs0_lon0_blend40.tif`,
    demFill: `${S3}/mars2020_trn/CTX/JEZ_ctx_B_soc_008_DTM_MOLAtopography_DeltaGeoid_20m_Eqc_latTs0_lon0.tif`,
    ortho: `${S3}/mars2020_trn/HiRISE/JEZ_hirise_soc_006_orthoMosaic_25cm_Eqc_latTs0_lon0_first.tif`,
    orthoFill: `${S3}/mars2020_trn/CTX/JEZ_ctx_B_soc_008_orthoMosaic_6m_Eqc_latTs0_lon0.tif`,
    colour: false,
    latMinDeg: 18.395,
    latMaxDeg: 18.53,
    lonMinDeg: 77.19,
    lonMaxDeg: 77.49,
  },
};

const [siteName, out] = process.argv.slice(2);
const site = SITES[siteName];
if (site === undefined || out === undefined) {
  console.error('usage: node build.mjs <gale|jezero> <out dir>');
  process.exit(1);
}
fs.mkdirSync(out, { recursive: true });
const PARTS = new Set((process.env.PARTS ?? 'heights,ortho,context').split(','));
const headerFile = path.join(out, 'terrain.json');
const header = fs.existsSync(headerFile) ? JSON.parse(fs.readFileSync(headerFile, 'utf8')) : {};

/** Runs `task` over 0..count-1, `limit` at a time. */
async function pool(count, limit, task) {
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < count) {
      const i = next++;
      await task(i);
      done += 1;
      if (done % 200 === 0) console.log(`  ${done}/${count}`);
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
}

/** Whether an image is laid out in degrees, not in metres of the equirectangular projection. */
const geographic = (image) => image.getGeoKeys().GTModelTypeGeoKey === 2;

/** Where a longitude and latitude fall on an image, in its pixels (fractional). */
function pixelOf(image, lonDeg, latDeg) {
  const [ox, oy] = image.getOrigin();
  const [rx, ry] = image.getResolution();
  const scale = geographic(image) ? 1 : R * DEG;
  return { column: (scale * lonDeg - ox) / rx, row: (scale * latDeg - oy) / ry };
}

/** An image's pixel, metres along the equator. */
const pixelMetres = (image) => Math.abs(image.getResolution()[0]) * (geographic(image) ? R * DEG : 1);

const latMid = ((site.latMinDeg + site.latMaxDeg) / 2) * DEG;
const rows = Math.round(((site.latMaxDeg - site.latMinDeg) * DEG * R) / GRID_STEP_M) + 1;
const columns = Math.round(((site.lonMaxDeg - site.lonMinDeg) * DEG * R * Math.cos(latMid)) / GRID_STEP_M) + 1;
const latOf = (row) => site.latMaxDeg - ((site.latMaxDeg - site.latMinDeg) * row) / (rows - 1);
const lonOf = (column) => site.lonMinDeg + ((site.lonMaxDeg - site.lonMinDeg) * column) / (columns - 1);

/**
 * One of the mosaics, sampled on an nx-by-ny grid of longitudes xLon(x) and latitudes yLat(y):
 * each point the mean of the mosaic over the `footprintM` square about it, or, where the mosaic's
 * pixels are that big or bigger, read between its four nearest. NaN where it has nothing.
 */
async function sampleGrid(url, nx, ny, xLon, yLat, footprintM, valid) {
  const image = await (await fromUrl(url)).getImage();
  const pixelM = pixelMetres(image);
  const cos = Math.cos(latMid);
  const columnOf = (x) => pixelOf(image, xLon(x), 0).column;
  const x0 = Math.max(0, Math.floor(Math.min(columnOf(0), columnOf(nx - 1)) - footprintM / pixelM / cos) - 1);
  const x1 = Math.min(image.getWidth(), Math.ceil(Math.max(columnOf(0), columnOf(nx - 1)) + footprintM / pixelM / cos) + 2);
  // USGS's server drops a request now and then under a dozen at once: each is tried five times.
  const read = async (r) => {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return (await image.readRasters({ window: [x0, r, x1, r + 1] }))[0];
      } catch (error) {
        if (attempt === 5) throw error;
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
      }
    }
  };
  const grid = new Float64Array(nx * ny).fill(Number.NaN);
  if (pixelM < footprintM) {
    const half = footprintM / 2 / cos / pixelM;
    const samples = Math.min(4, Math.ceil(footprintM / pixelM));
    await pool(ny, 12, async (y) => {
      const sums = new Float64Array(nx);
      const counts = new Uint32Array(nx);
      for (let k = 0; k < samples; k += 1) {
        const lat = yLat(y) + ((k + 0.5) / samples - 0.5) * (footprintM / R / DEG);
        const r = Math.floor(pixelOf(image, 0, lat).row);
        if (r < 0 || r >= image.getHeight()) continue;
        const values = await read(r);
        for (let x = 0; x < nx; x += 1) {
          const centre = columnOf(x) - x0;
          const from = Math.max(0, Math.ceil(centre - half));
          const to = Math.min(values.length - 1, Math.floor(centre + half));
          for (let i = from; i <= to; i += 1) {
            if (valid(values[i])) {
              sums[x] += values[i];
              counts[x] += 1;
            }
          }
        }
      }
      for (let x = 0; x < nx; x += 1) if (counts[x] > 0) grid[y * nx + x] = sums[x] / counts[x];
    });
  } else {
    const rowsRead = new Map();
    const row = (r) => {
      if (!rowsRead.has(r)) rowsRead.set(r, read(r));
      return rowsRead.get(r);
    };
    await pool(ny, 12, async (y) => {
      const f = pixelOf(image, 0, yLat(y)).row - 0.5;
      const r0 = Math.floor(f);
      if (r0 < 0 || r0 + 1 >= image.getHeight()) return;
      const t = f - r0;
      const [a, b] = await Promise.all([row(r0), row(r0 + 1)]);
      for (let x = 0; x < nx; x += 1) {
        const g = columnOf(x) - x0 - 0.5;
        const c = Math.floor(g);
        if (c < 0 || c + 1 >= a.length) continue;
        const s = g - c;
        let sum = 0;
        let weight = 0;
        for (const [v, w] of [[a[c], (1 - s) * (1 - t)], [a[c + 1], s * (1 - t)], [b[c], (1 - s) * t], [b[c + 1], s * t]]) {
          if (valid(v)) {
            sum += v * w;
            weight += w;
          }
        }
        if (weight > 0.5) grid[y * nx + x] = sum / weight;
      }
    });
  }
  return grid;
}

/**
 * `primary`'s points, and `fill`'s where it has none -- put on its scale by the straight line
 * that best takes `fill` to `primary` where both have a value (`withGain`), or by their mean
 * difference alone. The two are each other's neighbours at the seam, as near as that makes them.
 */
function combine(primary, fill, withGain) {
  let n = 0;
  let sa = 0;
  let sb = 0;
  let sab = 0;
  let sbb = 0;
  for (let k = 0; k < primary.length; k += 1) {
    const a = primary[k];
    const b = fill[k];
    if (Number.isNaN(a) || Number.isNaN(b)) continue;
    n += 1;
    sa += a;
    sb += b;
    sab += a * b;
    sbb += b * b;
  }
  const gain = withGain && n > 1 ? (n * sab - sa * sb) / (n * sbb - sb * sb) : 1;
  const offset = n > 0 ? (sa - gain * sb) / n : 0;
  console.log(`  filled from the second source: x ${gain.toFixed(3)} + ${offset.toFixed(2)}, over ${n} shared points`);
  const out = primary.slice();
  for (let k = 0; k < out.length; k += 1) {
    if (Number.isNaN(out[k]) && !Number.isNaN(fill[k])) out[k] = gain * fill[k] + offset;
  }
  return out;
}

/**
 * The colour mosaic is grey where HiRISE took no colour, in strips between its colour ones.
 * There each pixel keeps its brightness and takes the colour of the colour about it: the colour
 * pixels' own hue, per channel over their brightness, on a grid 32 pixels a cell, spread into
 * the cells with none by their neighbours' mean, and read between the cells.
 */
function colourTheGrey(pixels, width, height) {
  const CELL = 32;
  const gw = Math.ceil(width / CELL);
  const gh = Math.ceil(height / CELL);
  const sums = new Float64Array(gw * gh * 3);
  const counts = new Uint32Array(gw * gh);
  const isGrey = (k) => {
    const r = pixels[k * 3];
    const g = pixels[k * 3 + 1];
    const b = pixels[k * 3 + 2];
    return Math.max(r, g, b) - Math.min(r, g, b) <= 3;
  };
  const luma = (k) => (pixels[k * 3] + pixels[k * 3 + 1] + pixels[k * 3 + 2]) / 3;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const k = y * width + x;
      const l = luma(k);
      if (isGrey(k) || l < 8) continue;
      const cell = Math.floor(y / CELL) * gw + Math.floor(x / CELL);
      for (let c = 0; c < 3; c += 1) sums[cell * 3 + c] += pixels[k * 3 + c] / l;
      counts[cell] += 1;
    }
  }
  // Half each cell's own hue and half the whole mosaic's: the dark dunes' blue spread into a
  // bright grey strip would turn it a blue no ground there has.
  const whole = [0, 1, 2].map((c) => {
    let sum = 0;
    let count = 0;
    for (let cell = 0; cell < gw * gh; cell += 1) {
      sum += sums[cell * 3 + c];
      count += counts[cell];
    }
    return sum / count;
  });
  let hue = new Float64Array(gw * gh * 3).fill(Number.NaN);
  for (let cell = 0; cell < gw * gh; cell += 1) {
    if (counts[cell] > CELL * CELL * 0.25) {
      for (let c = 0; c < 3; c += 1) hue[cell * 3 + c] = 0.5 * (sums[cell * 3 + c] / counts[cell]) + 0.5 * whole[c];
    }
  }
  for (let left = true; left; ) {
    left = false;
    const next = hue.slice();
    for (let gy = 0; gy < gh; gy += 1) {
      for (let gx = 0; gx < gw; gx += 1) {
        const cell = gy * gw + gx;
        if (!Number.isNaN(hue[cell * 3])) continue;
        const near = [[gx - 1, gy], [gx + 1, gy], [gx, gy - 1], [gx, gy + 1]]
          .filter(([x, y]) => x >= 0 && y >= 0 && x < gw && y < gh && !Number.isNaN(hue[(y * gw + x) * 3]))
          .map(([x, y]) => y * gw + x);
        if (near.length === 0) {
          left = true;
          continue;
        }
        for (let c = 0; c < 3; c += 1) next[cell * 3 + c] = near.reduce((sum, n) => sum + hue[n * 3 + c], 0) / near.length;
      }
    }
    hue = next;
  }
  let greyPixels = 0;
  for (let y = 0; y < height; y += 1) {
    const fy = Math.min(gh - 1, Math.max(0, (y + 0.5) / CELL - 0.5));
    const y0 = Math.floor(fy);
    const y1 = Math.min(gh - 1, y0 + 1);
    const ty = fy - y0;
    for (let x = 0; x < width; x += 1) {
      const k = y * width + x;
      if (!isGrey(k)) continue;
      greyPixels += 1;
      const fx = Math.min(gw - 1, Math.max(0, (x + 0.5) / CELL - 0.5));
      const x0 = Math.floor(fx);
      const x1 = Math.min(gw - 1, x0 + 1);
      const tx = fx - x0;
      const l = luma(k);
      for (let c = 0; c < 3; c += 1) {
        const h =
          (1 - ty) * ((1 - tx) * hue[(y0 * gw + x0) * 3 + c] + tx * hue[(y0 * gw + x1) * 3 + c]) +
          ty * ((1 - tx) * hue[(y1 * gw + x0) * 3 + c] + tx * hue[(y1 * gw + x1) * 3 + c]);
        pixels[k * 3 + c] = Math.max(0, Math.min(255, Math.round(l * h)));
      }
    }
  }
  console.log(`  ${((100 * greyPixels) / (width * height)).toFixed(1)}% of it grey, coloured as the colour about it`);
}

// ---- Heights, every GRID_STEP_M.
let heightMinM = header.heightMinM;
if (PARTS.has('heights')) {
console.log(`${siteName}: ${columns} x ${rows} heights, ${GRID_STEP_M} m apart`);
const validHeight = (v) => Number.isFinite(v) && v > -1e4 && v < 3e4;
let heights = await sampleGrid(site.dem, columns, rows, lonOf, latOf, GRID_STEP_M, validHeight);
if (site.demFill !== undefined) {
  heights = combine(heights, await sampleGrid(site.demFill, columns, rows, lonOf, latOf, GRID_STEP_M, validHeight), false);
}
// Points with nothing under them take their neighbours' mean, again and again until none is left.
let missing = heights.filter(Number.isNaN).length;
console.log(`  ${missing} points with no elevation under them`);
while (missing > 0) {
  const filled = heights.slice();
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const k = row * columns + column;
      if (!Number.isNaN(heights[k])) continue;
      let sum = 0;
      let count = 0;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const r = row + dr;
        const c = column + dc;
        if (r < 0 || r >= rows || c < 0 || c >= columns) continue;
        const v = heights[r * columns + c];
        if (!Number.isNaN(v)) {
          sum += v;
          count += 1;
        }
      }
      if (count > 0) filled[k] = sum / count;
    }
  }
  heights = filled;
  missing = heights.filter(Number.isNaN).length;
}
heightMinM = Infinity;
let heightMaxM = -Infinity;
for (const h of heights) {
  heightMinM = Math.min(heightMinM, h);
  heightMaxM = Math.max(heightMaxM, h);
}
heightMinM = Math.floor(heightMinM);
if ((heightMaxM - heightMinM) / HEIGHT_STEP_M > 65535) throw new Error('heights overflow uint16');
const packed = new Uint16Array(rows * columns);
for (let k = 0; k < packed.length; k += 1) {
  packed[k] = Math.round((heights[k] - heightMinM) / HEIGHT_STEP_M);
}
fs.writeFileSync(path.join(out, 'heights.bin'), Buffer.from(packed.buffer));
console.log(`  heights ${heightMinM.toFixed(0)} to ${heightMaxM.toFixed(0)} m`);
}

// ---- The orthophoto, its longer side ORTHO_LONG_SIDE pixels, its pixels as square on the ground
// as the box allows.
if (PARTS.has('ortho')) {
const groundWidthM = (site.lonMaxDeg - site.lonMinDeg) * DEG * R * Math.cos(latMid);
const groundHeightM = (site.latMaxDeg - site.latMinDeg) * DEG * R;
const width = Math.round(groundWidthM >= groundHeightM ? ORTHO_LONG_SIDE : (ORTHO_LONG_SIDE * groundWidthM) / groundHeightM);
const height = Math.round(groundWidthM >= groundHeightM ? (ORTHO_LONG_SIDE * groundHeightM) / groundWidthM : ORTHO_LONG_SIDE);
const orthoPixelM = groundWidthM / width;
console.log(`  orthophoto ${width} x ${height}, ${orthoPixelM.toFixed(2)} m a pixel`);
const pixelLon = (x) => site.lonMinDeg + ((site.lonMaxDeg - site.lonMinDeg) * (x + 0.5)) / width;
const pixelLat = (y) => site.latMaxDeg - ((site.latMaxDeg - site.latMinDeg) * (y + 0.5)) / height;
let pixels;
if (site.colour) {
  // Tiled, with its own reduced copies: the finest of them coarser than half our pixel is read,
  // its JPEG's YCbCr turned to RGB.
  const tiff = await fromUrl(site.ortho);
  const full = await tiff.getImage(0);
  let image = full;
  for (let i = 1; i < (await tiff.getImageCount()); i += 1) {
    const candidate = await tiff.getImage(i);
    if (candidate.fileDirectory.NewSubfileType !== 1 || candidate.getSamplesPerPixel() !== 3) continue;
    const pixelM = Math.abs(candidate.getResolution(full)[0]);
    if (pixelM <= orthoPixelM / 2 && pixelM > Math.abs(image.getResolution(full)[0])) image = candidate;
  }
  const [ox, oy] = full.getOrigin();
  const [rx, ry] = image.getResolution(full);
  const window = [
    Math.round((R * site.lonMinDeg * DEG - ox) / rx),
    Math.round((R * site.latMaxDeg * DEG - oy) / ry),
    Math.round((R * site.lonMaxDeg * DEG - ox) / rx),
    Math.round((R * site.latMinDeg * DEG - oy) / ry),
  ];
  console.log(`  reading its copy at ${Math.abs(rx).toFixed(2)} m a pixel, window ${window.join(' ')}`);
  const raster = await image.readRGB({ window, width, height, resampleMethod: 'bilinear', interleave: true });
  pixels = Buffer.from(raster.buffer, raster.byteOffset, raster.byteLength);
  colourTheGrey(pixels, width, height);
} else {
  const validGrey = (v) => v > 0;
  let grey = await sampleGrid(site.ortho, width, height, pixelLon, pixelLat, orthoPixelM, validGrey);
  if (site.orthoFill !== undefined) {
    grey = combine(grey, await sampleGrid(site.orthoFill, width, height, pixelLon, pixelLat, orthoPixelM, validGrey), true);
  }
  // HiRISE's red band alone: given the colour of the planet's own map there (web/public/textures/
  // mars.jpg, Solar System Scope's, its left edge at 180 W), the mean of the box made that colour.
  const map = sharp(new URL('../../web/public/textures/mars.jpg', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));
  const { width: mapWidth, height: mapHeight } = await map.metadata();
  const mapPixel = (lonDeg, latDeg) => ({
    left: Math.floor((((lonDeg + 180) % 360) / 360) * mapWidth),
    top: Math.floor(((90 - latDeg) / 180) * mapHeight),
  });
  const nw = mapPixel(site.lonMinDeg, site.latMaxDeg);
  const se = mapPixel(site.lonMaxDeg, site.latMinDeg);
  const { channels } = await map
    .extract({ left: nw.left, top: nw.top, width: Math.max(1, se.left - nw.left + 1), height: Math.max(1, se.top - nw.top + 1) })
    .stats();
  const tint = channels.slice(0, 3).map((channel) => channel.mean);
  let greySum = 0;
  let greyCount = 0;
  for (const v of grey) {
    if (!Number.isNaN(v)) {
      greySum += v;
      greyCount += 1;
    }
  }
  const greyMean = greySum / greyCount;
  console.log(`  coloured as the map there: rgb ${tint.map((c) => c.toFixed(0)).join(' ')}, over a mean grey of ${greyMean.toFixed(1)}`);
  pixels = Buffer.alloc(width * height * 3);
  for (let k = 0; k < width * height; k += 1) {
    const v = Number.isNaN(grey[k]) ? 0 : grey[k] / greyMean;
    for (let c = 0; c < 3; c += 1) pixels[k * 3 + c] = Math.max(0, Math.min(255, Math.round(v * tint[c])));
  }
}
await sharp(pixels, { raw: { width, height, channels: 3 } })
  .webp({ quality: 85 })
  .toFile(path.join(out, 'ortho.webp'));
header.orthoWidth = width;
header.orthoHeight = height;
}

// ---- The ground about the box: every CONTEXT_STEP_DEG, CONTEXT_HALF_DEG every way from its middle.
const contextSide = Math.round((2 * CONTEXT_HALF_DEG) / CONTEXT_STEP_DEG) + 1;
const contextLatMax = (site.latMinDeg + site.latMaxDeg) / 2 + CONTEXT_HALF_DEG;
const contextLonMin = (site.lonMinDeg + site.lonMaxDeg) / 2 - CONTEXT_HALF_DEG;
if (PARTS.has('context')) {
  console.log(`  the ground about it: ${contextSide} x ${contextSide}, every ${CONTEXT_STEP_DEG} deg`);
  const context = await sampleGrid(
    GLOBAL_DEM,
    contextSide,
    contextSide,
    (x) => contextLonMin + x * CONTEXT_STEP_DEG,
    (y) => contextLatMax - y * CONTEXT_STEP_DEG,
    CONTEXT_STEP_DEG * DEG * R,
    (v) => v > -32768,
  );
  const packedContext = new Int16Array(contextSide * contextSide);
  for (let k = 0; k < packedContext.length; k += 1) {
    if (Number.isNaN(context[k])) throw new Error('the global elevation model has a hole');
    packedContext[k] = Math.round(context[k]);
  }
  fs.writeFileSync(path.join(out, 'context.bin'), Buffer.from(packedContext.buffer));
}

Object.assign(header, {
  site: siteName,
  latMinDeg: site.latMinDeg,
  latMaxDeg: site.latMaxDeg,
  lonMinDeg: site.lonMinDeg,
  lonMaxDeg: site.lonMaxDeg,
  rows,
  columns,
  heightMinM,
  heightStepM: HEIGHT_STEP_M,
  orthoColour: site.colour,
  contextLatMaxDeg: contextLatMax,
  contextLonMinDeg: contextLonMin,
  contextStepDeg: CONTEXT_STEP_DEG,
  contextSide,
  sources: { heights: site.dem, heightsFill: site.demFill, ortho: site.ortho, orthoFill: site.orthoFill, context: GLOBAL_DEM },
});
fs.writeFileSync(headerFile, `${JSON.stringify(header, null, 2)}\n`);
for (const file of fs.readdirSync(out)) console.log(`  ${file} ${fs.statSync(path.join(out, file)).size}`);
