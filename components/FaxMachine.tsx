"use client";

import type { ReactNode } from "react";
import StatusText, { type FaxStatus } from "./StatusText";
import MuteToggle from "./MuteToggle";

interface FaxMachineProps {
  status: FaxStatus;
  errorMessage?: string;
  muted: boolean;
  onMuteToggle: () => void;
  onReset?: () => void;
  controls: ReactNode;
  paperSlot: ReactNode;
}

/**
 * 1980s beige retro fax machine housing built cleanly with CSS + inline SVG.
 * Features a top paper-feed tray, left corded handset cradle, green LED screen,
 * control deck, and a dedicated bottom paper-exit slot (never near the LED screen).
 */
export default function FaxMachine({
  status,
  errorMessage,
  muted,
  onMuteToggle,
  onReset,
  controls,
  paperSlot,
}: FaxMachineProps) {
  return (
    <section
      className="relative w-full flex flex-col items-center"
      aria-label="1980s Fax Machine"
    >
      {/* Top Paper Hopper / Acoustic Tray */}
      <div
        className="w-[78%] h-5 rounded-t-md bg-gradient-to-b from-[#d4cab0] to-[#bfb396] border-x-2 border-t-2 border-[#8c8167] shadow-[inset_0_2px_4px_rgba(255,255,255,0.45)] flex items-center justify-center"
        aria-hidden="true"
      >
        <div className="w-[82%] h-1.5 rounded-full bg-[#3a3327] shadow-[inset_0_2px_3px_rgba(0,0,0,0.8)]" />
      </div>

      {/* Main Molded Beige Chassis */}
      <div className="relative w-full rounded-lg bg-gradient-to-b from-[#ebe3ce] via-[#dfd5ba] to-[#ccc0a1] border-2 border-[#8f8469] shadow-[0_20px_45px_rgba(0,0,0,0.58),inset_0_2px_0_rgba(255,255,255,0.65)] p-4 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] gap-4 sm:gap-6 items-stretch">
          {/* Left Bay: Retro Handset + Acoustic Cradle + Speaker Grille (hidden on tiny screens) */}
          <div className="hidden md:flex flex-col items-center justify-between rounded-md bg-[#cfc4a7] border border-[#9b9074] p-3 shadow-[inset_0_2px_6px_rgba(0,0,0,0.18)]">
            <div className="w-full text-center">
              <p className="font-mono text-[10px] font-bold tracking-[0.25em] text-zinc-700">
                FX-84
              </p>
              <p className="font-mono text-[9px] tracking-widest text-zinc-500">
                TELECOPIER
              </p>
            </div>

            {/* Inline SVG 1980s Handset & Coiled Cord */}
            <svg
              viewBox="0 0 110 210"
              className="w-24 h-44 drop-shadow-[2px_4px_4px_rgba(0,0,0,0.28)]"
              aria-hidden="true"
            >
              {/* Cradle recess */}
              <rect
                x="28"
                y="18"
                width="54"
                height="152"
                rx="10"
                fill="#b8ac8e"
                stroke="#8c8063"
                strokeWidth="2"
              />
              {/* Coiled cord */}
              <path
                d="M 55 162 C 35 170, 75 176, 55 182 C 35 188, 75 194, 55 202"
                fill="none"
                stroke="#3d382f"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Handset body */}
              <path
                d="M 32 16 C 32 6, 78 6, 78 16 L 78 46 C 78 54, 68 58, 66 64 L 66 122 C 68 128, 78 132, 78 140 L 78 168 C 78 178, 32 178, 32 168 L 32 140 C 32 132, 42 128, 44 122 L 44 64 C 42 58, 32 54, 32 46 Z"
                fill="#e8dfc8"
                stroke="#7f755b"
                strokeWidth="2.5"
              />
              {/* Earpiece & Mouthpiece grilles */}
              <circle cx="55" cy="30" r="10" fill="#c7bc9e" stroke="#8c8063" />
              <circle cx="55" cy="154" r="10" fill="#c7bc9e" stroke="#8c8063" />
            </svg>

            {/* Cooling Louver Slots */}
            <div className="w-full space-y-1 px-2" aria-hidden="true">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-1 w-full rounded-full bg-[#7c7159] shadow-[inset_0_1px_1px_rgba(0,0,0,0.6)]"
                />
              ))}
            </div>
          </div>

          {/* Right Bay: Brand Header, Green LED Display, Mute Toggle, Input Console */}
          <div className="flex flex-col gap-4">
            {/* Top Nameplate + Mute Switch */}
            <div className="flex items-center justify-between gap-2 border-b border-[#b2a78b] pb-2.5">
              <div className="flex items-center gap-2.5">
                <span className="inline-block h-3 w-3 rounded-sm bg-[#d95f2a] border border-[#8c3410]" />
                <h1 className="font-mono font-bold text-base sm:text-lg tracking-[0.22em] text-zinc-800 uppercase">
                  FAXROLL
                </h1>
                <span className="hidden sm:inline font-mono text-[10px] tracking-[0.2em] text-zinc-600 uppercase">
                  • THERMAL SUMMARY TERMINAL
                </span>
              </div>

              <div className="flex items-center gap-2">
                {(status === "done" || status === "error") && onReset && (
                  <button
                    type="button"
                    onClick={onReset}
                    className="font-mono text-[11px] font-semibold tracking-wider uppercase px-2.5 py-1.5 rounded-sm border bg-[#ede5cf] border-[#8b8064] text-zinc-800 shadow-[0_2px_0_#7c7258] hover:bg-[#f5eedc] active:translate-y-[1px] active:shadow-none transition-all"
                    data-testid="reset-button"
                  >
                    FAX ANOTHER
                  </button>
                )}
                <MuteToggle muted={muted} onToggle={onMuteToggle} />
              </div>
            </div>

            {/* Recessed Green LED Screen */}
            <StatusText status={status} errorMessage={errorMessage} />

            {/* Control Console (URL/PDF Switch, Input Slot, FAX IT & DOWNLOAD IT) */}
            <div className="rounded-md bg-[#d8ceb3] border border-[#a4997d] p-3.5 sm:p-4 shadow-[inset_0_1px_3px_rgba(255,255,255,0.5)]">
              {controls}
            </div>
          </div>
        </div>

        {/* Molded Bottom Paper Exit Chute Housing (strictly at the base of the machine) */}
        <div className="mt-5 pt-2 border-t border-[#afa386] flex flex-col items-center">
          <div className="w-[88%] max-w-[660px] flex items-center justify-between px-2 mb-1">
            <span className="font-mono text-[9px] tracking-[0.24em] text-zinc-600 uppercase">
              THERMAL OUTPUT SLOT
            </span>
            <span className="font-mono text-[9px] tracking-[0.24em] text-zinc-600 uppercase">
              ▼ PAGE 1 OF 1 ▼
            </span>
          </div>

          {/* Dark Paper Exit Mouth */}
          <div
            className="relative w-[90%] max-w-[680px] h-4 rounded-sm bg-[#16130e] border-2 border-[#6e644d] shadow-[inset_0_4px_8px_rgba(0,0,0,0.95)]"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Rubber Feet + Desk Contact Shadow */}
      <div className="w-[86%] flex justify-between px-4 -mt-0.5 pointer-events-none" aria-hidden="true">
        <div className="w-10 h-2 rounded-b-sm bg-[#27221b]" />
        <div className="w-10 h-2 rounded-b-sm bg-[#27221b]" />
      </div>

      {/* Bottom-Slot Exit Paper Area: strictly anchored below the bottom base */}
      <div
        className="relative w-full flex justify-center -mt-2"
        data-testid="bottom-paper-slot"
      >
        {paperSlot}
      </div>
    </section>
  );
}
