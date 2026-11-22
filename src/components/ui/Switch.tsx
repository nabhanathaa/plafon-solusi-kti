import { motion } from "framer-motion";
import { useId, type ReactNode } from "react";
import { cn } from "./cn";

export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: ReactNode }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="text-[12.5px] font-medium text-ink-2">
          {label}
        </label>
        {hint && <p className="mt-0.5 text-[11px] leading-snug text-ink-3">{hint}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative mt-0.5 h-6 w-10 shrink-0 rounded-full border transition-colors duration-200", checked ? "border-brand bg-brand" : "border-line-strong bg-sunken")}
      >
        <motion.span
          className={cn("absolute top-[2px] left-[2px] size-[18px] rounded-full", "bg-white shadow-[0_1px_2px_rgb(0_0_0/0.25)]")}
          animate={{ x: checked ? 16 : 0 }}
          transition={{ type: "tween", ease: [0.22, 1, 0.36, 1], duration: 0.22 }}
        />
      </button>
    </div>
  );
}
