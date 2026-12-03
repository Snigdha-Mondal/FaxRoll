/**
 * Client-side 1-page A4 PDF export using html2canvas + jsPDF.
 * The text block is captured from DOM; the crisp mindmap canvas is embedded
 * separately at the bottom of Page 1 with no additional page.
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
const MINDMAP_GAP_MM = 4;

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
 * supplied, its PNG is embedded below the text at the bottom of Page 1.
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

  const textData = textCanvas.toDataURL("image/png");
  let usedHeightMm: number;
  let mindmapIncluded = false;

  if (mindmapCanvas && mindmapCanvas.width > 0 && mindmapCanvas.height > 0) {
    const contentWidth = A4_WIDTH_MM - PAGE_MARGIN_MM * 2;
    const mindmapHeight = Math.min(
      62,
      (mindmapCanvas.height / mindmapCanvas.width) * contentWidth
    );
    const mindmapY = A4_HEIGHT_MM - PAGE_MARGIN_MM - mindmapHeight;
    const textMaxHeight = mindmapY - MINDMAP_GAP_MM - PAGE_MARGIN_MM;
    const naturalTextHeight = (textCanvas.height / textCanvas.width) * contentWidth;
    const textHeight = Math.min(naturalTextHeight, textMaxHeight);
    const textWidth = (textHeight / naturalTextHeight) * contentWidth;
    const textX = (A4_WIDTH_MM - textWidth) / 2;

    pdf.addImage(
      textData,
      "PNG",
      textX,
      PAGE_MARGIN_MM,
      textWidth,
      textHeight,
      undefined,
      "FAST"
    );

    // The renderer dithers only the mindmap background. Labels and borders are
    // already crisp pixels on this canvas and are embedded without re-rendering.
    const mindmapData = mindmapCanvas.toDataURL("image/png");
    pdf.addImage(
      mindmapData,
      "PNG",
      PAGE_MARGIN_MM,
      mindmapY,
      contentWidth,
      mindmapHeight,
      undefined,
      "FAST"
    );
    usedHeightMm = A4_HEIGHT_MM - PAGE_MARGIN_MM;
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
