"use client";

import { useState, useEffect, type RefObject } from "react";
import type { SummaryContract } from "@/types/summaryContract";
import type { FaxStatus } from "./StatusText";
import ThermalRoll, {
  ROLL_HEIGHT_PX,
  ROLL_WIDTH_PX,
  TOTAL_ROLL_STEPS,
} from "./ThermalRoll";

interface PaperExitSlotProps {
  contract: SummaryContract;
  status: FaxStatus;
  visibleSteps: number;
  exportRef: RefObject<HTMLDivElement>;
}

/**
 * TranslateY percentages for bottom-slot emergence:
 * Step 0 hides 100% of the sheet above the slot lip;
 * Step 1 pushes out the bottom ~22% (DiagramCanvas first);
 * Steps 2..11 gradually feed out takeaways 7->1, summary, title, and header last.
 */
const FEED_TRANSLATE_Y = [
  "-100%",
  "-78%",
  "-71%",
  "-64%",
  "-57%",
  "-50%",
  "-43%",
  "-36%",
  "-29%",
  "-18%",
  "-9%",
  "0%",
] as const;

/**
 * Handles the bottom-slot line-by-line paper feed, angled desk resting pose (-6deg),
 * click-to-straighten centered reading modal, and upright offscreen A4 export target.
 */
export default function PaperExitSlot({
  contract,
  status,
  visibleSteps,
  exportRef,
}: PaperExitSlotProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const isDone = status === "done";
  const clampedStep = Math.max(0, Math.min(visibleSteps, TOTAL_ROLL_STEPS));
  const translateY = FEED_TRANSLATE_Y[clampedStep];

  // Reset modal if a new fax starts
  useEffect(() => {
    if (!isDone) setIsExpanded(false);
  }, [isDone]);

  // Close reading overlay on Escape key
  useEffect(() => {
    if (!isExpanded) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setIsExpanded(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isExpanded]);

  return (
    <>
      {/* Bottom-slot exit chute: overflow:hidden clips unprinted paper inside the machine */}
      <div
        className={[
          "w-full flex flex-col items-center pt-1 pb-12",
          isDone ? "overflow-visible" : "overflow-hidden",
        ].join(" ")}
        data-testid="paper-exit-chute"
      >
        <div
          role={isDone ? "button" : undefined}
          tabIndex={isDone ? 0 : undefined}
          aria-label={
            isDone ? "Click fax sheet to straighten and read" : undefined
          }
          onClick={() => {
            if (isDone) setIsExpanded(true);
          }}
          onKeyDown={(e) => {
            if (isDone && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              setIsExpanded(true);
            }
          }}
          data-testid="desk-paper-trigger"
          className={[
            "relative origin-top",
            "w-[328px] h-[464px] sm:w-[472px] sm:h-[667px]",
            "transition-all duration-500 ease-[cubic-bezier(0.22,1.15,0.36,1)]",
            isDone
              ? "cursor-pointer -rotate-[6deg] hover:-rotate-[3deg] hover:-translate-y-1"
              : "pointer-events-none",
            isExpanded ? "opacity-0 scale-95 pointer-events-none" : "opacity-100",
          ].join(" ")}
          style={{
            transform: isDone
              ? undefined
              : `translateY(${translateY})`,
          }}
        >
          {/* Scaled full-resolution ThermalRoll sheet */}
          <div
            className="origin-top-left scale-[0.5] sm:scale-[0.72]"
            style={{ width: `${ROLL_WIDTH_PX}px`, height: `${ROLL_HEIGHT_PX}px` }}
          >
            <ThermalRoll contract={contract} revealed />
          </div>

          {isDone && !isExpanded && (
            <div className="pointer-events-none absolute bottom-3 right-3 rounded-sm bg-zinc-900/85 px-2.5 py-1 font-mono text-[10px] tracking-widest text-[#f4f1ea] uppercase shadow-md">
              Click to straighten &amp; read
            </div>
          )}
        </div>
      </div>

      {/* Centered Straightened Reading Modal (0deg) over dimmed backdrop */}
      {isExpanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px] animate-fadeIn"
          onClick={() => setIsExpanded(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Straightened fax cheat sheet"
          data-testid="reading-backdrop"
        >
          <div
            className="relative max-h-[92vh] max-w-[95vw] overflow-y-auto rounded-sm shadow-[0_24px_60px_rgba(0,0,0,0.7)] animate-paperLift rotate-0"
            onClick={(e) => e.stopPropagation()}
            data-testid="reading-sheet"
          >
            <ThermalRoll contract={contract} revealed />
            <p className="mt-2 text-center font-mono text-[11px] tracking-widest text-zinc-200 uppercase">
              Click outside or press ESC to return sheet to desk
            </p>
          </div>
        </div>
      )}

      {/* Offscreen upright 656x927 export container so DOWNLOAD IT is never rotated/scaled */}
      <div
        className="fixed -left-[9999px] top-0 pointer-events-none"
        aria-hidden="true"
      >
        <ThermalRoll ref={exportRef} contract={contract} revealed />
      </div>
    </>
  );
}
