import { describe, it, expect } from "vitest";
import { validateContract } from "@/lib/validateContract";

describe("validateContract", () => {
  const valid = {
    title: "Test Title",
    takeaways: ["a", "b", "c", "d", "e"],
    diagramPrompt: "simple diagram",
    pageCount: 1,
  };

  it("accepts a valid contract", () => {
    const result = validateContract(valid);
    expect(result.ok).toBe(true);
  });

  it("rejects null", () => {
    const result = validateContract(null);
    expect(result.ok).toBe(false);
  });

  it("rejects missing title", () => {
    const result = validateContract({ ...valid, title: undefined });
    expect(result.ok).toBe(false);
  });

  it("rejects title over 60 chars", () => {
    const result = validateContract({ ...valid, title: "A".repeat(61) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/60/);
  });

  it("rejects takeaways with 4 items", () => {
    const result = validateContract({ ...valid, takeaways: ["a", "b", "c", "d"] });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/5/);
  });

  it("rejects takeaways with 6 items", () => {
    const result = validateContract({ ...valid, takeaways: ["a", "b", "c", "d", "e", "f"] });
    expect(result.ok).toBe(false);
  });

  it("rejects a takeaway over 120 chars", () => {
    const result = validateContract({
      ...valid,
      takeaways: ["a", "b", "c", "d", "B".repeat(121)],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/120/);
  });

  it("rejects diagramPrompt over 80 chars", () => {
    const result = validateContract({ ...valid, diagramPrompt: "X".repeat(81) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/80/);
  });

  it("rejects pageCount !== 1", () => {
    const result = validateContract({ ...valid, pageCount: 2 });
    expect(result.ok).toBe(false);
  });

  it("accepts title at exactly 60 chars", () => {
    const result = validateContract({ ...valid, title: "A".repeat(60) });
    expect(result.ok).toBe(true);
  });

  it("accepts a takeaway at exactly 120 chars", () => {
    const result = validateContract({
      ...valid,
      takeaways: ["a", "b", "c", "d", "A".repeat(120)],
    });
    expect(result.ok).toBe(true);
  });
});
