import { cn } from "../ui/cn";

/** Logo: garis plafon (batas atas) di atas rangka panel. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8", className)}>
      <defs><linearGradient id="mk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0f8a5f" /><stop offset="1" stopColor="#0a5c3f" /></linearGradient></defs>
      <rect width="32" height="32" rx="9" fill="url(#mk)" />
      <path d="M7 9.5h18" stroke="#ffd25e" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M9.5 23.5l3-9h7l3 9" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M11.2 19h9.6M16 14.5v9" stroke="#ffffff" strokeWidth="1.3" />
    </svg>
  );
}

export function Wordmark({ invert = false }: { invert?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <Mark />
      <div className="leading-none">
        <p className={cn("text-[15px] font-semibold tracking-[0.14em]", invert ? "text-white" : "text-ink")}>PLAFON</p>
        <p className={cn("mt-1 text-[10.5px]", invert ? "text-white/55" : "text-ink-3")}>Batas ekspansi PLTS kampus</p>
      </div>
    </div>
  );
}
