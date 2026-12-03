import { describe, it, expect } from "vitest";
import {
  quadToHomography,
  applyHomography,
  quadToMatrix3d,
  facingOpacity,
  type ScreenQuad,
} from "@/lib/projectOverlay";

const W = 720;
const H = 196;

const trapezoid: ScreenQuad = [
  { x: 300, y: 400 },
  { x: 900, y: 410 },
  { x: 1010, y: 560 },
  { x: 230, y: 545 },
];

describe("quadToHomography", () => {
  it("maps the four corners of the element box exactly onto the quad", () => {
    const hm = quadToHomography(trapezoid, W, H);
    const corners = [
      [0, 0],
      [W, 0],
      [W, H],
      [0, H],
    ] as const;
    corners.forEach(([x, y], i) => {
      const p = applyHomography(hm, x, y);
      expect(p.x).toBeCloseTo(trapezoid[i].x, 6);
      expect(p.y).toBeCloseTo(trapezoid[i].y, 6);
    });
  });

  it("maps the element centre to the intersection of the quad diagonals (perspective, not a bilinear blend)", () => {
    const hm = quadToHomography(trapezoid, W, H);
    const c = applyHomography(hm, W / 2, H / 2);

    // diagonals p0-p2 and p1-p3
    const [p0, p1, p2, p3] = trapezoid;
    const d1 = { x: p2.x - p0.x, y: p2.y - p0.y };
    const d2 = { x: p3.x - p1.x, y: p3.y - p1.y };
    const t = ((p1.x - p0.x) * d2.y - (p1.y - p0.y) * d2.x) / (d1.x * d2.y - d1.y * d2.x);
    const ix = p0.x + t * d1.x;
    const iy = p0.y + t * d1.y;
    expect(c.x).toBeCloseTo(ix, 6);
    expect(c.y).toBeCloseTo(iy, 6);
  });

  it("falls back to an affine map for a parallelogram", () => {
    const para: ScreenQuad = [
      { x: 10, y: 20 },
      { x: 110, y: 30 },
      { x: 130, y: 90 },
      { x: 30, y: 80 },
    ];
    const hm = quadToHomography(para, 100, 60);
    expect(hm.g).toBe(0);
    expect(hm.h).toBe(0);
    const mid = applyHomography(hm, 50, 30);
    expect(mid.x).toBeCloseTo(70, 6);
    expect(mid.y).toBeCloseTo(55, 6);
  });

  it("keeps straight lines straight (points on an edge stay on that edge)", () => {
    const hm = quadToHomography(trapezoid, W, H);
    const [p0, p1] = trapezoid;
    const mid = applyHomography(hm, W / 3, 0);
    const cross = (mid.x - p0.x) * (p1.y - p0.y) - (mid.y - p0.y) * (p1.x - p0.x);
    expect(Math.abs(cross)).toBeLessThan(1e-6);
  });
});

describe("quadToMatrix3d", () => {
  it("emits a column-major CSS matrix3d with the homography terms in the right slots", () => {
    const hm = quadToHomography(trapezoid, W, H);
    const css = quadToMatrix3d(trapezoid, W, H);
    expect(css.startsWith("matrix3d(")).toBe(true);
    const v = css.slice("matrix3d(".length, -1).split(",").map(Number);
    expect(v).toHaveLength(16);
    expect(v[0]).toBeCloseTo(hm.a, 7);
    expect(v[1]).toBeCloseTo(hm.d, 7);
    expect(v[3]).toBeCloseTo(hm.g, 7);
    expect(v[4]).toBeCloseTo(hm.b, 7);
    expect(v[5]).toBeCloseTo(hm.e, 7);
    expect(v[7]).toBeCloseTo(hm.h, 7);
    expect(v[10]).toBe(1);
    expect(v[12]).toBeCloseTo(hm.c, 6);
    expect(v[13]).toBeCloseTo(hm.f, 6);
    expect(v[15]).toBe(1);
  });
});

describe("facingOpacity", () => {
  it("is 0 when edge-on or facing away, 1 when facing the camera, and ramps in between", () => {
    expect(facingOpacity(-0.5)).toBe(0);
    expect(facingOpacity(0.12)).toBe(0);
    expect(facingOpacity(0.8)).toBe(1);
    const mid = facingOpacity(0.245);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
  });
});
