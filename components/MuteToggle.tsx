"use client";

interface MuteToggleProps {
  muted: boolean;
  onToggle: () => void;
}

/**
 * Compact retro rocker switch on the fax console for Web Audio mute/unmute.
 */
export default function MuteToggle({ muted, onToggle }: MuteToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={[
        "font-mono text-[11px] font-semibold tracking-wider uppercase px-2.5 py-1.5 rounded-sm border transition-all select-none",
        muted
          ? "bg-[#b7ac90] border-[#786e55] text-zinc-700 shadow-[inset_0_2px_3px_rgba(0,0,0,0.28)]"
          : "bg-[#ede5cf] border-[#8b8064] text-zinc-900 shadow-[0_2px_0_#7c7258] active:translate-y-[1px] active:shadow-none",
      ].join(" ")}
      aria-label={muted ? "Unmute fax sounds" : "Mute fax sounds"}
      aria-pressed={muted}
      data-testid="mute-toggle"
    >
      {muted ? "MUTED" : "AUDIO ON"}
    </button>
  );
}
