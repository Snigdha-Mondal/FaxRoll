import { describe, it, expect } from "vitest";
import { normalizeContract, validateContract } from "@/lib/validateContract";

describe("validateContract", () => {
  const valid = {
    title: "Test Title",
    summary: "A dense overview of the document content.",
    takeaways: ["a", "b", "c", "d", "e", "f", "g"],
    diagramPrompt: "simple diagram",
    pageCount: 1,
  };

  it("accepts a valid contract", () => {
    const result = validateContract(valid);
    expect(result.ok).toBe(true);
  });

  it("rejects null", () => {
    expect(validateContract(null).ok).toBe(false);
  });

  it("rejects missing title", () => {
    expect(validateContract({ ...valid, title: undefined }).ok).toBe(false);
  });

  it("rejects title over 80 chars", () => {
    const result = validateContract({ ...valid, title: "A".repeat(81) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/80/);
  });

  it("rejects missing summary", () => {
    expect(validateContract({ ...valid, summary: undefined }).ok).toBe(false);
  });

  it("rejects summary over 400 chars", () => {
    const result = validateContract({ ...valid, summary: "A".repeat(401) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/400/);
  });

  it("rejects takeaways with 5 items", () => {
    expect(validateContract({ ...valid, takeaways: ["a","b","c","d","e"] }).ok).toBe(false);
  });

  it("rejects takeaways with 8 items", () => {
    expect(validateContract({ ...valid, takeaways: ["a","b","c","d","e","f","g","h"] }).ok).toBe(false);
  });

  it("accepts exactly 7 takeaways", () => {
    expect(validateContract(valid).ok).toBe(true);
  });

  it("rejects a takeaway over 200 chars", () => {
    const result = validateContract({
      ...valid,
      takeaways: ["a","b","c","d","e","f","B".repeat(201)],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/200/);
  });

  it("rejects diagramPrompt over 80 chars", () => {
    const result = validateContract({ ...valid, diagramPrompt: "X".repeat(81) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/80/);
  });

  it("rejects pageCount !== 1", () => {
    expect(validateContract({ ...valid, pageCount: 2 }).ok).toBe(false);
  });

  it("accepts title at exactly 80 chars", () => {
    expect(validateContract({ ...valid, title: "A".repeat(80) }).ok).toBe(true);
  });

  it("accepts a takeaway at exactly 200 chars", () => {
    expect(validateContract({
      ...valid,
      takeaways: ["a","b","c","d","e","f","A".repeat(200)],
    }).ok).toBe(true);
  });

  it("normalizeContract clamps overlong diagramPrompt/summary/title/takeaways to LIMITS", () => {
    const overlong = {
      ...valid,
      title: "Title ".repeat(20),
      summary: "Summary word ".repeat(40),
      takeaways: Array.from({ length: 7 }, () => "Takeaway detail ".repeat(18)),
      diagramPrompt: "Timeline showing all five Tudor monarchs and their major reigns in detail",
    };
    const normalized = normalizeContract(overlong);
    const result = validateContract(normalized);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.contract.title.length).toBeLessThanOrEqual(80);
      expect(result.contract.summary.length).toBeLessThanOrEqual(400);
      expect(result.contract.diagramPrompt.length).toBeLessThanOrEqual(80);
      for (const t of result.contract.takeaways) {
        expect(t.length).toBeLessThanOrEqual(200);
      }
    }
  });
});
