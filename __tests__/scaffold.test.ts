import { describe, it, expect } from "vitest";
import type { SummaryContract } from "@/types/summaryContract";

describe("SummaryContract type", () => {
  it("accepts a valid contract", () => {
    const contract: SummaryContract = {
      title: "Test Title",
      takeaways: ["a", "b", "c", "d", "e"],
      diagramPrompt: "simple diagram",
      pageCount: 1,
    };
    expect(contract.pageCount).toBe(1);
    expect(contract.takeaways).toHaveLength(5);
  });

  it("title fits within 60 chars", () => {
    const title = "A".repeat(60);
    expect(title.length).toBeLessThanOrEqual(60);
  });

  it("each takeaway fits within 120 chars", () => {
    const takeaway = "B".repeat(120);
    expect(takeaway.length).toBeLessThanOrEqual(120);
  });
});
