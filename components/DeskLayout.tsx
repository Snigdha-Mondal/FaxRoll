"use client";

import type { ReactNode } from "react";

interface DeskLayoutProps {
  children: ReactNode;
}

/**
 * Warm wooden desk surface framing the 80% centered 1980s retro fax machine scene.
 * Uses pure CSS layered wood-grain gradients (no external image assets).
 */
export default function DeskLayout({ children }: DeskLayoutProps) {
  return (
    <div
      className="relative min-h-screen w-full flex flex-col items-center justify-center px-3 py-6 sm:px-6 sm:py-8 overflow-x-hidden"
      style={{
        backgroundColor: "#4a2e1a",
        backgroundImage: [
          "radial-gradient(ellipse at 50% 35%, rgba(168, 114, 68, 0.35) 0%, rgba(44, 24, 12, 0.72) 100%)",
          "repeating-linear-gradient(92deg, rgba(28, 14, 6, 0.14) 0px, rgba(28, 14, 6, 0.14) 2px, transparent 2px, transparent 18px)",
          "repeating-linear-gradient(88deg, rgba(130, 82, 44, 0.16) 0px, rgba(130, 82, 44, 0.16) 4px, transparent 4px, transparent 29px)",
          "linear-gradient(180deg, #5d3b22 0%, #482c18 55%, #341e0f 100%)",
        ].join(", "),
      }}
    >
      {/* Subtle desk top-edge bevel / baseboard highlight */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-gradient-to-b from-black/30 to-transparent"
        aria-hidden="true"
      />

      {/* Centered ~80% viewport retro fax stage */}
      <main
        className="relative z-10 w-[min(94vw,980px)] lg:w-[80vw] max-w-[1060px] flex flex-col items-center"
        aria-label="FaxRoll wooden desk"
      >
        {children}
      </main>
    </div>
  );
}
