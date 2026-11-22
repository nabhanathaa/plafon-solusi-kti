import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Status } from "@/lib/types";
import { AnimatedNumber } from "./AnimatedNumber";
import { StatusBadge } from "./StatusBadge";
import { cn } from "./cn";

interface Props {
  label: string;
  value: number | null;
  unit?: string;
  decimals?: number;
  status: Status;
  hint?: ReactNode;
  tone?: "default" | "accent";
  className?: string;
  icon?: LucideIcon;
  warna?: string;
}

export function StatTile({ label, value, unit, decimals = 0, status, hint, tone = "default", className, icon: Icon, warna = "var(--c-accent)" }: Props) {
  return (
    <div className={cn("relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-line bg-raised p-3.5 shadow-[0_10px_28px_-16px_rgb(8_60_40/0.22)] transition-transform duration-300 hover:-translate-y-0.5", className)}>
      <span aria-hidden className="pointer-events-none absolute -top-8 -right-8 size-24 rounded-full opacity-[0.13]" style={{ background: warna }} />
      <div className="relative flex items-start justify-between gap-2">
        <p className="text-[12px] leading-snug text-ink-2">{label}</p>
        {Icon && (
          <span className="grid size-7 shrink-0 place-items-center rounded-lg" style={{ background: `color-mix(in srgb, ${warna} 16%, transparent)`, color: warna }}>
            <Icon className="size-4" strokeWidth={1.9} />
          </span>
        )}
      </div>
      <p className={cn("mt-3 text-[26px] leading-none font-medium tracking-[-0.03em]", tone === "accent" ? "text-accent" : "text-ink")}>
        {value == null ? "–" : <AnimatedNumber className="num" value={value} decimals={decimals} />}
        {unit && <span className="ml-1 text-[12px] font-normal tracking-normal text-ink-3">{unit}</span>}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <StatusBadge status={status} />
        {hint && <span className="text-[10.5px] text-ink-3">{hint}</span>}
      </div>
    </div>
  );
}
