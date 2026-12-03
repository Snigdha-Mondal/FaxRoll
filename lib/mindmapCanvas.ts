import { atkinsonDither } from "@/lib/atkinsonDither";
import type { MindmapBranch, SummaryMindmap } from "@/types/summaryContract";

export const MINDMAP_CANVAS_WIDTH = 1200;
export const MINDMAP_CANVAS_HEIGHT = 280;

export interface MindmapNodeLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  side: "left" | "right";
  branch: MindmapBranch;
}

export interface MindmapLayout {
  center: { x: number; y: number; width: number; height: number };
  branches: MindmapNodeLayout[];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Deterministic left/right layout for 4..6 branches. */
export function layoutMindmap(
  mindmap: SummaryMindmap,
  width: number,
  height: number
): MindmapLayout {
  const marginX = Math.max(18, width * 0.025);
  const marginY = Math.max(10, height * 0.05);
  const centerWidth = clamp(width * 0.21, 150, 250);
  const centerHeight = clamp(height * 0.27, 54, 84);
  const nodeWidth = clamp(width * 0.27, 180, 310);
  const leftCount = Math.ceil(mindmap.branches.length / 2);
  const rightCount = mindmap.branches.length - leftCount;
  const maxRows = Math.max(leftCount, rightCount);
  const rowGap = clamp(height * 0.045, 8, 18);
  const available = height - marginY * 2 - rowGap * Math.max(0, maxRows - 1);
  const nodeHeight = clamp(available / Math.max(1, maxRows), 54, 78);

  const rowYs = (count: number) => {
    if (count <= 0) return [];
    const total = count * nodeHeight + (count - 1) * rowGap;
    const start = (height - total) / 2 + nodeHeight / 2;
    return Array.from({ length: count }, (_, i) => start + i * (nodeHeight + rowGap));
  };

  const leftYs = rowYs(leftCount);
  const rightYs = rowYs(rightCount);
  const leftX = marginX + nodeWidth / 2;
  const rightX = width - marginX - nodeWidth / 2;
  const branches: MindmapNodeLayout[] = [];

  mindmap.branches.slice(0, leftCount).forEach((branch, i) => {
    branches.push({
      x: leftX,
      y: leftYs[i],
      width: nodeWidth,
      height: nodeHeight,
      side: "left",
      branch,
    });
  });
  mindmap.branches.slice(leftCount).forEach((branch, i) => {
    branches.push({
      x: rightX,
      y: rightYs[i],
      width: nodeWidth,
      height: nodeHeight,
      side: "right",
      branch,
    });
  });

  return {
    center: {
      x: width / 2,
      y: height / 2,
      width: centerWidth,
      height: centerHeight,
    },
    branches,
  };
}

function splitLongWord(ctx: CanvasRenderingContext2D, word: string, maxWidth: number): string[] {
  const parts: string[] = [];
  let current = "";
  for (const char of word) {
    const next = current + char;
    if (current && ctx.measureText(next).width > maxWidth) {
      parts.push(current);
      current = char;
    } else {
      current = next;
    }
  }
  if (current) parts.push(current);
  return parts;
}

export function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const rawWord of words) {
    const pieces =
      ctx.measureText(rawWord).width > maxWidth
        ? splitLongWord(ctx, rawWord, maxWidth)
        : [rawWord];
    for (const word of pieces) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

export interface FittedText {
  fontSize: number;
  lines: string[];
}

/** Shrinks and wraps text until it fits within both the line and height bounds. */
export function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxHeight: number,
  maxLines: number,
  startSize: number,
  minSize: number,
  weight = "bold"
): FittedText {
  for (let size = startSize; size >= minSize; size--) {
    ctx.font = `${weight} ${size}px "Courier New", monospace`;
    const lines = wrapText(ctx, text, maxWidth);
    if (lines.length <= maxLines && lines.length * size * 1.12 <= maxHeight) {
      return { fontSize: size, lines };
    }
  }
  ctx.font = `${weight} ${minSize}px "Courier New", monospace`;
  const lines = wrapText(ctx, text, maxWidth).slice(0, maxLines);
  if (lines.length) {
    let last = lines[lines.length - 1];
    while (last && ctx.measureText(`${last}...`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[lines.length - 1] = `${last.trimEnd()}...`;
  }
  return { fontSize: minSize, lines };
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** Dithered paper shading only. Crisp connectors, borders and text are drawn later. */
function drawDitheredBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  const bg = document.createElement("canvas");
  bg.width = width;
  bg.height = height;
  const bctx = bg.getContext("2d")!;
  bctx.fillStyle = "#f4f1ea";
  bctx.fillRect(0, 0, width, height);
  const gradient = bctx.createRadialGradient(
    width / 2,
    height / 2,
    10,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.58
  );
  gradient.addColorStop(0, "#d7d2c7");
  gradient.addColorStop(0.45, "#ebe7df");
  gradient.addColorStop(1, "#f4f1ea");
  bctx.fillStyle = gradient;
  bctx.fillRect(0, 0, width, height);

  const image = bctx.getImageData(0, 0, width, height);
  atkinsonDither(image);
  for (let i = 0; i < image.data.length; i += 4) {
    const black = image.data[i] === 0;
    image.data[i] = black ? 112 : 244;
    image.data[i + 1] = black ? 108 : 241;
    image.data[i + 2] = black ? 98 : 234;
    image.data[i + 3] = black ? 28 : 255;
  }
  bctx.putImageData(image, 0, 0);
  ctx.drawImage(bg, 0, 0);
}

function drawFittedLines(
  ctx: CanvasRenderingContext2D,
  fitted: FittedText,
  x: number,
  centerY: number,
  color: string,
  weight = "bold"
) {
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${weight} ${fitted.fontSize}px "Courier New", monospace`;
  const lineHeight = fitted.fontSize * 1.12;
  const firstY = centerY - ((fitted.lines.length - 1) * lineHeight) / 2;
  fitted.lines.forEach((line, i) => ctx.fillText(line, x, firstY + i * lineHeight));
}

function drawBranchNode(ctx: CanvasRenderingContext2D, node: MindmapNodeLayout) {
  const x = node.x - node.width / 2;
  const y = node.y - node.height / 2;
  roundedRect(ctx, x, y, node.width, node.height, 10);
  ctx.fillStyle = "rgba(244,241,234,0.96)";
  ctx.fill();
  ctx.strokeStyle = "#161616";
  ctx.lineWidth = Math.max(2, node.width / 120);
  ctx.stroke();

  const padX = node.width * 0.07;
  const hasDetail = Boolean(node.branch.detail);
  const labelArea = hasDetail ? node.height * 0.52 : node.height * 0.78;
  const label = fitText(
    ctx,
    node.branch.label,
    node.width - padX * 2,
    labelArea,
    2,
    clamp(node.height * 0.28, 17, 27),
    12
  );
  const labelY = hasDetail ? node.y - node.height * 0.12 : node.y;
  drawFittedLines(ctx, label, node.x, labelY, "#101010");

  if (node.branch.detail) {
    const detail = fitText(
      ctx,
      node.branch.detail,
      node.width - padX * 2,
      node.height * 0.28,
      2,
      clamp(node.height * 0.19, 12, 18),
      10,
      "normal"
    );
    drawFittedLines(ctx, detail, node.x, node.y + node.height * 0.25, "#4d4b45", "normal");
  }
}

/** Draws the mindmap. All text and borders are drawn after background dithering. */
export function drawMindmap(
  ctx: CanvasRenderingContext2D,
  mindmap: SummaryMindmap,
  width: number,
  height: number
): MindmapLayout {
  drawDitheredBackground(ctx, width, height);
  const layout = layoutMindmap(mindmap, width, height);

  // Connectors first, so boxes cover the connector endpoints cleanly.
  ctx.save();
  ctx.strokeStyle = "#1b1b1b";
  ctx.lineWidth = Math.max(2, width / 420);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const node of layout.branches) {
    const direction = node.side === "left" ? -1 : 1;
    const startX = layout.center.x + direction * layout.center.width / 2;
    const endX = node.x - direction * node.width / 2;
    const elbowX = startX + direction * Math.max(22, width * 0.035);
    ctx.beginPath();
    ctx.moveTo(startX, layout.center.y);
    ctx.lineTo(elbowX, layout.center.y);
    ctx.lineTo(elbowX, node.y);
    ctx.lineTo(endX, node.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(endX, node.y, Math.max(3, width / 360), 0, Math.PI * 2);
    ctx.fillStyle = "#1b1b1b";
    ctx.fill();
  }
  ctx.restore();

  for (const node of layout.branches) drawBranchNode(ctx, node);

  const center = layout.center;
  roundedRect(
    ctx,
    center.x - center.width / 2,
    center.y - center.height / 2,
    center.width,
    center.height,
    13
  );
  ctx.fillStyle = "#171717";
  ctx.fill();
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = Math.max(3, width / 300);
  ctx.stroke();
  const fittedCenter = fitText(
    ctx,
    mindmap.center,
    center.width * 0.82,
    center.height * 0.76,
    2,
    clamp(center.height * 0.34, 20, 31),
    13
  );
  drawFittedLines(ctx, fittedCenter, center.x, center.y, "#f4f1ea");

  return layout;
}

export function renderMindmapCanvas(
  mindmap: SummaryMindmap,
  width = MINDMAP_CANVAS_WIDTH,
  height = MINDMAP_CANVAS_HEIGHT
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  drawMindmap(ctx, mindmap, width, height);
  return canvas;
}
