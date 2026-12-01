interface TitleBlockProps {
  title: string;
}

export default function TitleBlock({ title }: TitleBlockProps) {
  const display = title.length > 80 ? title.slice(0, 77) + "..." : title;
  return (
    <div className="mb-2">
      <p className="font-mono text-xs text-zinc-500 uppercase tracking-widest mb-0.5">
        SUBJECT
      </p>
      <h2 className="font-mono font-bold text-sm text-zinc-900 leading-snug break-words [overflow-wrap:anywhere]">
        {display}
      </h2>
    </div>
  );
}
