// Softens the edge of an orthophoto where the camera's pixels end inside the box: an NAC
// strip runs on the slant, and cut square its edge crossed the ground as a straight line,
// sharp against the global map the app draws where the photo is empty (Apollo 15's, along
// Hadley Rille). Each pixel's alpha falls from full, `featherPx` from the nearest empty pixel,
// to none at it. The box's own edges are not empty and stay opaque: the app fades the
// photo into the map over its last kilometre there itself.

/** Three passes of a box blur of radius r, edges held: near enough a Gaussian of sigma ~r. */
function blur(values, width, height, r) {
  const tmp = new Float32Array(values.length);
  const pass = (src, dst, n, count, stride, step) => {
    for (let line = 0; line < count; line += 1) {
      const base = line * stride;
      const at = (i) => src[base + Math.min(n - 1, Math.max(0, i)) * step];
      let sum = 0;
      for (let i = -r; i <= r; i += 1) sum += at(i);
      for (let i = 0; i < n; i += 1) {
        dst[base + i * step] = sum / (2 * r + 1);
        sum += at(i + r + 1) - at(i - r);
      }
    }
  };
  let a = values;
  for (let k = 0; k < 3; k += 1) {
    pass(a, tmp, width, height, width, 1);
    const out = new Float32Array(values.length);
    pass(tmp, out, height, width, 1, width);
    a = out;
  }
  return a;
}

/** Fades `pixels` (RGBA, 8 bits) toward its empty pixels, in place. */
export function featherAlpha(pixels, width, height, featherPx) {
  const n = width * height;
  const mask = new Float32Array(n);
  let empty = 0;
  // Empty is under half: a WebP's lossy alpha leaves a few levels where there was none.
  for (let i = 0; i < n; i += 1) {
    const full = pixels[i * 4 + 3] >= 128;
    mask[i] = full ? 1 : 0;
    if (!full) empty += 1;
  }
  if (empty === 0) return 0;
  // The blurred mask is a half at an empty pixel's edge and rises to one three radii in.
  const r = Math.max(1, Math.round(featherPx / 3));
  const soft = blur(mask, width, height, r);
  for (let i = 0; i < n; i += 1) {
    const a = Math.max(0, Math.min(1, 2 * soft[i] - 1));
    pixels[i * 4 + 3] = Math.min(pixels[i * 4 + 3], Math.round(a * 255));
  }
  return empty;
}
