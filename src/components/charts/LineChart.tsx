import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { angka } from "@/lib/format";
import { niceMax, useSize } from "./useSize";

export interface Seri {
  key: string;
  label: string;
  color: string; // var(--c-…)
  values: number[];
  dashed?: boolean;
}

interface Props {
  series: Seri[];
  /** Isi area surplus di antara dua seri (atas > bawah). */
  fillBetween?: { upper: string; lower: string; color: string; label: string };
  bars?: { label: string; color: string; values: number[] };
  xLabels: string[];
  xTickEvery?: number;
  unit: string;
  height?: number;
  ariaLabel: string;
  yMax?: number;
  markX?: number; // indeks yang ditandai (misal jam sekarang)
  markLabel?: string;
  decimals?: number;
  shadeX?: { from: number; to: number; label?: string }[];
}

const PAD = { l: 38, r: 10, t: 10, b: 22 };

export function LineChart({ series, fillBetween, bars, xLabels, xTickEvery = 6, unit, height = 190, ariaLabel, yMax, markX, markLabel, decimals = 0, shadeX }: Props) {
  const [ref, W] = useSize<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = xLabels.length;
  const ymax = useMemo(() => yMax ?? niceMax(Math.max(1, ...series.flatMap((s) => s.values), ...(bars?.values ?? []))), [series, bars, yMax]);
  const iw = Math.max(0, W - PAD.l - PAD.r);
  const ih = height - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (n <= 1 ? 0 : (i / (n - 1)) * iw);
  const y = (v: number) => PAD.t + ih - (v / ymax) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * ymax);
  // jarak label sumbu-x minimal ~46 px: kelipatan xTickEvery
  let tickStep = xTickEvery;
  while (n > 1 && iw > 0 && (tickStep / (n - 1)) * iw < 46) tickStep += xTickEvery;

  const path = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");

  const area = useMemo(() => {
    if (!fillBetween || !W) return "";
    const up = series.find((s) => s.key === fillBetween.upper)?.values;
    const lo = series.find((s) => s.key === fillBetween.lower)?.values;
    if (!up || !lo) return "";
    // poligon per segmen di mana atas > bawah, dengan titik potong linear
    let d = "";
    for (let i = 0; i < n - 1; i++) {
      const a0 = up[i] - lo[i];
      const a1 = up[i + 1] - lo[i + 1];
      if (a0 <= 0 && a1 <= 0) continue;
      let x0 = i;
      let x1 = i + 1;
      if (a0 <= 0) x0 = i + a0 / (a0 - a1);
      if (a1 <= 0) x1 = i + a0 / (a0 - a1);
      const lerp = (arr: number[], t: number) => arr[Math.floor(t)] + (arr[Math.min(n - 1, Math.floor(t) + 1)] - arr[Math.floor(t)]) * (t - Math.floor(t));
      const X = (t: number) => PAD.l + (t / (n - 1)) * iw;
      d += `M${X(x0)},${y(lerp(up, x0))}L${X(x1)},${y(lerp(up, x1))}L${X(x1)},${y(lerp(lo, x1))}L${X(x0)},${y(lerp(lo, x0))}Z`;
    }
    return d;
  }, [fillBetween, series, n, W, iw, ymax]); // eslint-disable-line

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const i = Math.round(((px - PAD.l) / Math.max(1, iw)) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "ArrowRight") setHover((h) => Math.min(n - 1, (h ?? -1) + 1));
    if (e.key === "ArrowLeft") setHover((h) => Math.max(0, (h ?? n) - 1));
    if (e.key === "Escape") setHover(null);
  };

  const bw = bars ? Math.max(1.5, (iw / n) * 0.62) : 0;
  const tipKiri = hover != null && x(hover) > W * 0.6;

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height }}>
      {W > 0 && (
        <svg
          width={W}
          height={height}
          role="img"
          aria-label={ariaLabel}
          tabIndex={0}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          onKeyDown={onKey}
          onBlur={() => setHover(null)}
          className="touch-pan-y outline-none"
        >
          {shadeX?.map((s, k) => (
            <rect key={k} x={x(s.from)} y={PAD.t} width={Math.max(0, x(s.to) - x(s.from))} height={ih} fill="var(--c-sunken)" />
          ))}
          {ticks.map((t, k) => (
            <g key={k}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--c-line)" strokeWidth={1} strokeDasharray={k === 0 ? undefined : "2 4"} />
              <text x={PAD.l - 6} y={y(t)} dy="0.32em" textAnchor="end" className="num" fontSize={9.5} fill="var(--c-ink-3)">
                {angka(t, t < 10 && ymax < 10 ? 1 : 0)}
              </text>
            </g>
          ))}
          <text x={PAD.l - 6} y={PAD.t - 2} textAnchor="end" fontSize={9} fill="var(--c-ink-3)" />
          {xLabels.map((l, i) =>
            i % tickStep === 0 ? (
              <text key={i} x={x(i)} y={height - 6} textAnchor={i === 0 ? "start" : "middle"} fontSize={9.5} fill="var(--c-ink-3)" className="num">
                {l}
              </text>
            ) : null,
          )}
          {bars &&
            bars.values.map((v, i) =>
              v > 0.05 ? <rect key={i} x={x(i) - bw / 2} y={y(v)} width={bw} height={Math.max(0, y(0) - y(v))} rx={Math.min(3, bw / 2)} fill={bars.color} opacity={0.85} /> : null,
            )}
          {fillBetween && area && <path d={area} fill={fillBetween.color} opacity={0.32} />}
          {series.map((s) => (
            <path key={s.key} d={path(s.values)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dashed ? "4 4" : undefined} />
          ))}
          {markX != null && (
            <g>
              <line x1={x(markX)} x2={x(markX)} y1={PAD.t} y2={PAD.t + ih} stroke="var(--c-ink)" strokeWidth={1} strokeDasharray="2 3" />
              {markLabel && (
                <text x={x(markX) + (x(markX) > W - 60 ? -4 : 4)} y={PAD.t + 8} textAnchor={x(markX) > W - 60 ? "end" : "start"} fontSize={9.5} fill="var(--c-ink-2)">
                  {markLabel}
                </text>
              )}
            </g>
          )}
          {hover != null && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + ih} stroke="var(--c-ink-3)" strokeWidth={1} />
              {series.map((s) => (
                <circle key={s.key} cx={x(hover)} cy={y(s.values[hover] ?? 0)} r={4} fill={s.color} stroke="var(--c-raised)" strokeWidth={2} />
              ))}
            </g>
          )}
        </svg>
      )}
      {hover != null && W > 0 && (
        <div
          className="pointer-events-none absolute top-1 z-10 min-w-[132px] rounded-xl border border-line bg-raised/95 px-2.5 py-2 text-[11px] shadow-[0_6px_24px_rgb(0_0_0/0.10)] backdrop-blur-sm"
          style={tipKiri ? { right: W - x(hover) + 10 } : { left: x(hover) + 10 }}
        >
          <p className="mb-1 font-medium text-ink">{xLabels[hover]}</p>
          {series.map((s) => (
            <p key={s.key} className="flex items-center justify-between gap-3 text-ink-2">
              <span className="flex items-center gap-1.5">
                <span className="h-[2px] w-2.5 rounded-full" style={{ background: s.color }} />
                {s.label}
              </span>
              <span className="num text-ink">
                {angka(s.values[hover], decimals)} {unit}
              </span>
            </p>
          ))}
          {fillBetween && (() => {
            const up = series.find((s) => s.key === fillBetween.upper)?.values[hover] ?? 0;
            const lo = series.find((s) => s.key === fillBetween.lower)?.values[hover] ?? 0;
            return (
              <p className="mt-1 flex justify-between gap-3 border-t border-line pt-1 text-ink-2">
                <span>{fillBetween.label}</span>
                <span className="num text-ink">
                  {angka(Math.max(0, up - lo), decimals)} {unit}
                </span>
              </p>
            );
          })()}
          {bars && (
            <p className="flex justify-between gap-3 text-ink-2">
              <span>{bars.label}</span>
              <span className="num text-ink">
                {angka(bars.values[hover], decimals)} {unit}
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
