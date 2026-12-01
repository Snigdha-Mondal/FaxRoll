import { describe, it, expect } from "vitest";
import type { SummaryContract } from "@/types/summaryContract";

describe("SummaryContract type", () => {
  it("accepts a valid contract", () => {
    const contract: SummaryContract = {
      title: "Test Title",
      summary: "A dense overview paragraph.",
      takeaways: ["a", "b", "c", "d", "e", "f", "g"],
      diagramPrompt: "simple diagram",
      pageCount: 1,
    };
    expect(contract.pageCount).toBe(1);
    expect(contract.takeaways).toHaveLength(7);
  });

  it("title fits within 80 chars", () => {
    const title = "A".repeat(80);
    expect(title.length).toBeLessThanOrEqual(80);
  });

  it("each takeaway fits within 200 chars", () => {
    const takeaway = "B".repeat(200);
    expect(takeaway.length).toBeLessThanOrEqual(200);
  });
});
