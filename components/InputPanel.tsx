"use client";

import { useState, useRef, type ReactNode } from "react";
import type { FaxStatus } from "./StatusText";

interface InputPanelProps {
  status: FaxStatus;
  onFax: (input: { type: "url"; url: string } | { type: "pdf"; file: File }) => void;
  /** Optional top-right inline controls (e.g. Mute + Reset switches) */
  headerExtras?: ReactNode;
  /** Optional second main 3D action button placed next to FAX IT */
  secondaryAction?: ReactNode;
}

/**
 * Compact tactile controls mounted onto the sloped front panel of /fax-machine.png:
 * URL/PDF toggle, recessed input slot (with PDF drag-and-drop), FAX IT & DOWNLOAD IT.
 */
export default function InputPanel({
  status,
  onFax,
  headerExtras,
  secondaryAction,
}: InputPanelProps) {
  const [url, setUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [inputMode, setInputMode] = useState<"url" | "pdf">("url");
  const fileRef = useRef<HTMLInputElement>(null);

  const busy = status !== "idle" && status !== "done" && status !== "error";

  function validateAndSelectFile(file: File | undefined) {
    if (!file) return;
    if (file.type !== "application/pdf") {
      setSelectedFile(null);
      setFileError("Only PDF files are supported.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setSelectedFile(null);
      setFileError("File must be under 10 MB.");
      return;
    }
    setFileError(null);
    setSelectedFile(file);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    validateAndSelectFile(e.target.files?.[0]);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (busy) return;
    validateAndSelectFile(e.dataTransfer.files?.[0]);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inputMode === "url") {
      const trimmed = url.trim();
      if (!trimmed) return;
      onFax({ type: "url", url: trimmed });
    } else {
      const file = selectedFile ?? fileRef.current?.files?.[0];
      if (!file) return;
      onFax({ type: "pdf", file });
    }
  }

  const canSubmit =
    !busy && (inputMode === "url" ? url.trim().length > 0 : !!selectedFile);

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full h-full flex flex-col justify-between gap-1.5 sm:gap-2"
      aria-label="Fax input"
    >
      {/* Top row: URL / PDF rocker switch + Mute / Reset */}
      <div className="flex items-center justify-between gap-2">
        <div
          className="inline-flex rounded-[2px] bg-[#b0a487] p-0.5 border border-[#7c7158] shadow-[inset_0_2px_3px_rgba(0,0,0,0.28)]"
          role="group"
          aria-label="Input mode switch"
        >
          {(["url", "pdf"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              disabled={busy}
              onClick={() => {
                setInputMode(mode);
                setFileError(null);
              }}
              className={[
                "px-2.5 py-0.5 font-mono text-[clamp(8px,0.75vw,11px)] font-bold tracking-widest uppercase rounded-[2px] transition-all",
                inputMode === mode
                  ? "bg-[#f3ecda] text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
                  : "text-zinc-700 hover:text-zinc-900",
                busy ? "opacity-60 cursor-not-allowed" : "",
              ].join(" ")}
              data-testid={`mode-${mode}`}
            >
              {mode === "url" ? "URL" : "PDF"}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">{headerExtras}</div>
      </div>

      {/* Recessed Input Slot */}
      <div className="rounded-sm bg-[#211d17] border border-[#746950] p-1 sm:p-1.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)]">
        {inputMode === "url" ? (
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://en.wikipedia.org/wiki/..."
            disabled={busy}
            className="w-full bg-[#15120e] border border-[#463f31] rounded-[2px] font-mono text-[clamp(10px,0.88vw,13px)] text-[#e7dfc9] placeholder-zinc-500 px-2.5 py-[clamp(4px,0.55vw,8px)] focus:outline-none focus:border-[#4ade80] disabled:opacity-50"
            aria-label="URL to fax"
            data-testid="url-input"
          />
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!busy) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={[
              "flex items-center justify-between gap-2 rounded-[2px] border border-dashed px-2 py-[clamp(3px,0.45vw,6px)] transition-colors",
              isDragging
                ? "border-[#4ade80] bg-[#152419]"
                : "border-[#5d5442] bg-[#15120e]",
            ].join(" ")}
          >
            <label
              className={[
                "cursor-pointer font-mono text-[clamp(8px,0.75vw,11px)] font-bold tracking-widest px-2 py-0.5 rounded-[2px]",
                "bg-[#e3dac3] text-zinc-900 border border-[#8f8367] shadow-[0_2px_0_#7a6f56] hover:bg-[#efe7d3]",
                "transition-all shrink-0",
                busy ? "opacity-40 pointer-events-none" : "",
              ].join(" ")}
            >
              INSERT PDF
              <input
                ref={fileRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={handleFileChange}
                disabled={busy}
                data-testid="pdf-input"
              />
            </label>
            <span className="font-mono text-[clamp(9px,0.78vw,12px)] text-[#d6cdb5] truncate">
              {selectedFile
                ? `${selectedFile.name} (${(selectedFile.size / 1024).toFixed(0)} KB)`
                : "Drop PDF or click INSERT PDF"}
            </span>
          </div>
        )}
      </div>

      {fileError && (
        <p
          className="font-mono text-[10px] text-red-700 font-semibold leading-none"
          role="alert"
          data-testid="file-error"
        >
          {fileError}
        </p>
      )}

      {/* Two Tactile 3D Main Buttons: FAX IT + DOWNLOAD IT */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="submit"
          disabled={!canSubmit}
          className={[
            "w-full font-mono text-[clamp(9px,0.88vw,12px)] font-bold tracking-[0.18em] uppercase py-[clamp(5px,0.7vw,10px)] px-2 rounded-sm border transition-all select-none",
            canSubmit
              ? "bg-[#d95f2a] border-[#8c3410] text-[#fff9f2] shadow-[0_4px_0_#7a2b0b] hover:bg-[#e36934] active:translate-y-[3px] active:shadow-[0_1px_0_#7a2b0b] cursor-pointer"
              : "bg-[#bdb295]/85 border-[#84795f] text-zinc-600/80 shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)] cursor-not-allowed",
          ].join(" ")}
          data-testid="fax-button"
        >
          {busy ? "FAXING..." : "FAX IT"}
        </button>

        {secondaryAction}
      </div>
    </form>
  );
}
