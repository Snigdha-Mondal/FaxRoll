import type { SummaryContract } from "@/types/summaryContract";
import { renderMindmapCanvas } from "@/lib/mindmapCanvas";

// Canvas drawing for the 3D fax sheet texture: header, title, overview,
// 7 takeaways and the source-grounded mindmap.

function writeWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/).filter(Boolean);
  let line = "";
  let currentY = y;
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      ctx.fillText(line, x, currentY);
      currentY += lineHeight;
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

/** Render SummaryContract onto a high-resolution offscreen canvas for the paper texture. */
export function renderContractCanvas(contract: SummaryContract): HTMLCanvasElement {
  const W = 660;
  const H = 930;
  const PAD = 36;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#F4F1EA";
  ctx.fillRect(0, 0, W, H);
  let y = PAD;

  ctx.fillStyle = "#444";
  ctx.font = "11px 'Courier New'";
  ctx.fillText("TO: STUDENT  |  FROM: FAXROLL  |  PAGE 1 OF 1", PAD, y);
  y += 14;
  ctx.fillStyle = "#bbb";
  ctx.fillRect(PAD, y, W - PAD * 2, 1);
  y += 14;

  ctx.fillStyle = "#111";
  ctx.font = "bold 18px 'Courier New'";
  ctx.fillText(contract.title, PAD, y);
  y += 24;

  ctx.fillStyle = "#888";
  ctx.font = "10px 'Courier New'";
  ctx.fillText("OVERVIEW", PAD, y);
  y += 14;
  ctx.fillStyle = "#555";
  ctx.font = "11px 'Courier New'";
  y = writeWrappedText(ctx, contract.summary, PAD + 6, y, W - PAD * 2 - 8, 14);
  y += 6;

  ctx.fillStyle = "#888";
  ctx.font = "10px 'Courier New'";
  ctx.fillText("KEY TAKEAWAYS", PAD, y);
  y += 14;
  ctx.fillStyle = "#222";
  ctx.font = "11px 'Courier New'";
  contract.takeaways.forEach((takeaway, i) => {
    const prefix = `${i + 1}. `;
    const prefixWidth = ctx.measureText(prefix).width;
    ctx.fillText(prefix, PAD, y);
    y = writeWrappedText(
      ctx,
      takeaway,
      PAD + prefixWidth,
      y,
      W - PAD * 2 - prefixWidth,
      13
    );
    y += 3;
  });

  const labelY = Math.max(y + 4, H - PAD - 202);
  ctx.fillStyle = "#888";
  ctx.font = "10px 'Courier New'";
  ctx.fillText("MINDMAP", PAD, labelY);

  const diagramY = labelY + 12;
  const diagramHeight = Math.max(130, H - PAD - diagramY);
  const mindmapCanvas = renderMindmapCanvas(
    contract.mindmap,
    (W - PAD * 2) * 2,
    diagramHeight * 2
  );
  ctx.drawImage(mindmapCanvas, PAD, diagramY, W - PAD * 2, diagramHeight);

  return canvas;
}
