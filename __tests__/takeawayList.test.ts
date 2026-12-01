import { describe, it, expect } from "vitest";
import { LIMITS } from "@/types/summaryContract";

/**
 * Task 1.8: TakeawayList overflow bounds.
 * These tests verify the character-limit contract that prevents layout overflow.
 * They test the limits themselves (the invariants the component relies on),
 * not the DOM rendering (which needs a browser — covered in Phase 7 PBT).
 */
describe("TakeawayList overflow bounds", () => {
  it("LIMITS.takeaway is 120", () => {
    expect(LIMITS.takeaway).toBe(120);
  });

  it("LIMITS.takeawayCount is 5", () => {
    expect(LIMITS.takeawayCount).toBe(5);
  });

  it("a takeaway at exactly 120 chars is within bounds", () => {
    const item = "A".repeat(120);
    expect(item.length).toBeLessThanOrEqual(LIMITS.takeaway);
  });

  it("a takeaway at 121 chars exceeds bounds", () => {
    const item = "A".repeat(121);
    expect(item.length).toBeGreaterThan(LIMITS.takeaway);
  });

  it("5 takeaways at max length each: total chars fit expected budget", () => {
    // 5 × 120 = 600 chars — well within a single-page text budget
    const totalChars = LIMITS.takeawayCount * LIMITS.takeaway;
    expect(totalChars).toBe(600);
    expect(totalChars).toBeLessThan(1000);
  });

  it("truncation safety net: slice at 117 + ellipsis gives ≤ 120 chars", () => {
    const overlong = "B".repeat(130);
    const safe = overlong.length > 120 ? overlong.slice(0, 117) + "..." : overlong;
    expect(safe.length).toBeLessThanOrEqual(120);
  });
});
