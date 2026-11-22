import { useId, type ReactNode } from "react";
import { angka } from "@/lib/format";

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  decimals?: number;
  unit?: string;
  hint?: ReactNode;
  marks?: { value: number; label: string }[];
}

export function Slider({ label, value, min, max, step, onChange, decimals = 2, unit, hint, marks }: Props) {
  const id = useId();
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[12.5px] font-medium text-ink-2">
          {label}
        </label>
        <output htmlFor={id} className="num text-[13px] text-ink">
          {angka(value, decimals, decimals)}
          {unit && <span className="ml-0.5 text-ink-3">{unit}</span>}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="range mt-1"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ["--pct" as string]: `${pct}%` }}
        aria-valuetext={`${angka(value, decimals)} ${unit ?? ""}`}
      />
      {marks && (
        <div className="relative mt-0.5 h-4 text-[10px] text-ink-3" aria-hidden>
          {marks.map((m) => (
            <span key={m.value} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${((m.value - min) / (max - min)) * 100}%` }}>
              {m.label}
            </span>
          ))}
        </div>
      )}
      {hint && <p className="mt-1 text-[11px] leading-snug text-ink-3">{hint}</p>}
    </div>
  );
}
