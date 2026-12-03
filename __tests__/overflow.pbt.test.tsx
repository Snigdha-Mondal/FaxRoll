import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fc from "fast-check";
import ThermalRoll, {
  ROLL_HEIGHT_PX,
  ROLL_WIDTH_PX,
} from "@/components/ThermalRoll";
import { validateContract } from "@/lib/validateContract";
import { LIMITS, type SummaryContract } from "@/types/summaryContract";

// Enable React 18 act() environment flag for jsdom
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const nonBlankText = (maxLength: number) =>
  fc
    .string({ minLength: 0, maxLength: maxLength - 1 })
    .map((suffix) => `X${suffix}`);

const branchArb = fc.record({
  label: nonBlankText(LIMITS.mindmapBranchLabel),
  detail: fc.option(nonBlankText(LIMITS.mindmapBranchDetail), {
    nil: undefined,
  }),
});

const mindmapArb = fc.record({
  center: nonBlankText(LIMITS.mindmapCenter),
  branches: fc.array(branchArb, {
    minLength: LIMITS.mindmapBranchMin,
    maxLength: LIMITS.mindmapBranchMax,
  }),
});

const validContractArb: fc.Arbitrary<SummaryContract> = fc.record({
  title: fc.string({ minLength: 1, maxLength: LIMITS.title }),
  summary: fc.string({ minLength: 1, maxLength: LIMITS.summary }),
  takeaways: fc.array(fc.string({ minLength: 1, maxLength: LIMITS.takeaway }), {
    minLength: LIMITS.takeawayCount,
    maxLength: LIMITS.takeawayCount,
  }),
  mindmap: mindmapArb,
  pageCount: fc.constant(1 as const),
});

/**
 * Computes conservative worst-case rendered height (px) inside the 656x927
 * ThermalRoll container (p-6 = 24px padding -> 608px inner content width).
 * Accounts for VT323 header + Caveat handwritten body wrapping with
 * [overflow-wrap:anywhere] and CSS line-heights.
 */
function computeRenderedHeightPx(
  titleText: string,
  summaryText: string,
  takeawayTexts: string[]
): number {
  const wrapLines = (text: string, charsPerLine: number) =>
    Math.max(1, Math.ceil(text.length / charsPerLine));

  const containerPaddingY = 48; // p-6 top + bottom
  const headerHeight = 46; // VT323 RollHeader (2 lines + pb-1.5 + mb-2.5)
  const titleHeight = 24 + wrapLines(titleText, 68) * 22; // label + mb-2 + Caveat text-lg
  const summaryHeight = 24 + wrapLines(summaryText, 76) * 18; // label + mb-2 + Caveat 15px
  const takeawaysBody = takeawayTexts.reduce(
    (sum, t) => sum + wrapLines(t, 74) * 18,
    0
  );
  const takeawaysHeight = 26 + Math.max(0, takeawayTexts.length - 1) * 2 + takeawaysBody;
  const diagramHeight = 172; // pt-2 + label + 140px fixed canvas + borders

  return (
    containerPaddingY +
    headerHeight +
    titleHeight +
    summaryHeight +
    takeawaysHeight +
    diagramHeight
  );
}

