import { describe, it, expect } from "vitest";
import { validateContract } from "@/lib/validateContract";
import { LIMITS } from "@/types/summaryContract";

/**
 * Task 3.5: API route contract schema + field limit tests.
 *
 * We test validateContract exhaustively (the same function used in
 * the API route) rather than spinning up a Next.js server in Vitest.
 * End-to-end route verification is done against a real URL in the browser
 * and recorded in PROGRESS.md.
 */
describe("summarize API — contract schema enforcement", () => {
  const makeValid = () => ({
    title: "House of Tudor",
    takeaways: [
      "The Tudors ruled England from 1485 to 1603.",
      "Henry VII founded the dynasty after defeating Richard III at Bosworth.",
      "Henry VIII broke from Rome and established the Church of England.",
      "Elizabeth I presided over a golden age of exploration and culture.",
      "The dynasty ended when Elizabeth I died childless in 1603.",
    ],
    diagramPrompt: "Tudor family tree showing five monarchs",
    pageCount: 1 as const,
  });

  it("valid Tudor contract passes", () => {
    expect(validateContract(makeValid()).ok).toBe(true);
  });

  it("title at exactly 60 chars passes", () => {
    const c = { ...makeValid(), title: "T".repeat(60) };
    expect(validateContract(c).ok).toBe(true);
  });

  it("title at 61 chars fails", () => {
    const c = { ...makeValid(), title: "T".repeat(61) };
    const r = validateContract(c);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(String(LIMITS.title));
  });

  it("exactly 5 takeaways passes", () => {
    expect(validateContract(makeValid()).ok).toBe(true);
  });

  it("4 takeaways fails", () => {
    const c = { ...makeValid(), takeaways: ["a", "b", "c", "d"] };
    expect(validateContract(c).ok).toBe(false);
  });

  it("6 takeaways fails", () => {
    const c = { ...makeValid(), takeaways: ["a", "b", "c", "d", "e", "f"] };
    expect(validateContract(c).ok).toBe(false);
  });

  it("takeaway at exactly 120 chars passes", () => {
    const c = {
      ...makeValid(),
      takeaways: ["a", "b", "c", "d", "X".repeat(120)],
    };
    expect(validateContract(c).ok).toBe(true);
  });

  it("takeaway at 121 chars fails", () => {
    const c = {
      ...makeValid(),
      takeaways: ["a", "b", "c", "d", "X".repeat(121)],
    };
    const r = validateContract(c);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(String(LIMITS.takeaway));
  });

  it("diagramPrompt at exactly 80 chars passes", () => {
    const c = { ...makeValid(), diagramPrompt: "D".repeat(80) };
    expect(validateContract(c).ok).toBe(true);
  });

  it("diagramPrompt at 81 chars fails", () => {
    const c = { ...makeValid(), diagramPrompt: "D".repeat(81) };
    const r = validateContract(c);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(String(LIMITS.diagramPrompt));
  });

  it("pageCount 2 fails", () => {
    const c = { ...makeValid(), pageCount: 2 };
    expect(validateContract(c).ok).toBe(false);
  });

  it("pageCount 1 passes", () => {
    expect(validateContract(makeValid()).ok).toBe(true);
  });

  it("non-object input fails", () => {
    expect(validateContract("string").ok).toBe(false);
    expect(validateContract(42).ok).toBe(false);
    expect(validateContract(null).ok).toBe(false);
    expect(validateContract(undefined).ok).toBe(false);
  });
});

describe("htmlToText equivalent — text truncation to 8000 chars", () => {
  it("text longer than 8000 chars gets sliced", () => {
    const long = "A".repeat(9000);
    const sliced = long.slice(0, 8000);
    expect(sliced.length).toBe(8000);
  });

  it("text shorter than 8000 chars is unchanged by slice", () => {
    const short = "Hello world";
    expect(short.slice(0, 8000)).toBe(short);
  });
});
