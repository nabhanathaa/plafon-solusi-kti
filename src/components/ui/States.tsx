import { AlertTriangle, Inbox, RotateCw } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "./cn";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-xl bg-sunken", className)} />;
}

export function LoadingBlock({ label = "Memuat data", rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div role="status" aria-live="polite" className="space-y-2.5">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={i === 0 ? "h-28" : "h-16"} />
      ))}
    </div>
  );
}

export function ErrorState({ title = "Data tidak dapat dimuat", detail, onRetry, children }: { title?: string; detail?: string; onRetry?: () => void; children?: ReactNode }) {
  return (
    <div role="alert" className="rounded-2xl border border-bad/30 bg-bad/5 p-4">
      <div className="flex gap-3">
        <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-bad" />
        <div className="min-w-0 text-[12.5px]">
          <p className="font-medium text-ink">{title}</p>
          {detail && <p className="mt-0.5 break-words text-ink-2">{detail}</p>}
          {children}
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg border border-line-strong bg-raised px-3 text-[12px] font-medium text-ink transition-colors hover:bg-sunken active:scale-[0.98]"
            >
              <RotateCw aria-hidden className="size-3.5" /> Coba lagi
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({ title, detail, icon }: { title: string; detail?: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line-strong px-5 py-8 text-center">
      <div className="mb-2 text-ink-3">{icon ?? <Inbox aria-hidden className="size-5" />}</div>
      <p className="text-[13px] font-medium text-ink">{title}</p>
      {detail && <p className="mt-1 max-w-[34ch] text-[12px] leading-relaxed text-ink-3">{detail}</p>}
    </div>
  );
}
