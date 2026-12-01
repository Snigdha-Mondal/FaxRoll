"use client";

import type { ReactNode } from "react";

interface DeskLayoutProps {
  children: ReactNode;
}

/**
 * Full-screen charcoal desk surface (#141518).
 * Centers the fax slot vertically and horizontally.
 */
export default function DeskLayout({ children }: DeskLayoutProps) {
  return (
    <div className="min-h-screen bg-desk flex flex-col items-center justify-center px-4 py-12">
      {/* Desk surface texture suggestion — a very subtle radial gradient */}
      <div
        className="w-full max-w-2xl flex flex-col items-center gap-6"
        aria-label="FaxRoll desk"
      >
        {/* Masthead */}
        <header className="text-center select-none">
          <h1 className="font-mono text-paper text-2xl tracking-widest uppercase">
            FaxRoll
          </h1>
          <p className="font-mono text-zinc-500 text-xs tracking-widest mt-1">
            FAX IT. LEARN IT.
          </p>
        </header>

        {children}
      </div>
    </div>
  );
}
