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

const SUB_LABELS: Record<FaxStatus, string> = {
  idle: "READY • 9600 BAUD • INSERT URL OR PDF",
  dialing: "LINE OPEN • DTMF OUT",
  connecting: "CARRIER DETECTED • HANDSHAKE",
  receiving: "THERMAL HEAD ACTIVE • PRINTING",
  done: "PAGE 1 OF 1 • CLICK SHEET TO READ",
  error: "CHECK INPUT AND TRY AGAIN",
};

/**
 * Green segmented/dot-matrix LED display mounted on the 1980s fax console.
 */
export default function StatusText({ status, errorMessage }: StatusTextProps) {
  const isError = status === "error";
  const isBusy =
    status === "dialing" || status === "connecting" || status === "receiving";

  return (
    <div
      className="relative w-full rounded-sm bg-[#07140a] border-2 border-[#59503d] px-4 py-2.5 shadow-[inset_0_3px_10px_rgba(0,0,0,0.95)] overflow-hidden select-none"
      role={isError ? "alert" : "status"}
      aria-live="polite"
    >
      {/* Subtle CRT / dot-matrix scanlines */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(0,0,0,0.65) 0px, rgba(0,0,0,0.65) 1px, transparent 1px, transparent 3px)",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex items-center justify-between gap-3">
        <span
          className={[
            "font-vt text-2xl sm:text-3xl tracking-[0.14em] leading-none",
            isError
              ? "text-red-400 drop-shadow-[0_0_8px_rgba(248,113,113,0.65)]"
              : "text-[#4ade80] drop-shadow-[0_0_8px_rgba(74,222,128,0.65)]",
          ].join(" ")}
          data-testid="status-text"
        >
          {LED_LABELS[status]}
        </span>

        <span
          className={[
            "h-2.5 w-2.5 rounded-full shrink-0",
            isError
              ? "bg-red-500 shadow-[0_0_8px_#ef4444]"
              : isBusy
              ? "bg-[#4ade80] animate-pulse shadow-[0_0_8px_#4ade80]"
              : "bg-[#22c55e] shadow-[0_0_6px_#22c55e]",
          ].join(" ")}
          aria-hidden="true"
        />
      </div>

      <p
        className={[
          "relative z-10 font-vt text-sm tracking-widest mt-1 truncate",
          isError ? "text-red-300/90" : "text-[#4ade80]/70",
        ].join(" ")}
        data-testid="status-subtext"
      >
        {isError && errorMessage ? errorMessage : SUB_LABELS[status]}
      </p>
    </div>
  );
}
