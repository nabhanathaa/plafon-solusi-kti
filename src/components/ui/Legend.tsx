export function Legend({ items }: { items: { label: string; color: string; kind?: "line" | "area" | "dash" }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-3.5 gap-y-1 text-[11px] text-ink-2">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-1.5">
          {it.kind === "area" ? (
            <span aria-hidden className="h-2.5 w-3 rounded-[3px]" style={{ background: it.color, opacity: 0.45 }} />
          ) : it.kind === "dash" ? (
            <span aria-hidden className="h-0 w-3.5 border-t-2 border-dashed" style={{ borderColor: it.color }} />
          ) : (
            <span aria-hidden className="h-[2px] w-3.5 rounded-full" style={{ background: it.color }} />
          )}
          {it.label}
        </li>
      ))}
    </ul>
  );
}
