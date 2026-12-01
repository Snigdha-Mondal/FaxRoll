/**
 * Atkinson dithering — 1-bit black/white output.
 *
 * Distributes 3/4 of the quantization error across 6 neighbors:
 *
 *         X   1/8  1/8
 *   1/8  1/8  1/8
 *         1/8
 *
 * Input:  ImageData (RGBA, any size)
 * Output: same ImageData mutated to 1-bit black/white
 */
export function atkinsonDither(imageData: ImageData): ImageData {
  const { width, height, data } = imageData;
  // Work on a grayscale float buffer to accumulate error
  const gray = new Float32Array(width * height);

  // Convert RGBA → grayscale (luminance)
  for (let i = 0; i < width * height; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const old = gray[idx];
      const nw = old < 128 ? 0 : 255;
      gray[idx] = nw;

      const err = (old - nw) / 8; // 1/8 per neighbor (6 neighbors = 6/8 = 3/4)

      const neighbors: [number, number][] = [
        [x + 1, y],
        [x + 2, y],
        [x - 1, y + 1],
        [x,     y + 1],
        [x + 1, y + 1],
        [x,     y + 2],
      ];

      for (const [nx, ny] of neighbors) {
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          gray[ny * width + nx] += err;
        }
      }
    }
  }

  // Write back to ImageData as black/white RGBA
  for (let i = 0; i < width * height; i++) {
    const v = gray[i] < 128 ? 0 : 255;
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }

  return imageData;
}
