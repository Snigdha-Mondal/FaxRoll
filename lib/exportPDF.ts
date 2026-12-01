/**
 * Client-side 1-page A4 PDF export using html2canvas + jsPDF.
 * Dynamic imports keep the initial bundle small and prevent SSR issues.
 */

export interface ExportPdfResult {
  ok: true;
  filename: string;
  pageCount: 1;
  widthMm: number;
  heightMm: number;
}

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;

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
 * Captures the ThermalRoll export container with html2canvas and saves
 * a single A4-sized PDF via jsPDF.
 */
export async function exportThermalRollToPdf(
  element: HTMLElement,
  title?: string
): Promise<ExportPdfResult> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas"),
    import("jspdf"),
  ]);

  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: "#F4F1EA",
    useCORS: true,
    logging: false,
  });

  if (canvas.width <= 0 || canvas.height <= 0) {
    throw new Error("Captured thermal roll canvas is empty.");
  }

  const imgWidthMm = A4_WIDTH_MM;
  const imgHeightMm = (canvas.height / canvas.width) * imgWidthMm;

  if (imgHeightMm > A4_HEIGHT_MM) {
    throw new Error(
      `Export height (${imgHeightMm.toFixed(1)}mm) exceeds 1 A4 page (${A4_HEIGHT_MM}mm).`
    );
  }

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const imgData = canvas.toDataURL("image/png");
  pdf.addImage(imgData, "PNG", 0, 0, imgWidthMm, imgHeightMm);

  const filename = buildPdfFilename(title);
  pdf.save(filename);

  return {
    ok: true,
    filename,
    pageCount: 1,
    widthMm: imgWidthMm,
    heightMm: imgHeightMm,
  };
}
