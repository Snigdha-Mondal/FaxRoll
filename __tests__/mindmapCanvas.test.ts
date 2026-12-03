import { describe, it, expect, vi, afterEach } from "vitest";
import {
  fitText,
  layoutMindmap,
  renderMindmapCanvas,
  wrapText,
} from "@/lib/mindmapCanvas";
import type { SummaryMindmap } from "@/types/summaryContract";

const mindmap = (count: number): SummaryMindmap => ({
  center: "Tudor Dynasty",
  branches: Array.from({ length: count }, (_, i) => ({
    label: ["Henry VII", "Henry VIII", "Edward VI", "Mary I", "Elizabeth I", "Succession"][i],
    detail: ["Bosworth, 1485", "Break with Rome", "Reforms, 1547", "Restored Catholicism", "Armada, 1588", "Ended in 1603"][i],
  })),
});

afterEach(() => vi.restoreAllMocks());

describe("mindmap layout", () => {
  for (const count of [4, 5, 6]) {
    it(`keeps ${count} branches inside the canvas with no branch-box overlap`, () => {
      const width = 1200;
      const height = 280;
      const layout = layoutMindmap(mindmap(count), width, height);
      expect(layout.branches).toHaveLength(count);
      for (const node of layout.branches) {
        expect(node.x - node.width / 2).toBeGreaterThanOrEqual(0);
        expect(node.x + node.width / 2).toBeLessThanOrEqual(width);
        expect(node.y - node.height / 2).toBeGreaterThanOrEqual(0);
        expect(node.y + node.height / 2).toBeLessThanOrEqual(height);
        const centerLeft = layout.center.x - layout.center.width / 2;
        const centerRight = layout.center.x + layout.center.width / 2;
        if (node.side === "left") {
          expect(node.x + node.width / 2).toBeLessThan(centerLeft);
        } else {
          expect(node.x - node.width / 2).toBeGreaterThan(centerRight);
        }
      }
      for (let i = 0; i < layout.branches.length; i++) {
        for (let j = i + 1; j < layout.branches.length; j++) {
          const a = layout.branches[i];
          const b = layout.branches[j];
          if (a.side !== b.side) continue;
          const separated =
            a.y + a.height / 2 <= b.y - b.height / 2 ||
            b.y + b.height / 2 <= a.y - a.height / 2;
          expect(separated).toBe(true);
        }
      }
    });
  }
});

describe("mindmap text fitting", () => {
  const ctx = {
    font: "",
    measureText: (text: string) => ({ width: text.length * 10 }),
  } as unknown as CanvasRenderingContext2D;

  it("wraps at word boundaries and never exceeds the requested width", () => {
    const lines = wrapText(ctx, "Church of England 1534", 90);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) expect(ctx.measureText(line).width).toBeLessThanOrEqual(90);
  });

  it("shrinks labels to at most two lines inside a node", () => {
    const fitted = fitText(ctx, "A factual branch label", 130, 46, 2, 26, 10);
    expect(fitted.lines.length).toBeLessThanOrEqual(2);
    expect(fitted.lines.length * fitted.fontSize * 1.12).toBeLessThanOrEqual(46);
    for (const line of fitted.lines) {
      ctx.font = `bold ${fitted.fontSize}px monospace`;
      expect(ctx.measureText(line).width).toBeLessThanOrEqual(130);
    }
  });
});

describe("mindmap render order", () => {
  it("dithers the background before drawing crisp factual text", () => {
    const calls: string[] = [];
    const gradient = { addColorStop: vi.fn() };
    const fakeCtx = {
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      font: "",
      textAlign: "left",
      textBaseline: "alphabetic",
      lineCap: "butt",
      lineJoin: "miter",
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      createRadialGradient: () => gradient,
      getImageData: () => ({
        width: 1200,
        height: 280,
        data: new Uint8ClampedArray(1200 * 280 * 4),
        colorSpace: "srgb",
      }),
      putImageData: vi.fn(() => calls.push("dither")),
      drawImage: vi.fn(),
      measureText: (text: string) => ({ width: text.length * 10 }),
      fillText: vi.fn((text: string) => calls.push(`text:${text}`)),
    } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeCtx);

    const canvas = renderMindmapCanvas(mindmap(5));
    expect(canvas.width).toBe(1200);
    expect(canvas.height).toBe(280);
    expect(calls[0]).toBe("dither");
    expect(calls).toContain("text:Tudor Dynasty");
    expect(calls).toContain("text:Henry VII");
    expect(calls).toContain("text:Bosworth, 1485");
    expect(calls.findIndex((call) => call.startsWith("text:"))).toBeGreaterThan(
      calls.indexOf("dither")
    );
  });
});
