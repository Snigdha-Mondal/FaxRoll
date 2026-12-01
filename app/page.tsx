"use client";

import { useState } from "react";
import DeskLayout from "@/components/DeskLayout";
import InputPanel from "@/components/InputPanel";
import ThermalRoll from "@/components/ThermalRoll";
import MuteToggle from "@/components/MuteToggle";
import StatusText, { type FaxStatus } from "@/components/StatusText";
import type { SummaryContract } from "@/types/summaryContract";

/** Hardcoded contract for Phase 1 static UI verification.
 *  Replaced by live Gemini output in Phase 5. */
const DEMO_CONTRACT: SummaryContract = {
  title: "Introduction to Neural Networks",
  takeaways: [
    "A neural network is a system of interconnected nodes inspired by the human brain.",
    "Training adjusts weights via backpropagation to minimize prediction error.",
    "Deep networks stack multiple hidden layers to learn hierarchical representations.",
    "Activation functions like ReLU introduce non-linearity essential for complex tasks.",
    "Overfitting is controlled with dropout, regularization, and larger training datasets.",
  ],
  diagramPrompt: "simple feedforward neural network with 3 layers",
  pageCount: 1,
};

export default function Home() {
  const [status, setStatus] = useState<FaxStatus>("idle");
  const [contract, setContract] = useState<SummaryContract | null>(DEMO_CONTRACT);
  const [muted, setMuted] = useState(false);

  function handleFax(
    _input: { type: "url"; url: string } | { type: "pdf"; file: File }
  ) {
    // Phase 5 wires this to real API calls.
    // For Phase 1 we just show the demo contract.
    setStatus("done");
    setContract(DEMO_CONTRACT);
  }

  return (
    <DeskLayout>
      <InputPanel status={status} onFax={handleFax} />
      <StatusText status={status} />

      {contract && status === "done" && (
        <>
          <MuteToggle muted={muted} onToggle={() => setMuted((m) => !m)} />
          <ThermalRoll contract={contract} revealed />
        </>
      )}

      {/* Phase 1: show static roll immediately on load for visual verification */}
      {status === "idle" && (
        <ThermalRoll contract={DEMO_CONTRACT} revealed />
      )}
    </DeskLayout>
  );
}
