"use client";

import { useState, useEffect, useRef, type RefObject } from "react";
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
 * Bottom-slot emergence percentages:
 * Step 0: 100% hidden above the bottom slot's overflow:hidden mask.
 * Step 1: bottom ~22% emerges first (DiagramCanvas first!).
 * Steps 2..11: takeaways 7->1, summary, title, and VT323 header feed out bottom-to-top.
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
 * Anchors the thermal sheet exclusively inside the bottom slot of /fax-machine.png.
 * Clips emerging paper via overflow:hidden while printing, rests at -6deg on the
 * wooden desk foreground when complete, and lifts cleanly to 0deg on click.
 */
export default function PaperExitSlot({
  contract,
  status,
  visibleSteps,
  exportRef,
}: PaperExitSlotProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const slotContainerRef = useRef<HTMLDivElement>(null);
  const [slotWidth, setSlotWidth] = useState(420);

  const isDone = status === "done";
  const clampedStep = Math.max(0, Math.min(visibleSteps, TOTAL_ROLL_STEPS));
  const translateY = FEED_TRANSLATE_Y[clampedStep];

  // Dynamically match the physical slot width in the 16:9 stage
  useEffect(() => {
    const el = slotContainerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setSlotWidth(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Reset modal if a new fax starts
  useEffect(() => {
    if (!isDone) setIsExpanded(false);
  }, [isDone]);

  // Close straightened reading view on Escape
  useEffect(() => {
    if (!isExpanded) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setIsExpanded(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isExpanded]);

  const sheetWidth = Math.max(180, Math.round(slotWidth * 0.9));
  const scale = sheetWidth / ROLL_WIDTH_PX;
  const sheetHeight = Math.round(ROLL_HEIGHT_PX * scale);

  return (
    <>
      {/* Fixed overflow:hidden paper exit mask anchored at top ~74% bottom slot */}
      <div
        ref={slotContainerRef}
        className={[
          "w-full flex justify-center pointer-events-auto",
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
            "relative origin-top transition-all duration-500 ease-[cubic-bezier(0.22,1.15,0.36,1)]",
            isDone
              ? "cursor-pointer -rotate-[6deg] hover:-rotate-[3deg] hover:-translate-y-1"
              : "pointer-events-none",
            isExpanded ? "opacity-0 scale-95 pointer-events-none" : "opacity-100",
          ].join(" ")}
          style={{
            width: `${sheetWidth}px`,
            height: `${sheetHeight}px`,
            transform: isDone ? undefined : `translateY(${translateY})`,
          }}
        >
          <div
            className="origin-top-left"
            style={{
              width: `${ROLL_WIDTH_PX}px`,
              height: `${ROLL_HEIGHT_PX}px`,
              transform: `scale(${scale})`,
            }}
          >
            <ThermalRoll contract={contract} revealed />
          </div>

          {isDone && !isExpanded && (
            <div className="pointer-events-none absolute bottom-2 right-2 rounded-sm bg-zinc-900/85 px-2 py-0.5 font-mono text-[10px] tracking-wider text-[#f4f1ea] uppercase shadow-md">
              Click sheet to read
            </div>
          )}
        </div>
      </div>

      {/* Straightened Centered Reading View (0deg) over dimmed backdrop */}
      {isExpanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px] animate-fadeIn pointer-events-auto"
          onClick={() => setIsExpanded(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Straightened fax cheat sheet"
          data-testid="reading-backdrop"
        >
          <div
            className="relative max-h-[92vh] max-w-[95vw] overflow-y-auto rounded-sm shadow-[0_24px_60px_rgba(0,0,0,0.75)] animate-paperLift rotate-0"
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

      {/* Offscreen upright 656x927 export container so DOWNLOAD IT exports pure A4 */}
      <div
        className="fixed -left-[9999px] top-0 pointer-events-none"
        aria-hidden="true"
      >
        <ThermalRoll ref={exportRef} contract={contract} revealed />
      </div>
    </>
  );
}
