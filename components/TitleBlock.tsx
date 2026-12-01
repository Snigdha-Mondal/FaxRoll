interface TitleBlockProps {
  title: string;
}

export default function TitleBlock({ title }: TitleBlockProps) {
  const display = title.length > 80 ? title.slice(0, 77) + "..." : title;
  return (
    <div className="mb-2">
      <p className="font-vt text-xs text-zinc-500 uppercase tracking-widest mb-0.5 leading-none">
        SUBJECT
      </p>
      <h2 className="font-hand font-bold text-lg text-zinc-900 leading-[1.18] break-words [overflow-wrap:anywhere]">
        {display}
      </h2>
    </div>
  );
}
