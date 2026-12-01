"use client";

import { useState, type RefObject } from "react";
import { exportThermalRollToPdf } from "@/lib/exportPDF";

interface ExportButtonProps {
  targetRef: RefObject<HTMLDivElement>;
  title?: string;
  disabled?: boolean;
}

/**
 * Tactile "DOWNLOAD IT" keycap that exports the strict 1-page A4 PDF.
 */
export default function ExportButton({
  targetRef,
  title,
  disabled = false,
}: ExportButtonProps) {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDisabled = disabled || exporting;

  async function handleExport() {
    if (isDisabled) return;
    const el = targetRef.current;
    if (!el) {
      setError("Nothing to export yet.");
      return;
    }

    setExporting(true);
    setError(null);

    try {
      await exportThermalRollToPdf(el, title);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate PDF."
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex flex-col items-stretch">
      <button
        type="button"
        onClick={handleExport}
        disabled={isDisabled}
        className={[
          "w-full font-mono text-xs sm:text-sm font-bold tracking-[0.2em] uppercase py-3 px-4 rounded-sm border transition-all select-none",
          isDisabled
            ? "bg-[#bdb398] border-[#8a8066] text-zinc-600/70 shadow-[inset_0_2px_4px_rgba(0,0,0,0.18)] cursor-not-allowed"
            : "bg-[#2f5d50] border-[#1f3f36] text-[#f4f1ea] shadow-[0_4px_0_#1a352d] hover:bg-[#376c5d] active:translate-y-0.5 active:shadow-[0_2px_0_#1a352d] cursor-pointer",
        ].join(" ")}
        data-testid="export-pdf-button"
      >
        {exporting ? "EXPORTING..." : "DOWNLOAD IT"}
      </button>
      {error && (
        <p className="font-mono text-[11px] text-red-700 mt-1" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
