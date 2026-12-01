"use client";

import type { ReactNode } from "react";

interface DeskLayoutProps {
  children: ReactNode;
}

/**
 * Full-bleed centered 16:9 stage wrapper on a warm dark-wood backdrop.
 * Allows natural vertical room when the thermal paper exits onto the desk foreground.
 */
export default function DeskLayout({ children }: DeskLayoutProps) {
  return (
    <div className="min-h-screen w-full bg-[#24160c] flex flex-col items-center justify-start sm:justify-center overflow-x-hidden pb-28 sm:pb-36">
      <main
        className="relative w-full max-w-[min(100vw,calc(100vh*16/9))] aspect-video select-none"
        aria-label="FaxRoll retro desk stage"
      >
        {children}
      </main>
    </div>
  );
}
