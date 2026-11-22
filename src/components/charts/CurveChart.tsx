import { useState } from "react";
import { angka } from "@/lib/format";
import type { TitikKurva } from "@/lib/model";
import { niceMax, useSize } from "./useSize";

interface Props {
  data: TitikKurva[];
  theta: number;
  current: number;
  batasTanpa: number | null;
  batasStrategi: number | null;
  height?: number;
  labelStrategi: string;
}

const PAD = { l: 34, r: 12, t: 12, b: 26 };

/** Kurva "dinding akhir pekan": fraksi surplus (CF) terhadap kapasitas PLTS. */
export function CurveChart({ data, theta, current, batasTanpa, batasStrategi, height = 220, labelStrategi }: Props) {
  const [ref, W] = useSize<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  if (!data.length) return <div ref={ref} style={{ height }} />;
  const x0 = data[0].mwp;
  const x1 = data[data.length - 1].mwp;
  const ymax = niceMax(Math.max(theta * 1.6, ...data.map((d) => d.cfTanpa)));
  const iw = Math.max(0, W - PAD.l - PAD.r);
  const ih = height - PAD.t - PAD.b;
  const x = (v: number) => PAD.l + ((v - x0) / (x1 - x0)) * iw;
  const y = (v: number) => PAD.t + ih - (Math.min(v, ymax) / ymax) * ih;
  const line = (k: "cfTanpa" | "cfStrategi") => data.map((d, i) => `${i ? "L" : "M"}${x(d.mwp).toFixed(1)},${y(d[k]).toFixed(1)}`).join("");
  const xt: number[] = [];
  for (let v = Math.ceil(x0); v <= x1; v += 0.5) xt.push(v);
  const h = hover != null ? data[hover] : null;
  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {W > 0 && (
        <svg
          width={W}
          height={height}
          role="img"
          aria-label={`Kurva fraksi surplus terhadap kapasitas PLTS. Batas pada theta ${theta}%: tanpa pengelolaan ${batasTanpa ? angka(batasTanpa, 2) : "sudah terlampaui"} MWp, dengan strategi ${batasStrategi ? angka(batasStrategi, 2) : "sudah terlampaui"} MWp.`}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const v = x0 + ((e.clientX - r.left - PAD.l) / Math.max(1, iw)) * (x1 - x0);
            let best = 0;
            data.forEach((d, i) => Math.abs(d.mwp - v) < Math.abs(data[best].mwp - v) && (best = i));
            setHover(best);
          }}
          onPointerLeave={() => setHover(null)}
          className="touch-pan-y"
        >
          <rect x={PAD.l} y={y(ymax)} width={iw} height={Math.max(0, y(theta) - y(ymax))} fill="var(--c-bad)" opacity={0.05} />
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <g key={f}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(f * ymax)} y2={y(f * ymax)} stroke="var(--c-line)" strokeDasharray={f ? "2 4" : undefined} />
              <text x={PAD.l - 6} y={y(f * ymax)} dy="0.32em" textAnchor="end" fontSize={9.5} fill="var(--c-ink-3)" className="num">
                {angka(f * ymax, 0)}%
              </text>
            </g>
          ))}
          {xt.map((v) => (
            <text key={v} x={x(v)} y={height - 8} textAnchor="middle" fontSize={9.5} fill="var(--c-ink-3)" className="num">
              {angka(v, 1)}
            </text>
          ))}
          <line x1={PAD.l} x2={W - PAD.r} y1={y(theta)} y2={y(theta)} stroke="var(--c-bad)" strokeWidth={1.25} strokeDasharray="5 4" />
          <text x={W - PAD.r} y={y(theta) - 5} textAnchor="end" fontSize={9.5} fill="var(--c-bad)">
            θ = {angka(theta, 0)}%
          </text>
          <path d={line("cfTanpa")} fill="none" stroke="var(--c-ink-3)" strokeWidth={2} strokeDasharray="4 4" />
          <path d={line("cfStrategi")} fill="none" stroke="var(--c-surplus)" strokeWidth={2} />
          <line x1={x(current)} x2={x(current)} y1={PAD.t} y2={PAD.t + ih} stroke="var(--c-ink)" strokeWidth={1} />
          <text x={x(current) + 4} y={PAD.t + 9} fontSize={9.5} fill="var(--c-ink)">
            pilihan
          </text>
          {batasTanpa != null && <circle cx={x(batasTanpa)} cy={y(theta)} r={4.5} fill="var(--c-raised)" stroke="var(--c-ink-3)" strokeWidth={2} />}
          {batasStrategi != null && <circle cx={x(batasStrategi)} cy={y(theta)} r={4.5} fill="var(--c-surplus)" stroke="var(--c-raised)" strokeWidth={2} />}
          {h && (
            <g pointerEvents="none">
              <line x1={x(h.mwp)} x2={x(h.mwp)} y1={PAD.t} y2={PAD.t + ih} stroke="var(--c-ink-3)" />
              <circle cx={x(h.mwp)} cy={y(h.cfTanpa)} r={3.5} fill="var(--c-ink-3)" />
              <circle cx={x(h.mwp)} cy={y(h.cfStrategi)} r={3.5} fill="var(--c-surplus)" />
            </g>
          )}
          <text x={PAD.l + iw / 2} y={height} textAnchor="middle" fontSize={9} fill="var(--c-ink-3)" />
        </svg>
      )}
      {h && (
        <div
          className="pointer-events-none absolute top-1 z-10 rounded-xl border border-line bg-raised/95 px-2.5 py-1.5 text-[11px] shadow-[0_6px_24px_rgb(0_0_0/0.10)]"
          style={x(h.mwp) > W * 0.55 ? { right: W - x(h.mwp) + 10 } : { left: x(h.mwp) + 10 }}
        >
          <p className="font-medium text-ink">{angka(h.mwp, 1)} MWp</p>
          <p className="flex justify-between gap-3 text-ink-2">
            <span>Tanpa pengelolaan</span>
            <span className="num text-ink">{angka(h.cfTanpa, 1)}%</span>
          </p>
          <p className="flex justify-between gap-3 text-ink-2">
            <span>{labelStrategi}</span>
            <span className="num text-ink">{angka(h.cfStrategi, 1)}%</span>
          </p>
        </div>
      )}
    </div>
  );
}
