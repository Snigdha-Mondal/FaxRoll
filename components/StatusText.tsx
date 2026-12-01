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

const STATUS_LABELS: Record<FaxStatus, string> = {
  idle: "",
  dialing: "DIALING\u2026",
  connecting: "CONNECTING\u2026",
  receiving: "RECEIVING\u2026",
  done: "TRANSMISSION COMPLETE",
  error: "TRANSMISSION FAILED",
};

export default function StatusText({ status, errorMessage }: StatusTextProps) {
  if (status === "idle") return null;

  const isError = status === "error";
  return (
    <p
      className={[
        "font-mono text-xs tracking-widest text-center",
        isError ? "text-red-400" : "text-zinc-400",
      ].join(" ")}
      role={isError ? "alert" : "status"}
      aria-live="polite"
      data-testid="status-text"
    >
      {isError && errorMessage ? errorMessage : STATUS_LABELS[status]}
    </p>
  );
}
