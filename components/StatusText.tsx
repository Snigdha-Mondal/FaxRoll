export type FaxStatus =
  | "idle"
  | "dialing"
  | "connecting"
  | "receiving"
  | "done"
  | "error";

interface StatusTextProps {
  status: FaxStatus;
  errorMessage?: string;
}

const LED_LABELS: Record<FaxStatus, string> = {
  idle: "FAXROLL",
  dialing: "DIALING...",
  connecting: "CONNECTING...",
  receiving: "RECEIVING...",
  done: "COMPLETE",
  error: "ERR // RETRY",
};

/**
 * Glowing retro green segmented/dot-matrix LED overlay inside the
 * dark-green recessed LCD window of /fax-machine.png.
 */
export default function StatusText({ status, errorMessage }: StatusTextProps) {
  const isError = status === "error";
  const isBusy =
    status === "dialing" || status === "connecting" || status === "receiving";

  return (
    <div
      className="relative w-full h-full flex items-center justify-between px-3 overflow-hidden select-none"
      role={isError ? "alert" : "status"}
      aria-live="polite"
    >
      {/* Subtle LCD scanline texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(0,0,0,0.65) 0px, rgba(0,0,0,0.65) 1px, transparent 1px, transparent 3px)",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex items-baseline gap-2.5 min-w-0">
        <span
          className={[
            "font-vt text-[clamp(16px,2.2vw,30px)] tracking-[0.16em] leading-none shrink-0",
            isError
              ? "text-red-400 drop-shadow-[0_0_8px_rgba(248,113,113,0.75)]"
              : "text-[#4ade80] drop-shadow-[0_0_8px_rgba(74,222,128,0.75)]",
          ].join(" ")}
          data-testid="status-text"
        >
          {LED_LABELS[status]}
        </span>

        {isError && errorMessage && (
          <span
            className="font-vt text-[clamp(10px,1vw,14px)] text-red-300/90 truncate"
            data-testid="status-subtext"
          >
            {errorMessage}
          </span>
        )}
      </div>

      <span
        className={[
          "relative z-10 h-2 w-2 rounded-full shrink-0",
          isError
            ? "bg-red-500 shadow-[0_0_8px_#ef4444]"
            : isBusy
            ? "bg-[#4ade80] animate-pulse shadow-[0_0_8px_#4ade80]"
            : "bg-[#22c55e]/80 shadow-[0_0_6px_#22c55e]",
        ].join(" ")}
        aria-hidden="true"
      />
    </div>
  );
}
