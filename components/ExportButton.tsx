"use client";

import { useState, type RefObject } from "react";
import { exportThermalRollToPdf } from "@/lib/exportPDF";

interface ExportButtonProps {
  targetRef: RefObject<HTMLDivElement>;
  title?: string;
  disabled?: boolean;
}

/**
 * Tactile 3D "DOWNLOAD IT" keycap on the sloped front control panel.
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
          "w-full font-mono text-[clamp(9px,0.88vw,12px)] font-bold tracking-[0.16em] uppercase py-[clamp(5px,0.7vw,10px)] px-2 rounded-sm border transition-all select-none",
          isDisabled
            ? "bg-[#bdb295]/85 border-[#84795f] text-zinc-600/80 shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)] cursor-not-allowed"
            : "bg-[#2f5d50] border-[#1c3b32] text-[#f4f1ea] shadow-[0_4px_0_#173129] hover:bg-[#386e5f] active:translate-y-[3px] active:shadow-[0_1px_0_#173129] cursor-pointer",
        ].join(" ")}
        data-testid="export-pdf-button"
      >
        {exporting ? "EXPORTING..." : "DOWNLOAD IT"}
      </button>
      {error && (
        <p className="font-mono text-[10px] text-red-700 mt-0.5 truncate" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
