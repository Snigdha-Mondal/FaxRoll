/**
 * Client-side 1-page A4 PDF export using html2canvas + jsPDF.
 * The text block is captured from DOM; the crisp mindmap canvas is embedded
 * separately below it on the same thermal-paper page.
 */

export interface ExportPdfResult {
  ok: true;
  filename: string;
  pageCount: 1;
  widthMm: number;
  heightMm: number;
  mindmapIncluded: boolean;
}

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const PAGE_MARGIN_MM = 8;
const MINDMAP_GAP_MM = 10;
const THERMAL_PAPER_RGB = [244, 241, 234] as const;

/** Width and side padding (CSS px) of the hidden text block that html2canvas captures. */
export const EXPORT_TARGET_WIDTH_PX = 656;
export const EXPORT_TARGET_PADDING_PX = 36;
/**
 * Small bottom padding: with none, html2canvas crops the last text line by about
 * half a line. It is subtracted again when placing the mindmap, so the gap stays 10 mm.
 */
export const EXPORT_TARGET_BOTTOM_PADDING_PX = 12;

/**
 * jsPDF's setFillColor() writes colours with only two decimals, so (244,241,234)
 * becomes "0.96 0.95 0.92", which renders as (245,242,235): one level off the
 * (244,241,234) captured images and visible as faint rectangles. This writes the
 * same colour with four decimals so the page and the images match exactly.
 */
export function exactFillOperator(rgb: readonly [number, number, number]): string {
  return `${rgb.map((c) => (c / 255).toFixed(4)).join(" ")} rg`;
}

/** Creates a safe download filename from a document title. */
export function buildPdfFilename(title?: string): string {
  const slug = (title ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug ? `faxroll-${slug}.pdf` : "faxroll-cheatsheet.pdf";
}

/**
 * Captures the text export target and saves one A4 PDF. When `mindmapCanvas` is
 * supplied, its thermal-background PNG follows the text by exactly 10 mm.
 */
export async function exportThermalRollToPdf(
  element: HTMLElement,
  title?: string,
  mindmapCanvas?: HTMLCanvasElement | null
): Promise<ExportPdfResult> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas"),
    import("jspdf"),
  ]);

  const textCanvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: "#F4F1EA",
    useCORS: true,
    logging: false,
  });

  if (textCanvas.width <= 0 || textCanvas.height <= 0) {
    throw new Error("Captured thermal roll canvas is empty.");
  }

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  // Paint the complete page first so margins, transparent dither pixels and any
  // space after the content all remain the same thermal-paper colour.
  pdf.setFillColor(...THERMAL_PAPER_RGB);
  // jsPDF 2.5.x exposes internal.write at runtime but not in its typings.
  const internal = pdf.internal as unknown as { write?: (operator: string) => void };
  if (typeof internal.write === "function") {
    internal.write(exactFillOperator(THERMAL_PAPER_RGB));
  }
  pdf.rect(0, 0, A4_WIDTH_MM, A4_HEIGHT_MM, "F");

  const textData = textCanvas.toDataURL("image/png");
  let usedHeightMm: number;
  let mindmapIncluded = false;

  if (mindmapCanvas && mindmapCanvas.width > 0 && mindmapCanvas.height > 0) {
    const contentWidth = A4_WIDTH_MM - PAGE_MARGIN_MM * 2;
    const textHeight = (textCanvas.height / textCanvas.width) * contentWidth;
    const textX = PAGE_MARGIN_MM;
    const textY = PAGE_MARGIN_MM;
    // Line the mindmap up with the text column (the capture has side padding).
    const insetMm = (EXPORT_TARGET_PADDING_PX / EXPORT_TARGET_WIDTH_PX) * contentWidth;
    const mindmapX = PAGE_MARGIN_MM + insetMm;
    const mindmapWidth = contentWidth - insetMm * 2;
    const mindmapHeight = Math.min(
      62,
      (mindmapCanvas.height / mindmapCanvas.width) * mindmapWidth
    );
    const bottomPaddingMm = (EXPORT_TARGET_BOTTOM_PADDING_PX / EXPORT_TARGET_WIDTH_PX) * contentWidth;
    const mindmapY = textY + textHeight - bottomPaddingMm + MINDMAP_GAP_MM;
    const contentBottom = mindmapY + mindmapHeight;

    if (contentBottom > A4_HEIGHT_MM - PAGE_MARGIN_MM) {
      throw new Error(
        `Export content (${contentBottom.toFixed(1)}mm) exceeds the one-page A4 layout boundary.`
      );
    }

    pdf.addImage(
      textData,
      "PNG",
      textX,
      textY,
      contentWidth,
      textHeight,
      undefined,
      "FAST"
    );

    // The mindmap renderer starts with #F4F1EA. Its transparent dither pixels
    // blend into the identically painted PDF page instead of a white rectangle.
    const mindmapData = mindmapCanvas.toDataURL("image/png");
    pdf.addImage(
      mindmapData,
      "PNG",
      mindmapX,
      mindmapY,
      mindmapWidth,
      mindmapHeight,
      undefined,
      "FAST"
    );
    usedHeightMm = contentBottom;
    mindmapIncluded = true;
  } else {
    const imgWidthMm = A4_WIDTH_MM;
    const imgHeightMm = (textCanvas.height / textCanvas.width) * imgWidthMm;
    if (imgHeightMm > A4_HEIGHT_MM) {
      throw new Error(
        `Export height (${imgHeightMm.toFixed(1)}mm) exceeds 1 A4 page (${A4_HEIGHT_MM}mm).`
      );
    }
    pdf.addImage(textData, "PNG", 0, 0, imgWidthMm, imgHeightMm);
    usedHeightMm = imgHeightMm;
  }

  const filename = buildPdfFilename(title);
  pdf.save(filename);

  return {
    ok: true,
    filename,
    pageCount: 1,
    widthMm: A4_WIDTH_MM,
    heightMm: usedHeightMm,
    mindmapIncluded,
  };
}
