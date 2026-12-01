"use client";

import { useState, useRef } from "react";
import DeskLayout from "@/components/DeskLayout";
import FaxMachine from "@/components/FaxMachine";
import InputPanel from "@/components/InputPanel";
import MuteToggle from "@/components/MuteToggle";
import ExportButton from "@/components/ExportButton";
import PaperExitSlot from "@/components/PaperExitSlot";
import { TOTAL_ROLL_STEPS } from "@/components/ThermalRoll";
import type { FaxStatus } from "@/components/StatusText";
import type { SummaryContract } from "@/types/summaryContract";
import { validateContract } from "@/lib/validateContract";
import { getSoundEngine, resetSoundEngine } from "@/lib/soundEngine";
import { extractPdfText } from "@/lib/pdfExtractor";

export default function Home() {
  const [status, setStatus] = useState<FaxStatus>("idle");
  const [contract, setContract] = useState<SummaryContract | null>(null);
  const [visibleSteps, setVisibleSteps] = useState<number>(0);
  const [muted, setMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | undefined>();
  const faxingRef = useRef(false);
  const runIdRef = useRef(0);
  const exportRollRef = useRef<HTMLDivElement>(null);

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

      // ── Step 3: RECEIVING — bottom-slot diagram-first line-by-line feed ─
      setContract(validation.contract);
      setStatus("receiving");
      for (let step = 1; step <= TOTAL_ROLL_STEPS; step++) {
        if (runIdRef.current !== runId) return;
        setVisibleSteps(step);
        engine.tick();
        await new Promise<void>((r) => setTimeout(r, 190));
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
    setVisibleSteps(0);
    setErrorMsg(undefined);
  }

  const showPaper =
    (status === "receiving" || status === "done") && contract !== null;

  return (
    <DeskLayout>
      <FaxMachine
        status={status}
        errorMessage={errorMsg}
        controls={
          <InputPanel
            status={status}
            onFax={handleFax}
            headerExtras={
              <>
                {(status === "done" || status === "error") && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="font-mono text-[clamp(8px,0.72vw,11px)] font-bold tracking-wider uppercase px-2 py-0.5 rounded-[2px] border bg-[#ede5cf] border-[#82775c] text-zinc-800 shadow-[0_2px_0_#756a50] hover:bg-[#f5eedc] active:translate-y-[1px] active:shadow-none transition-all"
                    data-testid="reset-button"
                  >
                    RESET
                  </button>
                )}
                <MuteToggle muted={muted} onToggle={handleMuteToggle} />
              </>
            }
            secondaryAction={
              <ExportButton
                targetRef={exportRollRef}
                title={contract?.title}
                disabled={status !== "done" || !contract}
              />
            }
          />
        }
        paperSlot={
          showPaper ? (
            <PaperExitSlot
              contract={contract}
              status={status}
              visibleSteps={visibleSteps}
              exportRef={exportRollRef}
            />
          ) : null
        }
      />
    </DeskLayout>
  );
}
