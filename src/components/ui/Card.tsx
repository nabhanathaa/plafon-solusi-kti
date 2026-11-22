import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export function Card({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-[var(--radius-card)] border border-line bg-raised shadow-[0_1px_2px_rgb(8_60_40/0.04),0_10px_28px_-14px_rgb(8_60_40/0.16)]", className)} {...p} />;
}

export function SectionTitle({ eyebrow, title, action, id }: { eyebrow?: string; title: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-[11px] font-medium tracking-[0.08em] text-ink-3 uppercase">{eyebrow}</p>}
        <h2 id={id} className="text-[17px] leading-tight font-semibold tracking-[-0.01em] text-ink">
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn("border-0 border-t border-line", className)} />;
}
