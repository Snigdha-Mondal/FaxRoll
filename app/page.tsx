"use client";

import { useState, useRef } from "react";
import DeskLayout from "@/components/DeskLayout";
import InputPanel from "@/components/InputPanel";
import ThermalRoll, { TOTAL_ROLL_STEPS } from "@/components/ThermalRoll";
import MuteToggle from "@/components/MuteToggle";
import ExportButton from "@/components/ExportButton";
import StatusText, { type FaxStatus } from "@/components/StatusText";
import type { SummaryContract } from "@/types/summaryContract";
import { validateContract } from "@/lib/validateContract";
import { getSoundEngine, resetSoundEngine } from "@/lib/soundEngine";
import { extractPdfText } from "@/lib/pdfExtractor";

export default function Home() {
  const [status, setStatus] = useState<FaxStatus>("idle");
  const [contract, setContract] = useState<SummaryContract | null>(null);
  const [visibleSteps, setVisibleSteps] = useState<number>(TOTAL_ROLL_STEPS);
  const [muted, setMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | undefined>();
  const faxingRef = useRef(false);
  const runIdRef = useRef(0);
  const rollRef = useRef<HTMLDivElement>(null);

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
    input: { type: "url"; url: string } | { type: "pdf"; file: File }
  ) {
    if (faxingRef.current) return;
    faxingRef.current = true;
    const runId = ++runIdRef.current;

    setContract(null);
    setVisibleSteps(0);
    setErrorMsg(undefined);

    const engine = getSoundEngine();
    engine.init(); // must be called from a user gesture
    if (muted) engine.mute();
    else engine.unmute();

    try {
      // ── Step 1: DIALING — extract plain text ──────────────────────────
      setStatus("dialing");
      const dialPromise = engine.dialSequence();

      let plainText: string;

      if (input.type === "url") {
        const res = await fetch("/api/fetch-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: input.url }),
        });
        const data = (await res.json()) as { text?: string; error?: string };
        if (!res.ok || !data.text) {
          throw new Error(data.error ?? "Could not fetch that URL.");
        }
        plainText = data.text;
      } else {
        // Client-side PDF extraction via pdfjs-dist
        const result = await extractPdfText(input.file);
        if (!result.ok) throw new Error(result.error);
        plainText = result.text;
      }

      await dialPromise;
      if (runIdRef.current !== runId) return;

      // ── Step 2: CONNECTING — call Gemini ─────────────────────────────
      setStatus("connecting");
      const handshakePromise = engine.handshake();

      const sumRes = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: plainText }),
      });
      const sumData = (await sumRes.json()) as unknown;
      if (!sumRes.ok) {
        const errData = sumData as { error?: string };
        throw new Error(errData.error ?? "Summarization failed.");
      }

      await handshakePromise;
      if (runIdRef.current !== runId) return;

      // Validate client-side before rendering
      const validation = validateContract(sumData);
      if (!validation.ok) {
        throw new Error(`Received malformed summary: ${validation.error}`);
      }

      // ── Step 3: RECEIVING — line-by-line roll animation + ticks ───────
      setContract(validation.contract);
      setStatus("receiving");
      for (let step = 1; step <= TOTAL_ROLL_STEPS; step++) {
        if (runIdRef.current !== runId) return;
        setVisibleSteps(step);
        engine.tick();
        await new Promise<void>((r) => setTimeout(r, 180));
      }

      if (runIdRef.current !== runId) return;
      setStatus("done");
    } catch (err) {
      if (runIdRef.current !== runId) return;
      setErrorMsg(
        err instanceof Error ? err.message : "Something went wrong. Try again."
      );
      setStatus("error");
    } finally {
      if (runIdRef.current === runId) {
        faxingRef.current = false;
      }
    }
  }

  function handleReset() {
    runIdRef.current += 1;
    faxingRef.current = false;
    resetSoundEngine();
    setMuted(false);
    setStatus("idle");
    setContract(null);
    setVisibleSteps(TOTAL_ROLL_STEPS);
    setErrorMsg(undefined);
  }

  const showRoll =
    (status === "receiving" || status === "done") && contract !== null;
  const showMute =
    status === "dialing" ||
    status === "connecting" ||
    status === "receiving" ||
    status === "done";

  return (
    <DeskLayout>
      {status === "idle" || status === "error" ? (
        <InputPanel status={status} onFax={handleFax} />
      ) : null}

      <StatusText status={status} errorMessage={errorMsg} />

      {showMute && (
        <MuteToggle muted={muted} onToggle={handleMuteToggle} />
      )}

      {showRoll && (
        <ThermalRoll
          ref={rollRef}
          contract={contract}
          revealed
          visibleSteps={visibleSteps}
        />
      )}

      {status === "done" && contract && (
        <div className="flex flex-wrap items-center justify-center gap-4 mt-2">
          <ExportButton targetRef={rollRef} title={contract.title} />
          <button
            onClick={handleReset}
            className="font-mono text-xs tracking-widest text-zinc-500 hover:text-zinc-300 transition-colors px-3 py-2"
            data-testid="reset-button"
          >
            [ FAX ANOTHER ]
          </button>
        </div>
      )}

      {status === "error" && (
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