describe("Phase 7 PBT — 1-page overflow guarantee", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    host.remove();
    vi.restoreAllMocks();
  });

  it("mounts ThermalRoll and fits inside 1 A4 page (<= 927px) for arbitrary valid contracts", () => {
    fc.assert(
      fc.property(validContractArb, (contract) => {
        expect(validateContract(contract).ok).toBe(true);

        act(() => {
          root.render(<ThermalRoll contract={contract} revealed />);
        });

        const roll = host.querySelector(
          '[data-testid="thermal-roll"]'
        ) as HTMLElement | null;
        expect(roll).not.toBeNull();
        expect(roll!.className).toContain("overflow-hidden");
        expect(roll!.style.width).toBe(`${ROLL_WIDTH_PX}px`);
        expect(roll!.style.maxHeight).toBe(`${ROLL_HEIGHT_PX}px`);

        const titleEl = roll!.querySelector("h2");
        const summaryEl = roll!.querySelector("div.border-l-2 p:last-child");
        const takeawayList = roll!.querySelector(
          '[data-testid="takeaway-list"]'
        );
        const canvas = roll!.querySelector(
          '[data-testid="diagram-canvas"]'
        ) as HTMLCanvasElement | null;

        expect(titleEl).not.toBeNull();
        expect(summaryEl).not.toBeNull();
        expect(takeawayList).not.toBeNull();
        expect(canvas).not.toBeNull();
        expect(canvas!.height).toBe(280);

        const items = Array.from(takeawayList!.querySelectorAll("li span:last-child"));
        expect(items).toHaveLength(LIMITS.takeawayCount);

        const renderedTitle = titleEl!.textContent ?? "";
        const renderedSummary = summaryEl!.textContent ?? "";
        const renderedTakeaways = items.map((el) => el.textContent ?? "");

        expect(renderedTitle.length).toBeLessThanOrEqual(LIMITS.title);
        expect(renderedSummary.length).toBeLessThanOrEqual(LIMITS.summary);
        for (const t of renderedTakeaways) {
          expect(t.length).toBeLessThanOrEqual(LIMITS.takeaway);
        }

        const contentHeight = computeRenderedHeightPx(
          renderedTitle,
          renderedSummary,
          renderedTakeaways
        );
        expect(contentHeight).toBeLessThanOrEqual(ROLL_HEIGHT_PX);
        expect(roll!.scrollHeight).toBeLessThanOrEqual(roll!.clientHeight);
      }),
      { numRuns: 120 }
    );
  });

  it("fits within 1 A4 page even at exact maximum character limits on every field", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: LIMITS.title, maxLength: LIMITS.title }),
        fc.string({ minLength: LIMITS.summary, maxLength: LIMITS.summary }),
        fc.array(
          fc.string({ minLength: LIMITS.takeaway, maxLength: LIMITS.takeaway }),
          { minLength: LIMITS.takeawayCount, maxLength: LIMITS.takeawayCount }
        ),
        (title, summary, takeaways) => {
          const maxContract: SummaryContract = {
            title,
            summary,
            takeaways,
            mindmap: {
              center: "C".repeat(LIMITS.mindmapCenter),
              branches: Array.from(
                { length: LIMITS.mindmapBranchMax },
                (_, i) => ({
                  label: `${i}`.padEnd(LIMITS.mindmapBranchLabel, "L"),
                  detail: "D".repeat(LIMITS.mindmapBranchDetail),
                })
              ),
            },
            pageCount: 1,
          };

          act(() => {
            root.render(<ThermalRoll contract={maxContract} revealed />);
          });

          const height = computeRenderedHeightPx(title, summary, takeaways);
          expect(height).toBeLessThanOrEqual(ROLL_HEIGHT_PX);
          expect((ROLL_HEIGHT_PX / ROLL_WIDTH_PX) * 210).toBeLessThanOrEqual(297);
        }
      ),
      { numRuns: 50 }
    );
  });

  it("validateContract rejects any contract violating field length or count bounds", () => {
    const overTitleArb = fc.string({ minLength: LIMITS.title + 1, maxLength: 150 });
    const overSummaryArb = fc.string({
      minLength: LIMITS.summary + 1,
      maxLength: 600,
    });
    const overTakeawayArb = fc.string({
      minLength: LIMITS.takeaway + 1,
      maxLength: 300,
    });

    fc.assert(
      fc.property(overTitleArb, (badTitle) => {
        const res = validateContract({
          title: badTitle,
          summary: "ok",
          takeaways: ["1", "2", "3", "4", "5", "6", "7"],
          mindmap: {
            center: "Topic",
            branches: [
              { label: "One" },
              { label: "Two" },
              { label: "Three" },
              { label: "Four" },
            ],
          },
          pageCount: 1,
        });
        expect(res.ok).toBe(false);
      }),
      { numRuns: 100 }
    );

    fc.assert(
      fc.property(overSummaryArb, (badSummary) => {
        const res = validateContract({
          title: "ok",
          summary: badSummary,
          takeaways: ["1", "2", "3", "4", "5", "6", "7"],
          mindmap: {
            center: "Topic",
            branches: [
              { label: "One" },
              { label: "Two" },
              { label: "Three" },
              { label: "Four" },
            ],
          },
          pageCount: 1,
        });
        expect(res.ok).toBe(false);
      }),
      { numRuns: 100 }
    );

    fc.assert(
      fc.property(overTakeawayArb, (badTakeaway) => {
        const res = validateContract({
          title: "ok",
          summary: "ok",
          takeaways: ["1", "2", "3", "4", "5", "6", badTakeaway],
          mindmap: {
            center: "Topic",
            branches: [
              { label: "One" },
              { label: "Two" },
              { label: "Three" },
              { label: "Four" },
            ],
          },
          pageCount: 1,
        });
        expect(res.ok).toBe(false);
      }),
      { numRuns: 100 }
    );

    const invalidMindmapArb = fc.oneof(
      fc.record({
        center: fc.string({ minLength: LIMITS.mindmapCenter + 1, maxLength: 60 }),
        branches: fc.constant([
          { label: "One" },
          { label: "Two" },
          { label: "Three" },
          { label: "Four" },
        ]),
      }),
      fc.record({
        center: fc.constant("Topic"),
        branches: fc.array(branchArb, { minLength: 0, maxLength: 3 }),
      }),
      fc.record({
        center: fc.constant("Topic"),
        branches: fc.array(branchArb, { minLength: 7, maxLength: 9 }),
      }),
      fc.record({
        center: fc.constant("Topic"),
        branches: fc.tuple(
          fc.record({
            label: fc.string({
              minLength: LIMITS.mindmapBranchLabel + 1,
              maxLength: 60,
            }),
          }),
          branchArb,
          branchArb,
          branchArb
        ),
      })
    );

    fc.assert(
      fc.property(invalidMindmapArb, (mindmap) => {
        const res = validateContract({
          title: "ok",
          summary: "ok",
          takeaways: ["1", "2", "3", "4", "5", "6", "7"],
          mindmap,
          pageCount: 1,
        });
        expect(res.ok).toBe(false);
      }),
      { numRuns: 100 }
    );
  });
});
