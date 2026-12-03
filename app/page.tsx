"use client";

import { useState, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import type { FaxStatus } from "@/components/StatusText";
import type { SummaryContract } from "@/types/summaryContract";
import { validateContract } from "@/lib/validateContract";
import { getSoundEngine, resetSoundEngine } from "@/lib/soundEngine";
import { extractPdfText } from "@/lib/pdfExtractor";
import {
  exportThermalRollToPdf,
  EXPORT_TARGET_BOTTOM_PADDING_PX,
  EXPORT_TARGET_PADDING_PX,
  EXPORT_TARGET_WIDTH_PX,
} from "@/lib/exportPDF";
import { renderMindmapCanvas } from "@/lib/mindmapCanvas";

// Dynamically import the Three.js scene — avoids SSR and splits the ~600 KB bundle
const FaxMachine3D = dynamic(() => import("@/components/FaxMachine3D"), {
  ssr: false,
  loading: () => (
    <div className="w-screen h-screen bg-[#1a1008] flex items-center justify-center">
      <p className="font-mono text-xs text-zinc-600 tracking-widest">LOADING 3D SCENE...</p>
    </div>
  ),
});

const TICK_STEPS = 10;

export default function Home() {
  const [status, setStatus] = useState<FaxStatus>("idle");
  const [contract, setContract] = useState<SummaryContract | null>(null);
  const [muted, setMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | undefined>();
  const faxingRef = useRef(false);
  const runIdRef = useRef(0);

  // A hidden div used as the html2canvas export target
  const exportDivRef = useRef<HTMLDivElement>(null);

  function handleMuteToggle() {
    const engine = getSoundEngine();
    if (muted) { engine.unmute(); setMuted(false); }
    else { engine.mute(); setMuted(true); }
  }

  const handleFax = useCallback(async (
    input: { type: "url"; url: string } | { type: "pdf"; file: File }
  ) => {
    if (faxingRef.current) return;
    faxingRef.current = true;
    const runId = ++runIdRef.current;

    setContract(null);
    setErrorMsg(undefined);

    const engine = getSoundEngine();
    engine.init();
    if (muted) engine.mute(); else engine.unmute();

    try {
      // ── Step 1: DIALING ───────────────────────────────────────────────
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
        if (!res.ok || !data.text) throw new Error(data.error ?? "Could not fetch that URL.");
        plainText = data.text;
      } else {
        const result = await extractPdfText(input.file);
        if (!result.ok) throw new Error(result.error);
        plainText = result.text;
      }

      await dialPromise;
      if (runIdRef.current !== runId) return;

      // ── Step 2: CONNECTING — call Gemini ──────────────────────────────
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

      const validation = validateContract(sumData);
      if (!validation.ok) throw new Error(`Malformed summary: ${validation.error}`);

      // ── Step 3: RECEIVING — ticks while 3D paper feeds ────────────────
      setStatus("receiving");
      setContract(validation.contract);

      for (let i = 0; i < TICK_STEPS; i++) {
        if (runIdRef.current !== runId) return;
        engine.tick();
        await new Promise<void>((r) => setTimeout(r, 220));
      }

      if (runIdRef.current !== runId) return;
      setStatus("done");
    } catch (err) {
      if (runIdRef.current !== runId) return;
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    } finally {
      if (runIdRef.current === runId) faxingRef.current = false;
    }
  }, [muted]);

  const handleExport = useCallback(async () => {
    if (!contract || !exportDivRef.current) return;
    try {
      const mindmapCanvas = renderMindmapCanvas(contract.mindmap);
      await exportThermalRollToPdf(
        exportDivRef.current,
        contract.title,
        mindmapCanvas
      );
    } catch (e) {
      console.error("PDF export failed:", e);
    }
  }, [contract]);

  const handleReset = useCallback(() => {
    runIdRef.current += 1;
    faxingRef.current = false;
    resetSoundEngine();
    setMuted(false);
    setStatus("idle");
    setContract(null);
    setErrorMsg(undefined);
  }, []);

  return (
    <>
      {/* Full-viewport 3D scene */}
      <FaxMachine3D
        status={status}
        errorMessage={errorMsg}
        contract={contract}
        muted={muted}
        onMuteToggle={handleMuteToggle}
        onFax={handleFax}
        onExport={handleExport}
        onReset={handleReset}
      />

      {/*
        Hidden text export target — captured by html2canvas. The crisp mindmap is
        rendered separately and placed 10 mm after this text block by jsPDF.
      */}
      {contract && (
        <div
          ref={exportDivRef}
          data-testid="export-target"
          style={{
            position: "fixed",
            top: "-9999px",
            left: "-9999px",
            width: `${EXPORT_TARGET_WIDTH_PX}px`,
            overflow: "visible",
            backgroundColor: "#F4F1EA",
            fontFamily: "monospace",
            // small bottom padding stops the last line being cropped; the PDF subtracts it again
            padding: `${EXPORT_TARGET_PADDING_PX}px ${EXPORT_TARGET_PADDING_PX}px ${EXPORT_TARGET_BOTTOM_PADDING_PX}px`,
            boxSizing: "border-box",
          }}
        >
          {/* Text block only; the mindmap canvas is embedded separately below it. */}
          <div style={{ borderBottom: "1px solid #ccc", paddingBottom: 8, marginBottom: 8 }}>
            <div style={{ fontSize: 10, color: "#666", fontFamily: "monospace" }}>
              TO: STUDENT &nbsp;|&nbsp; FROM: FAXROLL &nbsp;|&nbsp; PAGE 1 OF 1
            </div>
          </div>
          <div style={{ fontSize: 16, fontWeight: "bold", fontFamily: "monospace", marginBottom: 10, color: "#111" }}>
            {contract.title}
          </div>
          <div style={{ fontSize: 11, color: "#888", fontFamily: "monospace", marginBottom: 5, textTransform: "uppercase", letterSpacing: 2 }}>OVERVIEW</div>
          <div style={{ fontSize: 12, fontFamily: "monospace", color: "#555", marginBottom: 12, lineHeight: 1.5, borderLeft: "2px solid #ccc", paddingLeft: 8 }}>
            {contract.summary}
          </div>
          <div style={{ fontSize: 11, color: "#888", fontFamily: "monospace", marginBottom: 7, textTransform: "uppercase", letterSpacing: 2 }}>KEY TAKEAWAYS</div>
          <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>
            {contract.takeaways.map((t, i) => (
              <li key={i} style={{ display: "flex", gap: 6, marginBottom: i === contract.takeaways.length - 1 ? 0 : 7, fontFamily: "monospace", fontSize: 12, color: "#222", lineHeight: 1.5 }}>
                <span style={{ color: "#aaa", minWidth: 16 }}>{i + 1}.</span>
                <span>{t}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </>
  );
}
