const maxMapSide = 512;

function smoothUnit(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

/** Appendix A's normalized sampling model with the reference settings. */
export function sdfSampleFactor(x: number, y: number) {
  const qx = Math.abs(x) - 0.3 + 0.6;
  const qy = Math.abs(y) - 0.2 + 0.6;
  const distance =
    Math.min(Math.max(qx, qy), 0) +
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) -
    0.6;
  return smoothUnit(smoothUnit(1 - (distance - 0.15) / 0.8));
}

/** Preserve the reference field but limit its compression near the rim. */
export function calibratedSdfSampleFactor(x: number, y: number) {
  // The unbounded reference reverses the radial sampling direction near
  // the corners. Mixing it with identity keeps the sampling Jacobian
  // positive across the normalized square and reduces byte quantization.
  return 1 + 0.35 * (sdfSampleFactor(x, y) - 1);
}

export function encodeDisplacement(offset: number, scale: number) {
  return scale === 0 ? 128 : Math.round((0.5 + offset / scale) * 255);
}

export function createSdfMap(width: number, height: number) {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width < 2 ||
    height < 2
  )
    return null;

  const ratio = Math.min(1, maxMapSide / Math.max(width, height));
  const columns = Math.max(1, Math.round(width * ratio));
  const rows = Math.max(1, Math.round(height * ratio));
  const offsets = new Float32Array(columns * rows * 2);
  let peak = 0;
  let index = 0;
  for (let row = 0; row < rows; row++) {
    const y = (row + 0.5) / rows - 0.5;
    for (let column = 0; column < columns; column++) {
      const x = (column + 0.5) / columns - 0.5;
      const shift = calibratedSdfSampleFactor(x, y) - 1;
      const dx = x * shift * width;
      const dy = y * shift * height;
      offsets[index++] = dx;
      offsets[index++] = dy;
      peak = Math.max(peak, Math.abs(dx), Math.abs(dy));
    }
  }

  // SVG samples source coordinates at scale * (channel - 0.5).
  // Keeping scale at twice the peak fits both signs in the full byte range.
  const scale = 2 * peak;
  const pixels = new Uint8ClampedArray(columns * rows * 4);
  for (
    let offset = 0, pixel = 0;
    offset < offsets.length;
    offset += 2, pixel += 4
  ) {
    pixels[pixel] = encodeDisplacement(offsets[offset], scale);
    pixels[pixel + 1] = encodeDisplacement(offsets[offset + 1], scale);
    pixels[pixel + 3] = 255;
  }
  return { columns, rows, pixels, scale };
}
