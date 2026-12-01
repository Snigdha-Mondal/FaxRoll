/**
 * Retro monospaced header printed at the top of every fax.
 * TO: STUDENT | FROM: FAXROLL | PAGE 1 OF 1
 */
export default function RollHeader() {
  const now = new Date();
  const dateStr = now
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "/");

  return (
    <div className="border-b border-zinc-400 pb-2 mb-3">
      <p className="font-mono text-xs text-zinc-700 tracking-wider">
        TO: STUDENT &nbsp;|&nbsp; FROM: FAXROLL &nbsp;|&nbsp; PAGE 1 OF 1
      </p>
      <p className="font-mono text-xs text-zinc-500 mt-0.5">
        DATE: {dateStr} &nbsp;|&nbsp; TRANSMISSION COMPLETE
      </p>
    </div>
  );
}
