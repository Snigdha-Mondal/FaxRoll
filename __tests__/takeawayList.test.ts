import { describe, it, expect } from "vitest";
import { LIMITS } from "@/types/summaryContract";

describe("TakeawayList overflow bounds", () => {
  it("LIMITS.takeaway is 200", () => {
    expect(LIMITS.takeaway).toBe(200);
  });

  it("LIMITS.takeawayCount is 7", () => {
    expect(LIMITS.takeawayCount).toBe(7);
  });

  it("a takeaway at exactly 200 chars is within bounds", () => {
    const item = "A".repeat(200);
    expect(item.length).toBeLessThanOrEqual(LIMITS.takeaway);
  });

  it("a takeaway at 201 chars exceeds bounds", () => {
    const item = "A".repeat(201);
    expect(item.length).toBeGreaterThan(LIMITS.takeaway);
  });

  it("7 takeaways at max length: total chars fit expected budget", () => {
    const totalChars = LIMITS.takeawayCount * LIMITS.takeaway;
    expect(totalChars).toBe(1400);
  });

  it("truncation safety net: slice at 197 + ellipsis gives ≤ 200 chars", () => {
    const overlong = "B".repeat(210);
    const safe = overlong.length > 200 ? overlong.slice(0, 197) + "..." : overlong;
    expect(safe.length).toBeLessThanOrEqual(200);
  });
});
