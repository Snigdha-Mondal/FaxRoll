"use client";

import { forwardRef } from "react";
import type { SummaryContract } from "@/types/summaryContract";
import RollHeader from "./RollHeader";
import TitleBlock from "./TitleBlock";
import TakeawayList from "./TakeawayList";
import DiagramCanvas from "./DiagramCanvas";

interface ThermalRollProps {
  contract: SummaryContract;
  /** When true the roll is fully visible (no clip animation) */
  revealed?: boolean;
}

/**
 * The thermal paper roll.
 * Background: #F4F1EA (off-white paper)
 * Fixed-height export container with overflow:hidden enforces the 1-page guarantee.
 * The forwardRef allows ExportButton (Phase 6) to capture this element with html2canvas.
 */
const ThermalRoll = forwardRef<HTMLDivElement, ThermalRollProps>(
  ({ contract, revealed = true }, ref) => {
    return (
      /* Fax slot outer chrome */
      <div className="w-full rounded-sm shadow-[inset_0_2px_8px_rgba(0,0,0,0.6)] bg-zinc-800 p-2">
        {/* Paper roll — fixed height export container */}
        <div
          ref={ref}
          data-testid="thermal-roll"
          className={[
            "bg-paper w-full overflow-hidden",
            "transition-all duration-300",
            revealed ? "opacity-100" : "opacity-0",
          ].join(" ")}
          style={{
            /* Fixed height: A4 proportion at 640px wide ≈ 905px,
               but we keep it tighter for screen readability */
            minHeight: "480px",
            maxHeight: "480px",
          }}
        >
          {/* Inner padding — matches PDF export margins */}
          <div className="px-6 pt-5 pb-4 h-full flex flex-col">
            <RollHeader />
            <TitleBlock title={contract.title} />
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
