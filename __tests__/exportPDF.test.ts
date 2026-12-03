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

  it("embeds the rendered mindmap PNG below the text on Page 1", async () => {
    const addImage = vi.fn();
    const addPage = vi.fn();
    const save = vi.fn();
    vi.doMock("jspdf", () => ({
      jsPDF: vi.fn().mockImplementation(() => ({ addImage, addPage, save })),
    }));
    vi.doMock("html2canvas", () => ({
      default: vi.fn().mockResolvedValue({
        width: 1312,
        height: 1260,
        toDataURL: () => "data:image/png;base64,TEXT",
      }),
    }));

    const { exportThermalRollToPdf } = await import("@/lib/exportPDF");
    const element = document.createElement("div");
    const mindmap = document.createElement("canvas");
    mindmap.width = 1200;
    mindmap.height = 280;
    mindmap.toDataURL = vi.fn(() => "data:image/png;base64,MINDMAP");

    const result = await exportThermalRollToPdf(
      element,
      "House of Tudor",
      mindmap
    );

    expect(mindmap.toDataURL).toHaveBeenCalledWith("image/png");
    expect(addImage).toHaveBeenCalledTimes(2);
    expect(addImage.mock.calls[0][0]).toBe("data:image/png;base64,TEXT");
    expect(addImage.mock.calls[1][0]).toBe("data:image/png;base64,MINDMAP");
    const textBottom = addImage.mock.calls[0][3] + addImage.mock.calls[0][5];
    const mindmapTop = addImage.mock.calls[1][3];
    expect(textBottom).toBeLessThanOrEqual(mindmapTop - 4 + 0.001);
    expect(addImage.mock.calls[1][3] + addImage.mock.calls[1][5]).toBeLessThanOrEqual(289);
    expect(addPage).not.toHaveBeenCalled();
    expect(save).toHaveBeenCalledWith("faxroll-house-of-tudor.pdf");
    expect(result.pageCount).toBe(1);
    expect(result.mindmapIncluded).toBe(true);
    expect(result.heightMm).toBeLessThanOrEqual(297);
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
