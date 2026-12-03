import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  buildPdfFilename,
  exactFillOperator,
  EXPORT_TARGET_BOTTOM_PADDING_PX,
  EXPORT_TARGET_PADDING_PX,
  EXPORT_TARGET_WIDTH_PX,
} from "@/lib/exportPDF";

function pdfSpies() {
  return {
    addImage: vi.fn(),
    addPage: vi.fn(),
    setFillColor: vi.fn(),
    rect: vi.fn(),
    internal: { write: vi.fn() },
    save: vi.fn(),
  };
}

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

describe("exactFillOperator", () => {
  it("writes #F4F1EA with four decimals so it round-trips to exactly 244/241/234", () => {
    const op = exactFillOperator([244, 241, 234]);
    expect(op).toBe("0.9569 0.9451 0.9176 rg");
    const [r, g, b] = op.split(" ").slice(0, 3).map((n) => Math.round(Number(n) * 255));
    expect([r, g, b]).toEqual([244, 241, 234]);
  });

  it("is what jsPDF`s two-decimal setFillColor cannot do: it would round-trip one level off", () => {
    const twoDecimals = [244, 241, 234].map((c) => Math.round(Number((c / 255).toFixed(2)) * 255));
    expect(twoDecimals).toEqual([245, 242, 235]);
  });
});

describe("exportThermalRollToPdf", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("captures the target and saves exactly one A4 PDF page", async () => {
    const pdf = pdfSpies();
    const jsPdfMock = vi.fn().mockImplementation(() => pdf);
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
    expect(pdf.addImage).toHaveBeenCalledTimes(1);
    expect(pdf.addPage).not.toHaveBeenCalled();
    expect(pdf.save).toHaveBeenCalledWith("faxroll-house-of-tudor.pdf");
    expect(res.pageCount).toBe(1);
    expect(res.widthMm).toBe(210);
    expect(res.heightMm).toBeLessThanOrEqual(297);
  });

  it("paints the full A4 page thermal and places the mindmap 10mm after the text", async () => {
    const pdf = pdfSpies();
    vi.doMock("jspdf", () => ({
      jsPDF: vi.fn().mockImplementation(() => pdf),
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

    const result = await exportThermalRollToPdf(element, "House of Tudor", mindmap);

    expect(pdf.setFillColor).toHaveBeenCalledWith(244, 241, 234);
    expect(pdf.internal.write).toHaveBeenCalledWith("0.9569 0.9451 0.9176 rg");
    expect(pdf.rect).toHaveBeenCalledWith(0, 0, 210, 297, "F");
    // the page is painted before any image is placed on it
    const rectOrder = pdf.rect.mock.invocationCallOrder[0];
    const exactOrder = pdf.internal.write.mock.invocationCallOrder[0];
    expect(pdf.setFillColor.mock.invocationCallOrder[0]).toBeLessThan(exactOrder);
    expect(exactOrder).toBeLessThan(rectOrder);
    expect(rectOrder).toBeLessThan(pdf.addImage.mock.invocationCallOrder[0]);
    expect(mindmap.toDataURL).toHaveBeenCalledWith("image/png");
    expect(pdf.addImage).toHaveBeenCalledTimes(2);
    expect(pdf.addImage.mock.calls[0][0]).toBe("data:image/png;base64,TEXT");
    expect(pdf.addImage.mock.calls[1][0]).toBe("data:image/png;base64,MINDMAP");

    const textBottom = pdf.addImage.mock.calls[0][3] + pdf.addImage.mock.calls[0][5];
    const mindmapTop = pdf.addImage.mock.calls[1][3];
    // 10 mm after the last line: the capture's own bottom padding is subtracted
    const bottomPadMm = (EXPORT_TARGET_BOTTOM_PADDING_PX / EXPORT_TARGET_WIDTH_PX) * (210 - 2 * 8);
    expect(mindmapTop - (textBottom - bottomPadMm)).toBeCloseTo(10, 6);
    // the mindmap lines up with the text column (the capture has side padding)
    const contentWidth = 210 - 2 * 8;
    const inset = (EXPORT_TARGET_PADDING_PX / EXPORT_TARGET_WIDTH_PX) * contentWidth;
    expect(pdf.addImage.mock.calls[1][2]).toBeCloseTo(8 + inset, 6);
    expect(pdf.addImage.mock.calls[1][4]).toBeCloseTo(contentWidth - 2 * inset, 6);
    expect(pdf.addImage.mock.calls[1][3] + pdf.addImage.mock.calls[1][5]).toBeLessThanOrEqual(289);
    expect(pdf.addPage).not.toHaveBeenCalled();
    expect(result.pageCount).toBe(1);
    expect(result.mindmapIncluded).toBe(true);
    expect(result.heightMm).toBeLessThanOrEqual(297);
  });

  it("rejects text and mindmap content that cannot fit naturally on one A4 page", async () => {
    const pdf = pdfSpies();
    vi.doMock("html2canvas", () => ({
      default: vi.fn().mockResolvedValue({
        width: 1312,
        height: 1900,
        toDataURL: () => "data:image/png;base64,FAKE",
      }),
    }));
    vi.doMock("jspdf", () => ({
      jsPDF: vi.fn().mockImplementation(() => pdf),
    }));

    const { exportThermalRollToPdf } = await import("@/lib/exportPDF");
    const mindmap = document.createElement("canvas");
    mindmap.width = 1200;
    mindmap.height = 280;

    await expect(
      exportThermalRollToPdf(document.createElement("div"), "Overflow Test", mindmap)
    ).rejects.toThrow(/one-page A4 layout boundary/);
    expect(pdf.addImage).not.toHaveBeenCalled();
    expect(pdf.addPage).not.toHaveBeenCalled();
    expect(pdf.save).not.toHaveBeenCalled();
  });

  it("throws if a text-only capture exceeds one A4 page", async () => {
    const pdf = pdfSpies();
    vi.doMock("html2canvas", () => ({
      default: vi.fn().mockResolvedValue({
        width: 656,
        height: 1100,
        toDataURL: () => "data:image/png;base64,FAKE",
      }),
    }));
    vi.doMock("jspdf", () => ({
      jsPDF: vi.fn().mockImplementation(() => pdf),
    }));

    const { exportThermalRollToPdf } = await import("@/lib/exportPDF");

    await expect(
      exportThermalRollToPdf(document.createElement("div"), "Overflow Test")
    ).rejects.toThrow(/exceeds 1 A4 page/);
  });
});
