"use client";

import type { ReactNode } from "react";
import StatusText, { type FaxStatus } from "./StatusText";

interface FaxMachineProps {
  status: FaxStatus;
  errorMessage?: string;
  controls: ReactNode;
  paperSlot: ReactNode;
}

/**
 * Full-bleed 16:9 photorealistic 1980s retro fax machine stage (/fax-machine.png)
 * with percentage-positioned CSS 3D overlays for the LED screen, sloped control
 * panel, and bottom-base horizontal paper exit slot.
 */
export default function FaxMachine({
  status,
  errorMessage,
  controls,
  paperSlot,
}: FaxMachineProps) {
  return (
    <section
      className="relative w-full h-full"
      aria-label="1980s Retro Fax Machine"
    >
      {/* Photorealistic 16:9 Base Stage */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/fax-machine.png"
        alt="1980s beige retro fax machine on a wooden desk"
        className="block w-full h-full object-cover pointer-events-none select-none"
        draggable={false}
      />

      {/* 1. LED Display Overlay — recessed dark-green screen (top ~32–38%, left ~31–63%) */}
      <div
        className="absolute z-10"
        style={{
          top: "32.3%",
          left: "34.1%",
          width: "27.6%",
          height: "5.7%",
        }}
        data-testid="led-overlay"
      >
        <StatusText status={status} errorMessage={errorMessage} />
      </div>

      {/* 2. Sloped Front Control Panel Overlay (top ~43–65%, left ~26–67%) */}
      <div
        className="absolute z-20 flex flex-col justify-between p-1.5 sm:p-2.5"
        style={{
          top: "43%",
          left: "26.5%",
          width: "40.5%",
          height: "22%",
          transform: "perspective(900px) rotateX(18deg)",
          transformOrigin: "50% 35%",
        }}
        data-testid="control-panel-overlay"
      >
        {controls}
      </div>

      {/* 3. Bottom-Slot Paper Exit Mask — anchored exclusively at bottom slot (top ~74%, left ~32–75%) */}
      <div
        className="absolute z-30 pointer-events-none"
        style={{
          top: "74.2%",
          left: "32%",
          width: "43%",
        }}
        data-testid="bottom-paper-slot"
      >
        {paperSlot}
      </div>
    </section>
  );
}
