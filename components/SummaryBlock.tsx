interface SummaryBlockProps {
  summary: string;
}

/**
 * Dense paragraph overview of the document — appears below the title,
 * above the takeaways list.
 */
export default function SummaryBlock({ summary }: SummaryBlockProps) {
  return (
    <div className="mb-2 border-l-2 border-zinc-400 pl-2">
      <p className="font-mono text-xs text-zinc-500 uppercase tracking-widest mb-0.5">
        OVERVIEW
      </p>
      <p className="font-mono text-xs text-zinc-700 leading-relaxed break-words [overflow-wrap:anywhere]">
        {summary}
      </p>
    </div>
  );
}
