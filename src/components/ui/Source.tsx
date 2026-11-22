import type { ReactNode } from "react";
import { cn } from "./cn";

/** Catatan sumber kecil di bawah angka atau grafik. */
export function Source({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("mt-2 text-[11px] leading-relaxed text-ink-3", className)}>{children}</p>;
}
