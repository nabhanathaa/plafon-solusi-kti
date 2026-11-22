import { motion } from "framer-motion";
import { useId } from "react";
import { cn } from "./cn";

export function Tabs<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: { value: T; label: string }[]; label: string }) {
  const id = useId();
  return (
    <div role="tablist" aria-label={label} className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto border-b border-line px-4">
      {items.map((it) => {
        const aktif = it.value === value;
        return (
          <button
            key={it.value}
            role="tab"
            type="button"
            aria-selected={aktif}
            onClick={() => onChange(it.value)}
            onKeyDown={(e) => {
              const i = items.findIndex((x) => x.value === value);
              if (e.key === "ArrowRight") onChange(items[(i + 1) % items.length].value);
              if (e.key === "ArrowLeft") onChange(items[(i - 1 + items.length) % items.length].value);
            }}
            className={cn("relative h-10 shrink-0 px-2.5 text-[13px] font-medium transition-colors", aktif ? "text-ink" : "text-ink-3 hover:text-ink-2")}
          >
            {it.label}
            {aktif && <motion.span layoutId={`tab-${id}`} className="absolute inset-x-1.5 -bottom-px h-[3px] rounded-full bg-accent" transition={{ type: "tween", duration: 0.25, ease: [0.22, 1, 0.36, 1] }} />}
          </button>
        );
      })}
    </div>
  );
}
