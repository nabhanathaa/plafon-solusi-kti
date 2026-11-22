import { motion } from "framer-motion";
import { useId } from "react";
import { cn } from "./cn";

interface Opsi<T extends string> {
  value: T;
  label: string;
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  options: Opsi<T>[];
  label: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label} className={cn("relative flex rounded-xl border border-line bg-sunken p-0.5", className)}>
      {options.map((o) => {
        const aktif = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={aktif}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative z-0 flex-1 rounded-[10px] px-2.5 font-medium whitespace-nowrap transition-colors duration-200",
              size === "sm" ? "h-7 text-[11.5px]" : "h-8 text-[12.5px]",
              aktif ? "text-brand-ink" : "text-ink-3 hover:text-ink-2",
            )}
          >
            {aktif && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 -z-10 rounded-[10px] bg-gradient-to-br from-[#12a06a] to-[#0b6b47] shadow-[0_4px_10px_-4px_rgb(10_92_63/0.55)]"
                transition={{ type: "tween", ease: [0.22, 1, 0.36, 1], duration: 0.28 }}
              />
            )}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
