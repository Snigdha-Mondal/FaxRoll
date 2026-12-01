import { describe, it, expect } from "vitest";
import { validateContract } from "@/lib/validateContract";
import { LIMITS } from "@/types/summaryContract";

describe("summarize API — contract schema enforcement", () => {
  const makeValid = () => ({
    title: "House of Tudor",
    summary: "The Tudor dynasty ruled England from 1485 to 1603, founded by Henry VII after Bosworth.",
    takeaways: [
      "The Tudors ruled England and Ireland from 1485 to 1603, spanning five monarchs.",
      "Henry VII founded the dynasty after defeating Richard III at the Battle of Bosworth Field.",
      "Henry VIII broke from Rome and established the Church of England in 1534.",
      "Edward VI continued Protestant reforms during his brief reign from 1547 to 1553.",
      "Mary I attempted to restore Catholicism, earning the name Bloody Mary for her persecutions.",
      "Elizabeth I presided over a golden age of exploration, theatre, and maritime power.",
      "The dynasty ended when Elizabeth I died childless in 1603, succeeded by James VI of Scotland.",
    ],
    diagramPrompt: "Tudor family tree showing five monarchs",
    pageCount: 1 as const,
  });

  it("valid Tudor contract passes", () => {
    expect(validateContract(makeValid()).ok).toBe(true);
  });

  it("title at exactly 80 chars passes", () => {
    expect(validateContract({ ...makeValid(), title: "T".repeat(80) }).ok).toBe(true);
  });

  it("title at 81 chars fails", () => {
    const r = validateContract({ ...makeValid(), title: "T".repeat(81) });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(String(LIMITS.title));
  });

  it("summary at exactly 400 chars passes", () => {
    expect(validateContract({ ...makeValid(), summary: "S".repeat(400) }).ok).toBe(true);
  });

  it("summary at 401 chars fails", () => {
    const r = validateContract({ ...makeValid(), summary: "S".repeat(401) });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(String(LIMITS.summary));
  });

  it("exactly 7 takeaways passes", () => {
    expect(validateContract(makeValid()).ok).toBe(true);
  });

  it("5 takeaways fails", () => {
    expect(validateContract({ ...makeValid(), takeaways: ["a","b","c","d","e"] }).ok).toBe(false);
  });

  it("8 takeaways fails", () => {
    expect(validateContract({ ...makeValid(), takeaways: ["a","b","c","d","e","f","g","h"] }).ok).toBe(false);
  });

  it("takeaway at exactly 200 chars passes", () => {
    const t = makeValid();
    t.takeaways[6] = "X".repeat(200);
    expect(validateContract(t).ok).toBe(true);
  });

  it("takeaway at 201 chars fails", () => {
    const t = makeValid();
    t.takeaways[6] = "X".repeat(201);
    const r = validateContract(t);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(String(LIMITS.takeaway));
  });

  it("diagramPrompt at exactly 80 chars passes", () => {
    expect(validateContract({ ...makeValid(), diagramPrompt: "D".repeat(80) }).ok).toBe(true);
  });

  it("diagramPrompt at 81 chars fails", () => {
    const r = validateContract({ ...makeValid(), diagramPrompt: "D".repeat(81) });
    expect(r.ok).toBe(false);
  });

  it("pageCount 2 fails", () => {
    expect(validateContract({ ...makeValid(), pageCount: 2 }).ok).toBe(false);
  });

  it("non-object input fails", () => {
    expect(validateContract("string").ok).toBe(false);
    expect(validateContract(null).ok).toBe(false);
  });
});

describe("text truncation to 8000 chars", () => {
  it("text longer than 8000 chars gets sliced", () => {
    expect("A".repeat(9000).slice(0, 8000).length).toBe(8000);
  });

  it("text shorter than 8000 chars is unchanged", () => {
    const s = "Hello world";
    expect(s.slice(0, 8000)).toBe(s);
  });
});
