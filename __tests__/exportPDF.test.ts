import { describe, it, expect, vi, beforeEach } from "vitest";
import { buildPdfFilename } from "@/lib/exportPDF";

describe("buildPdfFilename", () => {
  it("slugifies a document title", () => {
    expect(buildPdfFilename("History of Fax Machines!")).toBe(
      "faxroll-history-of-fax-machines.pdf"
    );
  });

  it("falls back when title is empty or symbols only", () => {
    expect(buildPdfFilename("")).toBe("faxroll-cheatsheet.pdf");
    expect(buildPdfFilename("!!!")).toBe("faxroll-cheatsheet.pdf");
    expect(buildPdfFilename()).toBe("faxroll-cheatsheet.pdf");
  });
});

describe("exportThermalRollToPdf", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("captures target element and saves exactly 1 A4 PDF page without overflow", async () => {
    const addImage = vi.fn();
    const addPage = vi.fn();
    const save = vi.fn();
    const jsPdfMock = vi.fn().mockImplementation(() => ({
      addImage,
      addPage,
      save,
    }));

    const html2canvasMock = vi.fn().mockResolvedValue({
      width: 656 * 2,
      height: 927 * 2,
      toDataURL: () => "data:image/png;base64,FAKE",
    });

    vi.doMock("html2canvas", () => ({ default: html2canvasMock }));
    vi.doMock("jspdf", () => ({ jsPDF: jsPdfMock }));

    const { exportThermalRollToPdf } = await import("@/lib/exportPDF");
    const el = document.createElement("div");

    const res = await exportThermalRollToPdf(el, "House of Tudor");

    expect(html2canvasMock).toHaveBeenCalledWith(el, {
      scale: 2,
      backgroundColor: "#F4F1EA",
      useCORS: true,
      logging: false,
    });
    expect(jsPdfMock).toHaveBeenCalledWith({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });
    expect(addImage).toHaveBeenCalledTimes(1);
    expect(addPage).not.toHaveBeenCalled();
    expect(save).toHaveBeenCalledWith("faxroll-house-of-tudor.pdf");
    expect(res.pageCount).toBe(1);
    expect(res.widthMm).toBe(210);
    expect(res.heightMm).toBeLessThanOrEqual(297);
  });

  it("throws if captured element exceeds 1 A4 page height", async () => {
    const html2canvasMock = vi.fn().mockResolvedValue({
      width: 656,
      height: 1100,
      toDataURL: () => "data:image/png;base64,FAKE",
    });

    vi.doMock("html2canvas", () => ({ default: html2canvasMock }));
    vi.doMock("jspdf", () => ({ jsPDF: vi.fn() }));

    const { exportThermalRollToPdf } = await import("@/lib/exportPDF");
    const el = document.createElement("div");

    await expect(exportThermalRollToPdf(el, "Overflow Test")).rejects.toThrow(
      /exceeds 1 A4 page/
    );
  });
});
