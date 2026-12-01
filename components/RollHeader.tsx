/**
 * Retro VT323 fax header printed at the top of every thermal sheet.
 * TO: STUDENT | FROM: FAXROLL | PAGE 1 OF 1
 */
export default function RollHeader() {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "/");

  return (
    <div className="border-b border-zinc-400/80 pb-1.5 mb-2.5">
      <p className="font-vt text-lg text-zinc-800 tracking-wider leading-none">
        TO: STUDENT &nbsp;|&nbsp; FROM: FAXROLL &nbsp;|&nbsp; PAGE 1 OF 1
      </p>
      <p className="font-vt text-sm text-zinc-600 tracking-wider leading-none mt-1">
        DATE: {dateStr} &nbsp;|&nbsp; TRANSMISSION COMPLETE
      </p>
    </div>
  );
}
