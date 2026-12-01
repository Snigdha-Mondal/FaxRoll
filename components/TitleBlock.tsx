interface TitleBlockProps {
  title: string;
}

/**
 * Bold document title on the thermal roll.
 * Capped at 60 chars by SummaryContract; truncates with ellipsis as a safety net.
 */
export default function TitleBlock({ title }: TitleBlockProps) {
  const display = title.length > 60 ? title.slice(0, 57) + "..." : title;
  return (
    <div className="mb-3">
      <p className="font-mono text-xs text-zinc-500 uppercase tracking-widest mb-0.5">
        SUBJECT
      </p>
      <h2 className="font-mono font-bold text-sm text-zinc-900 leading-snug">
        {display}
      </h2>
    </div>
  );
}
