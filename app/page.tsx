"use client";

import { useState, useRef } from "react";
import DeskLayout from "@/components/DeskLayout";
import InputPanel from "@/components/InputPanel";
import ThermalRoll from "@/components/ThermalRoll";
import MuteToggle from "@/components/MuteToggle";
import StatusText, { type FaxStatus } from "@/components/StatusText";
import type { SummaryContract } from "@/types/summaryContract";
import { getSoundEngine, resetSoundEngine } from "@/lib/soundEngine";

/** Hardcoded contract for Phase 1–2 verification.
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

// Approximate lines of content (header + title + 5 takeaways + diagram label)
const CONTENT_LINES = 8;

export default function Home() {
  const [status, setStatus] = useState<FaxStatus>("idle");
  const [contract, setContract] = useState<SummaryContract | null>(null);
  const [muted, setMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | undefined>();
  const faxingRef = useRef(false);

  function handleMuteToggle() {
    const engine = getSoundEngine();
    if (muted) {
      engine.unmute();
      setMuted(false);
    } else {
      engine.mute();
      setMuted(true);
    }
  }

  async function handleFax(
    _input: { type: "url"; url: string } | { type: "pdf"; file: File }
  ) {
    if (faxingRef.current) return;
    faxingRef.current = true;
    setContract(null);
    setErrorMsg(undefined);

    try {
      // --- Phase 2: sound sequence ---
      const engine = getSoundEngine();
      engine.init(); // must be called from user gesture (this handler qualifies)
      if (muted) engine.mute();

      setStatus("dialing");
      await engine.dialSequence();

      setStatus("connecting");
      await engine.handshake();

      setStatus("receiving");

      // Simulate line-by-line reveal with ticks (Phases 3–5 replace this with real data)
      for (let i = 0; i < CONTENT_LINES; i++) {
        await new Promise<void>((r) => setTimeout(r, 220));
        engine.tick();
      }

      // Phase 5 replaces this with the real API-fetched contract
      setContract(DEMO_CONTRACT);
      setStatus("done");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Something went wrong. Try again."
      );
      setStatus("error");
    } finally {
      faxingRef.current = false;
    }
  }

  function handleReset() {
    resetSoundEngine();
    setMuted(false);
    setStatus("idle");
    setContract(null);
    setErrorMsg(undefined);
  }

  const showRoll = status === "done" && contract !== null;
  const showMute =
    status === "dialing" ||
    status === "connecting" ||
    status === "receiving" ||
    status === "done";

  return (
    <DeskLayout>
      {/* Input — hidden once faxing starts */}
      {status === "idle" || status === "error" ? (
        <InputPanel status={status} onFax={handleFax} />
      ) : null}

      <StatusText status={status} errorMessage={errorMsg} />

      {/* Mute toggle — visible during and after the sequence */}
      {showMute && (
        <MuteToggle muted={muted} onToggle={handleMuteToggle} />
      )}

      {/* Thermal roll — appears when done */}
      {showRoll && <ThermalRoll contract={contract} revealed />}

      {/* Reset button */}
      {(status === "done" || status === "error") && (
        <button
          onClick={handleReset}
          className="font-mono text-xs tracking-widest text-zinc-500 hover:text-zinc-300 transition-colors mt-2"
          data-testid="reset-button"
        >
          [ FAX ANOTHER ]
        </button>
      )}
    </DeskLayout>
  );
}
