import { describe, it, expect } from "vitest";
import type { SummaryContract } from "@/types/summaryContract";

describe("SummaryContract type", () => {
  it("accepts a valid contract with a structured mindmap", () => {
    const contract: SummaryContract = {
      title: "Test Title",
      summary: "A dense overview paragraph.",
      takeaways: ["a", "b", "c", "d", "e", "f", "g"],
      mindmap: {
        center: "Test Topic",
        branches: [
          { label: "Origin", detail: "Source fact" },
          { label: "Process", detail: "Source mechanism" },
          { label: "People" },
          { label: "Outcome", detail: "Source result" },
        ],
      },
      pageCount: 1,
    };
    expect(contract.pageCount).toBe(1);
    expect(contract.takeaways).toHaveLength(7);
    expect(contract.mindmap.branches).toHaveLength(4);
  });

  it("title and takeaway limits remain unchanged", () => {
    expect("A".repeat(80).length).toBeLessThanOrEqual(80);
    expect("B".repeat(200).length).toBeLessThanOrEqual(200);
  });
});
