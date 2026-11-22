import { useState } from "react";
import { angka } from "@/lib/format";
import { niceMax, useSize } from "./useSize";

interface Props {
  labels: string[];
  values: number[];
  /** Nilai kedua yang ditumpuk di bawah (misal bagian yang terserap). */
  overlay?: { values: number[]; label: string; color: string };
  color: string;
  label: string;
  unit: string;
  height?: number;
  ariaLabel: string;
  decimals?: number;
}

const PAD = { l: 34, r: 6, t: 10, b: 22 };

export function BarChart({ labels, values, overlay, color, label, unit, height = 170, ariaLabel, decimals = 1 }: Props) {
  const [ref, W] = useSize<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = labels.length;
  const ymax = niceMax(Math.max(0.001, ...values));
  const iw = Math.max(0, W - PAD.l - PAD.r);
  const ih = height - PAD.t - PAD.b;
  const slot = iw / Math.max(1, n);
  const bw = Math.max(4, Math.min(28, slot - 4));
  const y = (v: number) => PAD.t + ih - (v / ymax) * ih;
  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {W > 0 && (
        <svg width={W} height={height} role="img" aria-label={ariaLabel}>
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(f * ymax)} y2={y(f * ymax)} stroke="var(--c-line)" strokeDasharray={f ? "2 4" : undefined} />
              <text x={PAD.l - 6} y={y(f * ymax)} dy="0.32em" textAnchor="end" fontSize={9.5} fill="var(--c-ink-3)" className="num">
                {angka(f * ymax, ymax < 10 ? 1 : 0)}
              </text>
            </g>
          ))}
          {values.map((v, i) => {
            const cx = PAD.l + slot * i + slot / 2;
            const h = Math.max(0, y(0) - y(v));
            const o = overlay?.values[i] ?? 0;
            const ho = Math.max(0, y(0) - y(Math.min(o, v)));
            return (
              <g
                key={i}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                tabIndex={0}
                aria-label={`${labels[i]}: ${angka(v, decimals)} ${unit}`}
                className="outline-none"
              >
                <rect x={PAD.l + slot * i} y={PAD.t} width={slot} height={ih} fill="transparent" />
                {h > 0 && <rect x={cx - bw / 2} y={y(v)} width={bw} height={h} rx={Math.min(4, bw / 2)} fill={color} opacity={hover == null || hover === i ? 1 : 0.55} />}
                {overlay && ho > 0 && <rect x={cx - bw / 2} y={y(0) - ho} width={bw} height={ho} rx={Math.min(4, bw / 2)} fill={overlay.color} stroke="var(--c-raised)" strokeWidth={2} />}
                <text x={cx} y={height - 6} textAnchor="middle" fontSize={9.5} fill="var(--c-ink-3)">
                  {labels[i]}
                </text>
              </g>
            );
          })}
        </svg>
      )}
      {hover != null && W > 0 && (
        <div
          className="pointer-events-none absolute top-0 z-10 rounded-xl border border-line bg-raised/95 px-2.5 py-1.5 text-[11px] shadow-[0_6px_24px_rgb(0_0_0/0.10)]"
          style={{ left: Math.min(W - 150, Math.max(0, PAD.l + slot * hover + slot / 2 - 60)) }}
        >
          <p className="font-medium text-ink">{labels[hover]}</p>
          <p className="flex justify-between gap-3 text-ink-2">
            <span>{label}</span>
            <span className="num text-ink">
              {angka(values[hover], decimals)} {unit}
            </span>
          </p>
          {overlay && (
            <p className="flex justify-between gap-3 text-ink-2">
              <span>{overlay.label}</span>
              <span className="num text-ink">
                {angka(overlay.values[hover], decimals)} {unit}
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
