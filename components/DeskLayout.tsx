"use client";

import type { ReactNode } from "react";

interface DeskLayoutProps {
  children: ReactNode;
}

/**
 * Full-bleed edge-to-edge 16:9 stage wrapper.
 * Spans w-full with zero outer margins while keeping the 16:9 coordinate
 * system intact for all percentage-positioned overlays.
 */
export default function DeskLayout({ children }: DeskLayoutProps) {
  return (
    <div
      className="min-h-screen w-full overflow-x-hidden pb-32 sm:pb-44"
      style={{
        backgroundColor: "#a67638",
        backgroundImage:
          "linear-gradient(180deg, #b88747 0%, #9b6c30 60%, #7d5320 100%)",
      }}
    >
      <main
        className="relative w-full aspect-video select-none"
        aria-label="FaxRoll retro desk stage"
      >
        {children}
      </main>
    </div>
  );
}
