"use client";

import { forwardRef } from "react";
import type { SummaryContract } from "@/types/summaryContract";
import RollHeader from "./RollHeader";
import TitleBlock from "./TitleBlock";
import SummaryBlock from "./SummaryBlock";
import TakeawayList from "./TakeawayList";
import DiagramCanvas from "./DiagramCanvas";

/** Total feed steps: diagram(1) + 7 takeaways(2..8) + summary(9) + title(10) + header(11) */
export const TOTAL_ROLL_STEPS = 11;

/** Export sheet dimensions matching A4 ratio (210:297 -> 656x927, <= 297mm). */
export const ROLL_WIDTH_PX = 656;
export const ROLL_HEIGHT_PX = 927;

interface ThermalRollProps {
  contract: SummaryContract;
  revealed?: boolean;
  /** Optional line visibility count (defaults to all steps visible). */
  visibleSteps?: number;
}

/**
 * The strict 1-page thermal fax sheet.
 * Top-to-bottom layout: VT323 header -> handwritten title -> overview ->
 * 7 handwritten takeaways -> Atkinson-dithered diagram at the bottom.
 * Fixed 656x927 dimensions with overflow:hidden enforce the 1-page A4 guarantee.
 */
const ThermalRoll = forwardRef<HTMLDivElement, ThermalRollProps>(
  ({ contract, revealed = true, visibleSteps = TOTAL_ROLL_STEPS }, ref) => {
    const showAll = visibleSteps >= TOTAL_ROLL_STEPS;

    return (
      <div
        ref={ref}
        data-testid="thermal-roll"
        className={[
          "bg-paper text-zinc-900 overflow-hidden shadow-[0_14px_30px_rgba(0,0,0,0.45)] border border-[#d6cfbe] transition-opacity duration-200",
          revealed ? "opacity-100" : "opacity-0",
        ].join(" ")}
        style={{
          width: `${ROLL_WIDTH_PX}px`,
          minHeight: `${ROLL_HEIGHT_PX}px`,
          maxHeight: `${ROLL_HEIGHT_PX}px`,
        }}
      >
        <div className="p-6 h-full flex flex-col">
          <RollHeader />
          <TitleBlock title={contract.title} />
          <SummaryBlock summary={contract.summary} />
          <TakeawayList
            takeaways={contract.takeaways}
            visibleCount={showAll ? 7 : 7}
          />
          <div className="mt-auto pt-2">
            <DiagramCanvas prompt={contract.diagramPrompt} />
          </div>
        </div>
      </div>
    );
  }
);

ThermalRoll.displayName = "ThermalRoll";
export default ThermalRoll;
