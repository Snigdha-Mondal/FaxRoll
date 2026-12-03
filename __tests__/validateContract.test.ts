import { describe, it, expect } from "vitest";
import { normalizeContract, validateContract } from "@/lib/validateContract";
import { LIMITS } from "@/types/summaryContract";

describe("validateContract", () => {
  const valid = {
    title: "Test Title",
    summary: "A dense overview of the document content.",
    takeaways: ["a", "b", "c", "d", "e", "f", "g"],
    mindmap: {
      center: "Test Topic",
      branches: [
        { label: "Origin", detail: "First recorded fact" },
        { label: "People", detail: "Named source actors" },
        { label: "Process", detail: "Documented mechanism" },
        { label: "Outcome", detail: "Reported result" },
      ],
    },
    pageCount: 1,
  };

  it("accepts a valid contract with 4 mindmap branches", () => {
    expect(validateContract(valid).ok).toBe(true);
  });

  it("accepts 6 mindmap branches", () => {
    const branches = [
      ...valid.mindmap.branches,
      { label: "Date", detail: "Source date" },
      { label: "Place", detail: "Source location" },
    ];
    expect(validateContract({ ...valid, mindmap: { ...valid.mindmap, branches } }).ok).toBe(true);
  });

  it("rejects null and arrays", () => {
    expect(validateContract(null).ok).toBe(false);
    expect(validateContract([]).ok).toBe(false);
  });

  it("rejects missing title or summary", () => {
    expect(validateContract({ ...valid, title: undefined }).ok).toBe(false);
    expect(validateContract({ ...valid, summary: undefined }).ok).toBe(false);
  });

  it("rejects title or summary over limits", () => {
    expect(validateContract({ ...valid, title: "A".repeat(81) }).ok).toBe(false);
    expect(validateContract({ ...valid, summary: "A".repeat(401) }).ok).toBe(false);
  });

  it("requires exactly 7 takeaways and enforces their limit", () => {
    expect(validateContract({ ...valid, takeaways: ["a", "b", "c", "d", "e"] }).ok).toBe(false);
    expect(validateContract({ ...valid, takeaways: [...valid.takeaways, "h"] }).ok).toBe(false);
    expect(
      validateContract({
        ...valid,
        takeaways: ["a", "b", "c", "d", "e", "f", "B".repeat(201)],
      }).ok
    ).toBe(false);
  });

  it("requires mindmap object, non-empty center and 4..6 branches", () => {
    expect(validateContract({ ...valid, mindmap: undefined }).ok).toBe(false);
    expect(validateContract({ ...valid, mindmap: { center: "", branches: valid.mindmap.branches } }).ok).toBe(false);
    expect(
      validateContract({ ...valid, mindmap: { center: "Topic", branches: valid.mindmap.branches.slice(0, 3) } }).ok
    ).toBe(false);
    expect(
      validateContract({
        ...valid,
        mindmap: {
          center: "Topic",
          branches: [...valid.mindmap.branches, { label: "Five" }, { label: "Six" }, { label: "Seven" }],
        },
      }).ok
    ).toBe(false);
  });

  it("enforces mindmap center, label and detail limits", () => {
    expect(
      validateContract({ ...valid, mindmap: { ...valid.mindmap, center: "C".repeat(25) } }).ok
    ).toBe(false);
    expect(
      validateContract({
        ...valid,
        mindmap: {
          ...valid.mindmap,
          branches: [{ label: "L".repeat(27) }, ...valid.mindmap.branches.slice(1)],
        },
      }).ok
    ).toBe(false);
    expect(
      validateContract({
        ...valid,
        mindmap: {
          ...valid.mindmap,
          branches: [{ label: "Origin", detail: "D".repeat(29) }, ...valid.mindmap.branches.slice(1)],
        },
      }).ok
    ).toBe(false);
  });

  it("rejects malformed branch types and accepts omitted detail", () => {
    expect(
      validateContract({
        ...valid,
        mindmap: { ...valid.mindmap, branches: ["bad", ...valid.mindmap.branches.slice(1)] },
      }).ok
    ).toBe(false);
    expect(
      validateContract({
        ...valid,
        mindmap: {
          ...valid.mindmap,
          branches: [{ label: "Origin", detail: 42 }, ...valid.mindmap.branches.slice(1)],
        },
      }).ok
    ).toBe(false);
    expect(
      validateContract({
        ...valid,
        mindmap: {
          ...valid.mindmap,
          branches: [{ label: "Origin" }, ...valid.mindmap.branches.slice(1)],
        },
      }).ok
    ).toBe(true);
  });

  it("rejects pageCount !== 1", () => {
    expect(validateContract({ ...valid, pageCount: 2 }).ok).toBe(false);
  });

  it("normalizes minor overlong strings including nested mindmap text", () => {
    const normalized = normalizeContract({
      ...valid,
      title: "Title ".repeat(20),
      summary: "Summary word ".repeat(40),
      takeaways: Array.from({ length: 7 }, () => "Takeaway detail ".repeat(18)),
      mindmap: {
        center: "Central topic with too much text",
        branches: valid.mindmap.branches.map((branch) => ({
          label: `${branch.label} with a long factual label`,
          detail: `${branch.detail} with extra factual detail`,
        })),
      },
    });
    const result = validateContract(normalized);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.contract.title.length).toBeLessThanOrEqual(LIMITS.title);
      expect(result.contract.summary.length).toBeLessThanOrEqual(LIMITS.summary);
      expect(result.contract.mindmap.center.length).toBeLessThanOrEqual(LIMITS.mindmapCenter);
      for (const takeaway of result.contract.takeaways) {
        expect(takeaway.length).toBeLessThanOrEqual(LIMITS.takeaway);
      }
      for (const branch of result.contract.mindmap.branches) {
        expect(branch.label.length).toBeLessThanOrEqual(LIMITS.mindmapBranchLabel);
        expect(branch.detail?.length ?? 0).toBeLessThanOrEqual(LIMITS.mindmapBranchDetail);
      }
    }
  });
});
