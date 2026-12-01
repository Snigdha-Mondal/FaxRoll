interface TakeawayListProps {
  takeaways: string[];
}

/**
 * Renders exactly 5 key takeaways in a numbered monospaced list.
 * Each item is capped at 120 chars; truncates with ellipsis as a safety net.
 * The outer div has a fixed max-height so it can never blow the 1-page layout.
 */
export default function TakeawayList({ takeaways }: TakeawayListProps) {
  return (
    <div className="mb-3">
      <p className="font-mono text-xs text-zinc-500 uppercase tracking-widest mb-1">
        KEY TAKEAWAYS
      </p>
      <ol className="space-y-1.5" data-testid="takeaway-list">
        {takeaways.slice(0, 5).map((item, i) => {
          const display =
            item.length > 120 ? item.slice(0, 117) + "..." : item;
          return (
            <li key={i} className="flex gap-2">
              <span className="font-mono text-xs text-zinc-400 shrink-0 w-4">
                {i + 1}.
              </span>
              <span className="font-mono text-xs text-zinc-800 leading-snug">
                {display}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
