"use client";

import { useState, useRef, type ReactNode } from "react";
import type { FaxStatus } from "./StatusText";

interface InputPanelProps {
  status: FaxStatus;
  onFax: (input: { type: "url"; url: string } | { type: "pdf"; file: File }) => void;
  /** Optional second main action slot (e.g. DOWNLOAD IT button) placed next to FAX IT */
  secondaryAction?: ReactNode;
}

/**
 * Tactile 1980s control-deck input: URL/PDF rocker switch, recessed feed slot
 * (with PDF drag-and-drop), and the FAX IT + DOWNLOAD IT main keys.
 */
export default function InputPanel({
  status,
  onFax,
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
    if (!e.target.files?.[0]) return;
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
      className="w-full flex flex-col gap-3"
      aria-label="Fax input"
    >
      {/* Top control bar: URL / PDF tactile rocker switch */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-600">
            INPUT MODE
          </span>
          <div
            className="inline-flex rounded-sm bg-[#b7ac90] p-0.5 border border-[#857b61] shadow-[inset_0_2px_4px_rgba(0,0,0,0.28)]"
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
                  "px-3.5 py-1 font-mono text-xs font-bold tracking-widest uppercase rounded-[2px] transition-all",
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
        </div>

        <span className="font-mono text-[10px] tracking-widest text-zinc-600 uppercase">
          {inputMode === "url" ? "PUBLIC HTTP / HTTPS" : "MAX 10 MB • LOCAL EXTRACT"}
        </span>
      </div>

      {/* Recessed Document / Link Input Slot built into machine chassis */}
      <div className="rounded-sm bg-[#242019] border-2 border-[#7f7459] p-2.5 shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)]">
        {inputMode === "url" ? (
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste URL here (e.g. https://en.wikipedia.org/wiki/Fax)"
            disabled={busy}
            className="w-full bg-[#15130f] border border-[#463f31] rounded-sm font-mono text-xs sm:text-sm text-[#e7dfc9] placeholder-zinc-500 px-3 py-2.5 focus:outline-none focus:border-[#4ade80] disabled:opacity-50"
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
              "flex flex-col sm:flex-row items-center justify-between gap-3 rounded-sm border border-dashed px-3 py-2.5 transition-colors",
              isDragging
                ? "border-[#4ade80] bg-[#152419]"
                : "border-[#5d5442] bg-[#15130f]",
            ].join(" ")}
          >
            <label
              className={[
                "cursor-pointer font-mono text-xs font-bold tracking-widest px-3 py-1.5 rounded-sm",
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
            <span className="font-mono text-xs text-[#d6cdb5] truncate max-w-full sm:max-w-xs">
              {selectedFile
                ? `${selectedFile.name} (${(selectedFile.size / 1024).toFixed(0)} KB)`
                : "Drop a PDF file here or click INSERT PDF"}
            </span>
          </div>
        )}
      </div>

      {fileError && (
        <p
          className="font-mono text-xs text-red-700 font-semibold"
          role="alert"
          data-testid="file-error"
        >
          {fileError}
        </p>
      )}

      {/* Main Action Keys: FAX IT + DOWNLOAD IT */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <button
          type="submit"
          disabled={!canSubmit}
          className={[
            "w-full font-mono text-xs sm:text-sm font-bold tracking-[0.22em] uppercase py-3 px-4 rounded-sm border transition-all select-none",
            canSubmit
              ? "bg-[#d95f2a] border-[#8c3410] text-[#fff9f2] shadow-[0_4px_0_#8c3410] hover:bg-[#e36934] active:translate-y-0.5 active:shadow-[0_2px_0_#8c3410] cursor-pointer"
              : "bg-[#bdb398] border-[#8a8066] text-zinc-600/70 shadow-[inset_0_2px_4px_rgba(0,0,0,0.18)] cursor-not-allowed",
          ].join(" ")}
          data-testid="fax-button"
        >
          {busy ? "TRANSMITTING..." : "FAX IT"}
        </button>

        {secondaryAction}
      </div>
    </form>
  );
}
