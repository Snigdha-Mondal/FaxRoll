"use client";

interface MuteToggleProps {
  muted: boolean;
  onToggle: () => void;
}

/**
 * Compact tactile mute rocker mounted on the sloped front control panel.
 */
export default function MuteToggle({ muted, onToggle }: MuteToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={[
        "font-mono text-[clamp(8px,0.72vw,11px)] font-bold tracking-wider uppercase px-2 py-0.5 rounded-[2px] border transition-all select-none",
        muted
          ? "bg-[#b0a487] border-[#766b52] text-zinc-700 shadow-[inset_0_2px_3px_rgba(0,0,0,0.3)]"
          : "bg-[#ede5cf] border-[#82775c] text-zinc-900 shadow-[0_2px_0_#756a50] active:translate-y-[1px] active:shadow-none",
      ].join(" ")}
      aria-label={muted ? "Unmute fax sounds" : "Mute fax sounds"}
      aria-pressed={muted}
      data-testid="mute-toggle"
    >
      {muted ? "MUTED" : "AUDIO ON"}
    </button>
  );
}
