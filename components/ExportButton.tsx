"use client";

import { useState, type RefObject } from "react";
import { exportThermalRollToPdf } from "@/lib/exportPDF";

interface ExportButtonProps {
  targetRef: RefObject<HTMLDivElement | null>;
  title?: string;
}

/**
 * Generates and downloads a strict 1-page A4 PDF of the rendered ThermalRoll.
 */
export default function ExportButton({ targetRef, title }: ExportButtonProps) {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleExport() {
    if (exporting) return;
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
    <div className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={handleExport}
        disabled={exporting}
        className={[
          "font-mono text-xs tracking-widest uppercase px-4 py-2 border transition-colors",
          exporting
            ? "border-zinc-700 text-zinc-500 cursor-wait"
            : "border-paper text-paper hover:bg-paper hover:text-desk cursor-pointer",
        ].join(" ")}
        data-testid="export-pdf-button"
      >
        {exporting ? "EXPORTING PDF\u2026" : "Download 1-Page PDF"}
      </button>
      {error && (
        <p className="font-mono text-xs text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
