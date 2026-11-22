import { angka } from "@/lib/format";
import { cn } from "../ui/cn";

/** Batang horizontal dengan label langsung; cocok untuk peringkat dan perbandingan model. */
export function HBar({
  rows,
  max,
  unit = "",
  decimals = 2,
  ariaLabel,
}: {
  rows: { label: string; value: number; color?: string; note?: string; emphasis?: boolean }[];
  max?: number;
  unit?: string;
  decimals?: number;
  ariaLabel: string;
}) {
  const m = max ?? Math.max(...rows.map((r) => Math.abs(r.value)), 1e-9);
  return (
    <ul aria-label={ariaLabel} className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-[12px]">
            <span className={cn("min-w-0 truncate", r.emphasis ? "font-medium text-ink" : "text-ink-2")}>{r.label}</span>
            <span className="num shrink-0 text-ink">
              {angka(r.value, decimals)}
              {unit}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-sunken">
            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.max(1.5, (Math.max(0, r.value) / m) * 100)}%`, background: r.color ?? "var(--c-ink)" }} />
          </div>
          {r.note && <p className="mt-0.5 text-[10.5px] text-ink-3">{r.note}</p>}
        </li>
      ))}
    </ul>
  );
}
