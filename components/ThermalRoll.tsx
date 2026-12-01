"use client";

import { forwardRef } from "react";
import type { SummaryContract } from "@/types/summaryContract";
import RollHeader from "./RollHeader";
import TitleBlock from "./TitleBlock";
import SummaryBlock from "./SummaryBlock";
import TakeawayList from "./TakeawayList";
import DiagramCanvas from "./DiagramCanvas";

interface ThermalRollProps {
  contract: SummaryContract;
  revealed?: boolean;
}

/**
 * The thermal paper roll.
 * Fixed-height export container with overflow:hidden enforces the 1-page guarantee.
 * forwardRef allows ExportButton (Phase 6) to capture this with html2canvas.
 */
const ThermalRoll = forwardRef<HTMLDivElement, ThermalRollProps>(
  ({ contract, revealed = true }, ref) => {
    return (
      <div className="w-full rounded-sm shadow-[inset_0_2px_8px_rgba(0,0,0,0.6)] bg-zinc-800 p-2">
        <div
          ref={ref}
          data-testid="thermal-roll"
          className={[
            "bg-paper w-full overflow-hidden transition-all duration-300",
            revealed ? "opacity-100" : "opacity-0",
          ].join(" ")}
          style={{ minHeight: "560px", maxHeight: "560px" }}
        >
          <div className="px-6 pt-5 pb-4 h-full flex flex-col">
            <RollHeader />
            <TitleBlock title={contract.title} />
            <SummaryBlock summary={contract.summary} />
            <TakeawayList takeaways={contract.takeaways} />
            <DiagramCanvas prompt={contract.diagramPrompt} />
          </div>
        </div>
      </div>
    );
  }
);

ThermalRoll.displayName = "ThermalRoll";
export default ThermalRoll;
