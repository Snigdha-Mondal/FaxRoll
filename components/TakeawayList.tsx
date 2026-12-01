interface TakeawayListProps {
  takeaways: string[];
  visibleCount?: number;
}

/**
 * Renders up to 7 key takeaways in a numbered monospaced list.
 * Each item capped at 200 chars with ellipsis safety net.
 */
export default function TakeawayList({
  takeaways,
  visibleCount = 7,
}: TakeawayListProps) {
  const count = Math.max(0, Math.min(visibleCount, 7));
  return (
    <div className="mb-2">
      <p className="font-mono text-xs text-zinc-500 uppercase tracking-widest mb-1">
        KEY TAKEAWAYS
      </p>
      <ol className="space-y-1" data-testid="takeaway-list">
        {takeaways.slice(0, count).map((item, i) => {
          const display =
            item.length > 200 ? item.slice(0, 197) + "..." : item;
          return (
            <li key={i} className="flex gap-2">
              <span className="font-mono text-xs text-zinc-400 shrink-0 w-4">
                {i + 1}.
              </span>
              <span className="font-mono text-xs text-zinc-800 leading-snug break-words [overflow-wrap:anywhere]">
                {display}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
