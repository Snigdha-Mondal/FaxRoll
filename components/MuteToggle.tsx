"use client";

interface MuteToggleProps {
  muted: boolean;
  onToggle: () => void;
}

/**
 * Always-visible mute/unmute button during the fax sequence.
 * Phase 2 wires it to SoundEngine; here it's UI-only.
 */
export default function MuteToggle({ muted, onToggle }: MuteToggleProps) {
  return (
    <button
      onClick={onToggle}
      className={[
        "font-mono text-xs tracking-widest px-3 py-1.5 rounded-sm border",
        "transition-colors duration-150 select-none",
        muted
          ? "border-zinc-600 text-zinc-500 hover:text-zinc-300 hover:border-zinc-400"
          : "border-zinc-500 text-zinc-300 hover:text-paper hover:border-zinc-300",
      ].join(" ")}
      aria-label={muted ? "Unmute fax sounds" : "Mute fax sounds"}
      aria-pressed={muted}
      data-testid="mute-toggle"
    >
      {muted ? "[ MUTED ]" : "[ \uD83D\uDD0A SOUND ON ]"}
    </button>
  );
}
