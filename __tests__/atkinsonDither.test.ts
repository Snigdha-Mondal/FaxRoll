import { describe, it, expect } from "vitest";
import { atkinsonDither } from "@/lib/atkinsonDither";

function makeImageData(
  width: number,
  height: number,
  fill: (x: number, y: number) => [number, number, number, number]
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = fill(x, y);
      const idx = (y * width + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = a;
    }
  }
  return { width, height, data, colorSpace: "srgb" } as ImageData;
}

describe("atkinsonDither", () => {
  it("outputs strictly 1-bit black (0) or white (255) pixels with full alpha", () => {
    const img = makeImageData(16, 16, (x, y) => {
      const v = Math.round(((x + y) / 30) * 255);
      return [v, v, v, 255];
    });
    const out = atkinsonDither(img);
    for (let i = 0; i < out.width * out.height; i++) {
      const r = out.data[i * 4];
      const g = out.data[i * 4 + 1];
      const b = out.data[i * 4 + 2];
      const a = out.data[i * 4 + 3];
      expect(r === 0 || r === 255).toBe(true);
      expect(g).toBe(r);
      expect(b).toBe(r);
      expect(a).toBe(255);
    }
  });

  it("keeps pure white image pure white", () => {
    const img = makeImageData(8, 8, () => [255, 255, 255, 255]);
    const out = atkinsonDither(img);
    for (let i = 0; i < out.width * out.height; i++) {
      expect(out.data[i * 4]).toBe(255);
    }
  });

  it("keeps pure black image pure black", () => {
    const img = makeImageData(8, 8, () => [0, 0, 0, 255]);
    const out = atkinsonDither(img);
    for (let i = 0; i < out.width * out.height; i++) {
      expect(out.data[i * 4]).toBe(0);
    }
  });

  it("produces a mixed 1-bit pattern for mid-gray input", () => {
    const img = makeImageData(12, 12, () => [128, 128, 128, 255]);
    const out = atkinsonDither(img);
    let blacks = 0;
    let whites = 0;
    for (let i = 0; i < out.width * out.height; i++) {
      if (out.data[i * 4] === 0) blacks++;
      else whites++;
    }
    expect(blacks).toBeGreaterThan(0);
    expect(whites).toBeGreaterThan(0);
  });

  it("handles 1x1 edge dimensions safely", () => {
    const img = makeImageData(1, 1, () => [100, 150, 200, 255]);
    const out = atkinsonDither(img);
    expect(out.data[0] === 0 || out.data[0] === 255).toBe(true);
    expect(out.data[3]).toBe(255);
  });
});
