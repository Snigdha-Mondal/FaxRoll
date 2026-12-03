import { describe, expect, it } from "vitest";
import {
  PAPER_TEXTURE_LAYOUT,
  layoutContractCanvas,
} from "@/lib/paperTexture";
import {
  MINDMAP_CANVAS_HEIGHT,
  MINDMAP_CANVAS_WIDTH,
} from "@/lib/mindmapCanvas";
import type { SummaryContract } from "@/types/summaryContract";

function measuringContext(): CanvasRenderingContext2D {
  const context = {
    font: "12px 'Courier New'",
    measureText(text: string) {
      const size = Number.parseFloat(this.font.match(/(\d+(?:\.\d+)?)px/)?.[1] ?? "12");
      return { width: text.length * size * 0.6 } as TextMetrics;
    },
  };
  return context as unknown as CanvasRenderingContext2D;
}

function contractWith(summary: string, takeaways: string[]): SummaryContract {
  return {
    title: "Thermal layout",
    summary,
    takeaways,
    mindmap: {
      center: "FaxRoll",
      branches: [
        { label: "Source one" },
        { label: "Source two" },
        { label: "Source three" },
        { label: "Source four" },
      ],
    },
    pageCount: 1,
  };
}

describe("paper texture layout", () => {
  it("places the mindmap heading exactly 28px after the final takeaway", () => {
    const layout = layoutContractCanvas(
      measuringContext(),
      contractWith("Short overview.", Array(7).fill("Short takeaway."))
    );

    expect(layout.mindmapHeadingY - layout.finalTakeawayBottomY).toBe(28);
    expect(layout.mindmapY - layout.mindmapHeadingY).toBe(16);
    // The diagram keeps its natural aspect directly under the heading instead of
    // being stretched to the page bottom (which re-created a gap inside the canvas).
    const contentWidth = PAPER_TEXTURE_LAYOUT.width - PAPER_TEXTURE_LAYOUT.padding * 2;
    expect(layout.mindmapHeight).toBe(
      Math.round((contentWidth * MINDMAP_CANVAS_HEIGHT) / MINDMAP_CANVAS_WIDTH)
    );
    expect(layout.mindmapY + layout.mindmapHeight).toBeLessThanOrEqual(
      PAPER_TEXTURE_LAYOUT.height - PAPER_TEXTURE_LAYOUT.padding
    );
  });

  it("moves the mindmap down with longer takeaways without exceeding one page", () => {
    const shortLayout = layoutContractCanvas(
      measuringContext(),
      contractWith("Overview.", Array(7).fill("Brief point."))
    );
    const maximumLayout = layoutContractCanvas(
      measuringContext(),
      contractWith("S".repeat(400), Array(7).fill("T".repeat(200)))
    );

    expect(maximumLayout.mindmapHeadingY).toBeGreaterThan(shortLayout.mindmapHeadingY);
    expect(maximumLayout.mindmapHeadingY - maximumLayout.finalTakeawayBottomY).toBe(28);
    expect(maximumLayout.mindmapHeight).toBeGreaterThanOrEqual(130);
    expect(maximumLayout.mindmapY + maximumLayout.mindmapHeight).toBeLessThanOrEqual(
      PAPER_TEXTURE_LAYOUT.height - PAPER_TEXTURE_LAYOUT.padding
    );
  });

  it("uses larger body type and line spacing than the previous 11px texture", () => {
    expect(PAPER_TEXTURE_LAYOUT.sectionHeadingFontSize).toBe(11);
    expect(PAPER_TEXTURE_LAYOUT.bodyFontSize).toBe(12);
    expect(PAPER_TEXTURE_LAYOUT.summaryLineHeight).toBeGreaterThan(14);
    expect(PAPER_TEXTURE_LAYOUT.takeawayLineHeight).toBeGreaterThan(13);
  });
});
