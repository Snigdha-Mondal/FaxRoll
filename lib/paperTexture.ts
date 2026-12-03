import type { SummaryContract } from "@/types/summaryContract";
import {
  MINDMAP_CANVAS_HEIGHT,
  MINDMAP_CANVAS_WIDTH,
  renderMindmapCanvas,
  wrapText,
} from "@/lib/mindmapCanvas";

// Canvas drawing for the 3D fax sheet texture: header, title, overview,
// 7 takeaways and the source-grounded mindmap.

export const PAPER_TEXTURE_LAYOUT = {
  width: 660,
  height: 930,
  padding: 36,
  sectionHeadingFontSize: 11,
  bodyFontSize: 12,
  summaryLineHeight: 16,
  takeawayLineHeight: 15,
  takeawayGap: 4,
  mindmapGap: 28,
  mindmapHeadingGap: 16,
} as const;

interface TextBlockLayout {
  lines: string[];
  firstBaselineY: number;
  lineHeight: number;
}

interface TakeawayLayout extends TextBlockLayout {
  prefix: string;
  prefixWidth: number;
}

export interface PaperTextureLayout {
  overviewHeadingY: number;
  summary: TextBlockLayout;
  takeawaysHeadingY: number;
  takeaways: TakeawayLayout[];
  finalTakeawayBottomY: number;
  mindmapHeadingY: number;
  mindmapY: number;
  mindmapHeight: number;
}

const BODY_FONT = `${PAPER_TEXTURE_LAYOUT.bodyFontSize}px 'Courier New'`;

/**
 * Calculates the fixed-page texture flow using the real canvas text metrics.
 * The mindmap follows the final takeaway instead of being pinned near the page bottom.
 */
export function layoutContractCanvas(
  ctx: CanvasRenderingContext2D,
  contract: SummaryContract
): PaperTextureLayout {
  const { width, height, padding } = PAPER_TEXTURE_LAYOUT;
  const contentWidth = width - padding * 2;
  let y = padding + 14 + 14 + 24;

  const overviewHeadingY = y;
  y += 16;

  ctx.font = BODY_FONT;
  const summaryLines = wrapText(ctx, contract.summary, contentWidth - 8);
  const summary = {
    lines: summaryLines,
    firstBaselineY: y,
    lineHeight: PAPER_TEXTURE_LAYOUT.summaryLineHeight,
  };
  y += summaryLines.length * summary.lineHeight + 8;

  const takeawaysHeadingY = y;
  y += 16;

  const takeaways = contract.takeaways.map((takeaway, index) => {
    const prefix = `${index + 1}. `;
    const prefixWidth = ctx.measureText(prefix).width;
    const lines = wrapText(ctx, takeaway, contentWidth - prefixWidth);
    const item = {
      prefix,
      prefixWidth,
      lines,
      firstBaselineY: y,
      lineHeight: PAPER_TEXTURE_LAYOUT.takeawayLineHeight,
    };
    y += lines.length * item.lineHeight;
    if (index < contract.takeaways.length - 1) y += PAPER_TEXTURE_LAYOUT.takeawayGap;
    return item;
  });

  const finalTakeawayBottomY = y;
  const mindmapHeadingY = finalTakeawayBottomY + PAPER_TEXTURE_LAYOUT.mindmapGap;
  const mindmapY = mindmapHeadingY + PAPER_TEXTURE_LAYOUT.mindmapHeadingGap;
  // Natural aspect directly under the heading. Stretching it to the page bottom
  // centred the nodes in a tall canvas and left a second gap below the heading.
  const availableHeight = height - padding - mindmapY;
  const naturalHeight = Math.round((contentWidth * MINDMAP_CANVAS_HEIGHT) / MINDMAP_CANVAS_WIDTH);
  const mindmapHeight = Math.min(availableHeight, naturalHeight);

  if (mindmapHeight <= 0) {
    throw new Error("Paper texture content exceeds the one-page mindmap boundary.");
  }

  return {
    overviewHeadingY,
    summary,
    takeawaysHeadingY,
    takeaways,
    finalTakeawayBottomY,
    mindmapHeadingY,
    mindmapY,
    mindmapHeight,
  };
}

function drawLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  firstBaselineY: number,
  lineHeight: number
) {
  lines.forEach((line, index) => {
    ctx.fillText(line, x, firstBaselineY + index * lineHeight);
  });
}

/** Render SummaryContract onto a high-resolution offscreen canvas for the paper texture. */
export function renderContractCanvas(contract: SummaryContract): HTMLCanvasElement {
  const { width: W, height: H, padding: PAD } = PAPER_TEXTURE_LAYOUT;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#F4F1EA";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#444";
  ctx.font = "11px 'Courier New'";
  ctx.fillText("TO: STUDENT  |  FROM: FAXROLL  |  PAGE 1 OF 1", PAD, PAD);
  ctx.fillStyle = "#bbb";
  ctx.fillRect(PAD, PAD + 14, W - PAD * 2, 1);

  ctx.fillStyle = "#111";
  ctx.font = "bold 18px 'Courier New'";
  ctx.fillText(contract.title, PAD, PAD + 28);

  const layout = layoutContractCanvas(ctx, contract);

  ctx.fillStyle = "#888";
  ctx.font = `${PAPER_TEXTURE_LAYOUT.sectionHeadingFontSize}px 'Courier New'`;
  ctx.fillText("OVERVIEW", PAD, layout.overviewHeadingY);

  ctx.fillStyle = "#555";
  ctx.font = BODY_FONT;
  drawLines(
    ctx,
    layout.summary.lines,
    PAD + 6,
    layout.summary.firstBaselineY,
    layout.summary.lineHeight
  );

  ctx.fillStyle = "#888";
  ctx.font = `${PAPER_TEXTURE_LAYOUT.sectionHeadingFontSize}px 'Courier New'`;
  ctx.fillText("KEY TAKEAWAYS", PAD, layout.takeawaysHeadingY);

  ctx.fillStyle = "#222";
  ctx.font = BODY_FONT;
  layout.takeaways.forEach((item) => {
    ctx.fillText(item.prefix, PAD, item.firstBaselineY);
    drawLines(
      ctx,
      item.lines,
      PAD + item.prefixWidth,
      item.firstBaselineY,
      item.lineHeight
    );
  });

  ctx.fillStyle = "#888";
  ctx.font = `${PAPER_TEXTURE_LAYOUT.sectionHeadingFontSize}px 'Courier New'`;
  ctx.fillText("MINDMAP", PAD, layout.mindmapHeadingY);

  const mindmapCanvas = renderMindmapCanvas(
    contract.mindmap,
    (W - PAD * 2) * 2,
    layout.mindmapHeight * 2
  );
  ctx.drawImage(mindmapCanvas, PAD, layout.mindmapY, W - PAD * 2, layout.mindmapHeight);

  return canvas;
}
