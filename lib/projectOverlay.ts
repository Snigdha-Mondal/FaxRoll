/**
 * Pins a flat HTML element onto a 3D surface.
 *
 * The element is laid out at a fixed size (width x height CSS px). Each frame the
 * four corners of the target surface are projected through the Three.js camera to
 * screen pixels, and `quadToMatrix3d` returns the CSS `matrix3d(...)` that maps the
 * element's rectangle onto that screen quad (a projective / homography transform).
 * The element then sits on the machine's panel with correct perspective, and its
 * inputs and buttons stay fully interactive.
 */

export interface ScreenPoint {
  x: number;
  y: number;
}

/** Quad corners in the order top-left, top-right, bottom-right, bottom-left. */
export type ScreenQuad = [ScreenPoint, ScreenPoint, ScreenPoint, ScreenPoint];

export interface Homography {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
  g: number;
  h: number;
}

/**
 * Projective map from the unit square (0,0)-(1,0)-(1,1)-(0,1) onto `quad`
 * (Heckbert's square-to-quad), scaled so the input is a `width` x `height` px box:
 *   X = (a*x + b*y + c) / (g*x + h*y + 1)
 *   Y = (d*x + e*y + f) / (g*x + h*y + 1)
 */
export function quadToHomography(quad: ScreenQuad, width: number, height: number): Homography {
  const [p0, p1, p2, p3] = quad;
  const dx1 = p1.x - p2.x;
  const dx2 = p3.x - p2.x;
  const dx3 = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y;
  const dy2 = p3.y - p2.y;
  const dy3 = p0.y - p1.y + p2.y - p3.y;

  let a: number, b: number, d: number, e: number, g: number, h: number;
  if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) {
    // parallelogram: affine
    a = p1.x - p0.x;
    b = p2.x - p1.x;
    d = p1.y - p0.y;
    e = p2.y - p1.y;
    g = 0;
    h = 0;
  } else {
    const den = dx1 * dy2 - dx2 * dy1;
    g = (dx3 * dy2 - dx2 * dy3) / den;
    h = (dx1 * dy3 - dx3 * dy1) / den;
    a = p1.x - p0.x + g * p1.x;
    b = p3.x - p0.x + h * p3.x;
    d = p1.y - p0.y + g * p1.y;
    e = p3.y - p0.y + h * p3.y;
  }
  const c = p0.x;
  const f = p0.y;

  // Re-express against a width x height pixel box instead of the unit square.
  return {
    a: a / width,
    b: b / height,
    c,
    d: d / width,
    e: e / height,
    f,
    g: g / width,
    h: h / height,
  };
}

/** Applies a homography to a point of the element's pixel box. */
export function applyHomography(H: Homography, x: number, y: number): ScreenPoint {
  const w = H.g * x + H.h * y + 1;
  return { x: (H.a * x + H.b * y + H.c) / w, y: (H.d * x + H.e * y + H.f) / w };
}

/** CSS `matrix3d(...)` for an element with `transform-origin: 0 0`. */
export function homographyToMatrix3d(H: Homography): string {
  // CSS matrix3d is column-major.
  const v = [H.a, H.d, 0, H.g, H.b, H.e, 0, H.h, 0, 0, 1, 0, H.c, H.f, 0, 1];
  return `matrix3d(${v.map((n) => (Math.abs(n) < 1e-12 ? 0 : Number(n.toFixed(8)))).join(",")})`;
}

export function quadToMatrix3d(quad: ScreenQuad, width: number, height: number): string {
  return homographyToMatrix3d(quadToHomography(quad, width, height));
}

/**
 * 0..1 visibility from how squarely the surface faces the camera: 0 when it is
 * edge-on or facing away (dot <= lo), 1 when clearly facing (dot >= hi).
 */
export function facingOpacity(dot: number, lo = 0.12, hi = 0.37): number {
  return Math.min(1, Math.max(0, (dot - lo) / (hi - lo)));
}
