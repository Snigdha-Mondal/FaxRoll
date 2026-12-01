"use client";

import { forwardRef } from "react";
import type { SummaryContract } from "@/types/summaryContract";
import RollHeader from "./RollHeader";
import TitleBlock from "./TitleBlock";
import SummaryBlock from "./SummaryBlock";
import TakeawayList from "./TakeawayList";
import DiagramCanvas from "./DiagramCanvas";

/** Total reveal steps: header(1) + title(1) + summary(1) + 7 takeaways + diagram(1) */
export const TOTAL_ROLL_STEPS = 11;

/** Export sheet dimensions matching A4 ratio (210:297 -> 656x927, <= 297mm). */
export const ROLL_WIDTH_PX = 656;
export const ROLL_HEIGHT_PX = 927;

interface ThermalRollProps {
  contract: SummaryContract;
  revealed?: boolean;
  /** Progressive reveal count (1..11). Defaults to all steps visible. */
  visibleSteps?: number;
}

/**
 * The thermal paper roll.
 * Fixed-height A4-proportioned export container with overflow:hidden enforces
 * the 1-page guarantee. forwardRef allows ExportButton to capture with html2canvas.
 */
const ThermalRoll = forwardRef<HTMLDivElement, ThermalRollProps>(
  ({ contract, revealed = true, visibleSteps = TOTAL_ROLL_STEPS }, ref) => {
    const isComplete = visibleSteps >= TOTAL_ROLL_STEPS;
    const visibleTakeaways = Math.max(0, visibleSteps - 3);
    const partialHeight = Math.min(
      ROLL_HEIGHT_PX,
      Math.max(120, Math.round((visibleSteps / TOTAL_ROLL_STEPS) * ROLL_HEIGHT_PX))
    );

    return (
      <div className="w-full overflow-x-auto rounded-sm shadow-[inset_0_2px_8px_rgba(0,0,0,0.6)] bg-zinc-800 p-2">
        <div
          ref={ref}
          data-testid="thermal-roll"
          className={[
            "bg-paper mx-auto overflow-hidden transition-all duration-200",
            revealed ? "opacity-100" : "opacity-0",
          ].join(" ")}
          style={{
            width: `${ROLL_WIDTH_PX}px`,
            minHeight: isComplete ? `${ROLL_HEIGHT_PX}px` : `${partialHeight}px`,
            maxHeight: `${ROLL_HEIGHT_PX}px`,
          }}
        >
          <div className="p-6 h-full flex flex-col">
            {visibleSteps >= 1 && <RollHeader />}
            {visibleSteps >= 2 && <TitleBlock title={contract.title} />}
            {visibleSteps >= 3 && <SummaryBlock summary={contract.summary} />}
            {visibleSteps >= 4 && (
              <TakeawayList
                takeaways={contract.takeaways}
                visibleCount={visibleTakeaways}
              />
            )}
            {visibleSteps >= TOTAL_ROLL_STEPS && (
              <div className="mt-auto pt-2">
                <DiagramCanvas prompt={contract.diagramPrompt} />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
);

ThermalRoll.displayName = "ThermalRoll";
export default ThermalRoll;
