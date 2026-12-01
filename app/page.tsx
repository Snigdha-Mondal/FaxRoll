"use client";

import { useState, useRef } from "react";
import DeskLayout from "@/components/DeskLayout";
import InputPanel from "@/components/InputPanel";
import ThermalRoll from "@/components/ThermalRoll";
import MuteToggle from "@/components/MuteToggle";
import StatusText, { type FaxStatus } from "@/components/StatusText";
import type { SummaryContract } from "@/types/summaryContract";
import { validateContract } from "@/lib/validateContract";
import { getSoundEngine, resetSoundEngine } from "@/lib/soundEngine";
import { extractPdfText } from "@/lib/pdfExtractor";

// Lines of content for tick pacing during RECEIVING state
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
    input: { type: "url"; url: string } | { type: "pdf"; file: File }
  ) {
    if (faxingRef.current) return;
    faxingRef.current = true;
    setContract(null);
    setErrorMsg(undefined);

    const engine = getSoundEngine();
    engine.init(); // must be called from a user gesture

    try {
      // ── Step 1: DIALING — extract plain text ──────────────────────────
      setStatus("dialing");
      engine.mute(); // start muted so dial tones don't block; unmute after
      if (!muted) engine.unmute();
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
        // Phase 4: client-side PDF extraction via pdfjs-dist
        const result = await extractPdfText(input.file);
        if (!result.ok) throw new Error(result.error);
        plainText = result.text;
      }

      await dialPromise;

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

      // Validate client-side before rendering
      const validation = validateContract(sumData);
      if (!validation.ok) {
        throw new Error(`Received malformed summary: ${validation.error}`);
      }

      // ── Step 3: RECEIVING — animate line ticks ───────────────────────
      setStatus("receiving");
      for (let i = 0; i < CONTENT_LINES; i++) {
        await new Promise<void>((r) => setTimeout(r, 220));
        engine.tick();
      }

      setContract(validation.contract);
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
      {status === "idle" || status === "error" ? (
        <InputPanel status={status} onFax={handleFax} />
      ) : null}

      <StatusText status={status} errorMessage={errorMsg} />

      {showMute && (
        <MuteToggle muted={muted} onToggle={handleMuteToggle} />
      )}

      {showRoll && <ThermalRoll contract={contract} revealed />}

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
