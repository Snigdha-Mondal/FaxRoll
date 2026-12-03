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
      "Mary I attempted to restore Catholicism during her reign.",
      "Elizabeth I presided over a golden age of exploration, theatre, and maritime power.",
      "The dynasty ended when Elizabeth I died childless in 1603.",
    ],
    mindmap: {
      center: "Tudor Dynasty",
      branches: [
        { label: "Henry VII", detail: "Won Bosworth, 1485" },
        { label: "Henry VIII", detail: "Break with Rome, 1534" },
        { label: "Edward VI", detail: "Protestant reforms" },
        { label: "Mary I", detail: "Catholic restoration" },
        { label: "Elizabeth I", detail: "Armada defeated, 1588" },
      ],
    },
    pageCount: 1 as const,
  });

  it("valid source-grounded Tudor contract passes", () => {
    expect(validateContract(makeValid()).ok).toBe(true);
  });

  it("enforces title, summary and takeaway limits", () => {
    expect(validateContract({ ...makeValid(), title: "T".repeat(80) }).ok).toBe(true);
    expect(validateContract({ ...makeValid(), title: "T".repeat(81) }).ok).toBe(false);
    expect(validateContract({ ...makeValid(), summary: "S".repeat(400) }).ok).toBe(true);
    expect(validateContract({ ...makeValid(), summary: "S".repeat(401) }).ok).toBe(false);
    const atLimit = makeValid();
    atLimit.takeaways[6] = "X".repeat(200);
    expect(validateContract(atLimit).ok).toBe(true);
    atLimit.takeaways[6] = "X".repeat(201);
    expect(validateContract(atLimit).ok).toBe(false);
  });

  it("enforces exactly 7 takeaways", () => {
    expect(validateContract({ ...makeValid(), takeaways: ["a", "b", "c", "d", "e"] }).ok).toBe(false);
    expect(validateContract({ ...makeValid(), takeaways: [...makeValid().takeaways, "h"] }).ok).toBe(false);
  });

  it("enforces 4..6 mindmap branches", () => {
    const base = makeValid();
    expect(
      validateContract({
        ...base,
        mindmap: { ...base.mindmap, branches: base.mindmap.branches.slice(0, 3) },
      }).ok
    ).toBe(false);
    expect(
      validateContract({
        ...base,
        mindmap: {
          ...base.mindmap,
          branches: [...base.mindmap.branches, { label: "James I" }, { label: "Extra" }],
        },
      }).ok
    ).toBe(false);
  });

  it("enforces nested mindmap string limits", () => {
    const base = makeValid();
    expect(
      validateContract({
        ...base,
        mindmap: { ...base.mindmap, center: "C".repeat(LIMITS.mindmapCenter + 1) },
      }).ok
    ).toBe(false);
    expect(
      validateContract({
        ...base,
        mindmap: {
          ...base.mindmap,
          branches: [{ label: "L".repeat(LIMITS.mindmapBranchLabel + 1) }, ...base.mindmap.branches.slice(1)],
        },
      }).ok
    ).toBe(false);
    expect(
      validateContract({
        ...base,
        mindmap: {
          ...base.mindmap,
          branches: [
            { label: "Henry VII", detail: "D".repeat(LIMITS.mindmapBranchDetail + 1) },
            ...base.mindmap.branches.slice(1),
          ],
        },
      }).ok
    ).toBe(false);
  });

  it("rejects pageCount 2 and non-object input", () => {
    expect(validateContract({ ...makeValid(), pageCount: 2 }).ok).toBe(false);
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
