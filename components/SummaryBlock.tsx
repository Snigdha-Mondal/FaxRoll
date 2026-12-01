interface SummaryBlockProps {
  summary: string;
}

/**
 * Handwritten paragraph overview of the document — appears below the title,
 * above the takeaways list.
 */
export default function SummaryBlock({ summary }: SummaryBlockProps) {
  return (
    <div className="mb-2 border-l-2 border-zinc-400 pl-2.5">
      <p className="font-vt text-xs text-zinc-500 uppercase tracking-widest mb-0.5 leading-none">
        OVERVIEW
      </p>
      <p className="font-hand font-medium text-[15px] text-zinc-800 leading-[1.2] break-words [overflow-wrap:anywhere]">
        {summary}
      </p>
    </div>
  );
}
