import { expect, it } from "vitest";
import {
  calibratedSdfSampleFactor,
  createSdfMap,
  encodeDisplacement,
  sdfSampleFactor,
} from "../packages/prismode-ui/src/sdf-map";

it("leaves the center neutral and bends both signs symmetrically", () => {
  expect(sdfSampleFactor(0, 0)).toBe(1);
  expect(sdfSampleFactor(0.4, 0.4)).toBeCloseTo(0.73251685, 7);
  expect(sdfSampleFactor(0.4, 0.4)).toBe(sdfSampleFactor(-0.4, -0.4));

  const width = 121;
  const height = 81;
  const { pixels, scale } = createSdfMap(width, height)!;
  const pixel = (col: number, row: number) => 4 * (row * width + col);
  expect(pixels.slice(pixel(60, 40), pixel(60, 40) + 4)).toEqual(
    new Uint8ClampedArray([128, 128, 0, 255]),
  );
  expect(scale).toBeGreaterThan(0);
  expect(pixels[pixel(0, 0)]).toBe(255);
  expect(pixels[pixel(width - 1, height - 1)]).toBe(0);

  const x = 10.5 / width - 0.5;
  const y = 10.5 / height - 0.5;
  const expected = calibratedSdfSampleFactor(x, y) - 1;
  const svgOffset = (byte: number) => (byte / 255 - 0.5) * scale;
  expect(
    Math.abs(svgOffset(pixels[pixel(10, 10)]) - x * expected * width),
  ).toBeLessThanOrEqual(scale / 510);
  expect(
    Math.abs(svgOffset(pixels[pixel(10, 10) + 1]) - y * expected * height),
  ).toBeLessThanOrEqual(scale / 510);
});

it("keeps radial sampling forward through the entire normalized field", () => {
  expect(sdfSampleFactor(0.5, 0.5) * 0.5).toBeLessThan(
    sdfSampleFactor(0.4, 0.4) * 0.4,
  );
  expect(calibratedSdfSampleFactor(0, 0)).toBe(1);
  let minimumSlope = Infinity;
  for (let angle = 0; angle <= Math.PI / 2; angle += Math.PI / 180) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const edge = 0.5 / Math.max(dx, dy);
    let previous = 0;
    for (let step = 1; step <= 256; step++) {
      const radius = (edge * step) / 256;
      const mapped =
        radius * calibratedSdfSampleFactor(radius * dx, radius * dy);
      minimumSlope = Math.min(minimumSlope, ((mapped - previous) * 256) / edge);
      previous = mapped;
    }
  }
  expect(minimumSlope).toBeGreaterThan(0.05);
  expect(createSdfMap(256, 256)!.scale / 255).toBeLessThan(0.25);
});

it("uses a finite neutral channel at zero scale and bounds the raster", () => {
  expect(encodeDisplacement(0, 0)).toBe(128);
  expect(encodeDisplacement(0, 40)).toBe(128);
  expect(encodeDisplacement(-20, 40)).toBe(0);
  expect(encodeDisplacement(20, 40)).toBe(255);
  expect(createSdfMap(0, 300)).toBeNull();
  expect(createSdfMap(200, 1)).toBeNull();
  expect(createSdfMap(Infinity, 20)).toBeNull();
  const map = createSdfMap(6000, 3000)!;
  expect(map).toMatchObject({ columns: 512, rows: 256 });
  expect(map.pixels.length).toBe(512 * 256 * 4);
  expect(map.scale).toBeGreaterThan(512);
  expect(createSdfMap(2, 2)?.pixels.length).toBe(16);
});
