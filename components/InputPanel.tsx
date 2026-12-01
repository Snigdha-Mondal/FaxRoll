"use client";

import { useState, useRef } from "react";
import type { FaxStatus } from "./StatusText";

interface InputPanelProps {
  status: FaxStatus;
  onFax: (input: { type: "url"; url: string } | { type: "pdf"; file: File }) => void;
}

/**
 * URL text input + PDF file picker + FAX IT button.
 * Logic only — no AI calls here (those happen in page.tsx in Phase 5).
 */
export default function InputPanel({ status, onFax }: InputPanelProps) {
  const [url, setUrl] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [inputMode, setInputMode] = useState<"url" | "pdf">("url");
  const fileRef = useRef<HTMLInputElement>(null);
  const busy = status !== "idle" && status !== "done" && status !== "error";

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      setFileName(null);
      setFileError("Only PDF files are supported.");
      e.target.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFileName(null);
      setFileError("File must be under 10 MB.");
      e.target.value = "";
      return;
    }
    setFileError(null);
    setFileName(file.name);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inputMode === "url") {
      const trimmed = url.trim();
      if (!trimmed) return;
      onFax({ type: "url", url: trimmed });
    } else {
      const file = fileRef.current?.files?.[0];
      if (!file) return;
      onFax({ type: "pdf", file });
    }
  }

  const canSubmit =
    !busy && (inputMode === "url" ? url.trim().length > 0 : !!fileName);

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full flex flex-col gap-3"
      aria-label="Fax input"
    >
      {/* Mode toggle */}
      <div className="flex gap-0 font-mono text-xs">
        {(["url", "pdf"] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => {
              setInputMode(mode);
              setFileError(null);
            }}
            className={[
              "px-4 py-1.5 border tracking-widest uppercase transition-colors",
              inputMode === mode
                ? "bg-zinc-700 border-zinc-500 text-paper"
                : "bg-transparent border-zinc-700 text-zinc-500 hover:text-zinc-300",
            ].join(" ")}
          >
            {mode === "url" ? "URL" : "PDF"}
          </button>
        ))}
      </div>

      {/* Input area */}
      {inputMode === "url" ? (
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://en.wikipedia.org/wiki/..."
          disabled={busy}
          className={[
            "w-full bg-zinc-900 border border-zinc-700 rounded-sm",
            "font-mono text-xs text-paper placeholder-zinc-600",
            "px-3 py-2 focus:outline-none focus:border-zinc-400",
            "disabled:opacity-40",
          ].join(" ")}
          aria-label="URL to fax"
          data-testid="url-input"
        />
      ) : (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-3">
            <label
              className={[
                "cursor-pointer font-mono text-xs tracking-widest px-3 py-2",
                "border border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:border-zinc-500",
                "transition-colors",
                busy ? "opacity-40 pointer-events-none" : "",
              ].join(" ")}
            >
              SELECT PDF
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
            <span className="font-mono text-xs text-zinc-500 truncate max-w-xs">
              {fileName ?? "no file selected"}
            </span>
          </div>
          {fileError && (
            <p className="font-mono text-xs text-red-400" role="alert" data-testid="file-error">
              {fileError}
            </p>
          )}
        </div>
      )}

      {/* FAX IT */}
      <button
        type="submit"
        disabled={!canSubmit}
        className={[
          "w-full font-mono text-sm tracking-[0.3em] uppercase py-3",
          "border transition-colors duration-150",
          canSubmit
            ? "border-paper text-paper hover:bg-paper hover:text-desk cursor-pointer"
            : "border-zinc-700 text-zinc-600 cursor-not-allowed",
        ].join(" ")}
        data-testid="fax-button"
      >
        FAX IT
      </button>
    </form>
  );
}
