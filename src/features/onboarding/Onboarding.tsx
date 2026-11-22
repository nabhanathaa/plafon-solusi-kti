import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Mark } from "@/components/layout/Wordmark";
import { usePreferensi } from "@/lib/preferensi";

const SLIDE = [
  {
    judul: "PLTS kampus punya plafon",
    isi: "PLTS 1,51 MWp UNTAN hampir selalu terserap. Masalah baru muncul saat kapasitas ditambah: di akhir pekan, kampus sepi dan produksi mulai terbuang.",
    gambar: "dinding",
  },
  {
    judul: "Geser beban, bukan beli baterai dulu",
    isi: "Pompa tandon, aerasi IPAL, RO, EV, dan pre-cooling dijadwalkan ke jam surplus memakai ramalan cuaca. Optimasi MILP menunjukkan langkah ini lebih murah daripada baterai.",
    gambar: "geser",
  },
  {
    judul: "Setiap angka berlabel",
    isi: "Data resmi, hasil model, asumsi, simulasi, atau ramalan langsung. Beban per jam adalah skenario sampai UNTAN memasang meter per jam.",
    gambar: "label",
  },
];

function Ilustrasi({ jenis }: { jenis: string }) {
  if (jenis === "dinding")
    return (
      <svg viewBox="0 0 240 150" className="w-full" aria-hidden>
        <line x1="10" y1="34" x2="230" y2="34" stroke="var(--c-pv)" strokeWidth="2" strokeDasharray="5 4" />
        <text x="230" y="27" textAnchor="end" fontSize="10" fill="var(--c-pv)">plafon</text>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const h = i >= 5 ? 92 : 62;
          return <rect key={i} x={18 + i * 31} y={140 - h} width="22" height={h} rx="5" fill={i >= 5 ? "var(--c-surplus)" : "var(--c-line-strong)"} opacity={i >= 5 ? 0.9 : 1} />;
        })}
        <path d="M15 120 C 60 30, 180 30, 225 120" fill="none" stroke="var(--c-pv)" strokeWidth="2.5" />
      </svg>
    );
  if (jenis === "geser")
    return (
      <svg viewBox="0 0 240 150" className="w-full" aria-hidden>
        <path d="M15 130 C 70 20, 170 20, 225 130" fill="var(--c-pv)" opacity="0.18" />
        <path d="M15 130 C 70 20, 170 20, 225 130" fill="none" stroke="var(--c-pv)" strokeWidth="2.5" />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={84 + i * 19} y={78 - (i % 2) * 10} width="14" height={52 + (i % 2) * 10} rx="4" fill="var(--c-ink)" opacity="0.85" />
        ))}
        <path d="M30 138 h40" stroke="var(--c-ink-3)" strokeWidth="2" strokeDasharray="3 4" />
        <path d="M60 128 l14 0 m-6 -6 l6 6 l-6 6" stroke="var(--c-ink-2)" strokeWidth="1.8" fill="none" />
      </svg>
    );
  return (
    <svg viewBox="0 0 240 150" className="w-full" aria-hidden>
      {[
        ["Data resmi", "var(--c-good)"],
        ["Hasil model", "var(--c-load)"],
        ["Asumsi", "var(--c-warn)"],
        ["Simulasi", "var(--c-ink-3)"],
      ].map(([t, c], i) => (
        <g key={t} transform={`translate(${30 + (i % 2) * 96} ${36 + Math.floor(i / 2) * 46})`}>
          <rect width="86" height="30" rx="15" fill="none" stroke={c} strokeWidth="1.5" />
          <circle cx="15" cy="15" r="3.5" fill={c} />
          <text x="25" y="19" fontSize="11" fill="var(--c-ink)">{t}</text>
        </g>
      ))}
    </svg>
  );
}

export function Onboarding() {
  const { sudahOrientasi, atur } = usePreferensi();
  const [i, setI] = useState(0);
  const selesai = () => atur({ sudahOrientasi: true });
  return (
    <AnimatePresence>
      {!sudahOrientasi && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Pengenalan PLAFON"
          className="hero-bg absolute inset-0 z-50 flex flex-col overflow-hidden text-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <svg aria-hidden className="anim-spin-slow pointer-events-none absolute -top-24 -right-24 size-80 opacity-[0.14]" viewBox="0 0 200 200" fill="none" stroke="#fff">
            <circle cx="100" cy="100" r="34" fill="#ffd25e" stroke="none" />
            {Array.from({ length: 16 }, (_, i) => (
              <line key={i} x1="100" y1="100" x2={100 + 96 * Math.cos((i * Math.PI) / 8)} y2={100 + 96 * Math.sin((i * Math.PI) / 8)} strokeWidth="1.2" />
            ))}
            <circle cx="100" cy="100" r="64" />
          </svg>
          <div className="relative flex items-center justify-between px-6 pt-6">
            <div className="flex items-center gap-2.5">
              <Mark className="size-7" />
              <span className="text-[14px] font-semibold tracking-[0.14em] text-white">PLAFON</span>
            </div>
            <button type="button" onClick={selesai} className="rounded-lg px-2 py-1 text-[13px] font-medium text-white/80 hover:text-white">
              Lewati
            </button>
          </div>
          <div className="relative mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-end px-6 pb-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="anim-float mb-10 rounded-3xl bg-white p-6 text-ink shadow-[0_30px_60px_-24px_rgb(0_0_0/0.45)]">
                  <Ilustrasi jenis={SLIDE[i].gambar} />
                </div>
                <p className="num text-[12px] text-[#ffd25e]">0{i + 1} / 03</p>
                <h2 className="mt-2 text-[28px] leading-[1.1] font-semibold tracking-[-0.025em] text-white">{SLIDE[i].judul}</h2>
                <p className="mt-3 text-[14px] leading-relaxed text-white/80">{SLIDE[i].isi}</p>
              </motion.div>
            </AnimatePresence>
            <div className="mt-8 flex items-center justify-between">
              <div className="flex gap-1.5" aria-hidden>
                {SLIDE.map((_, k) => (
                  <span key={k} className={`h-1.5 rounded-full transition-all duration-300 ${k === i ? "w-6 bg-white" : "w-1.5 bg-white/35"}`} />
                ))}
              </div>
              <button
                type="button"
                onClick={() => (i < SLIDE.length - 1 ? setI(i + 1) : selesai())}
                className="inline-flex h-11 items-center gap-2 rounded-2xl bg-white px-5 text-[14px] font-semibold text-[#0a5c3f] transition-transform active:scale-[0.98]"
              >
                {i < SLIDE.length - 1 ? "Lanjut" : "Mulai"} <ArrowRight className="size-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
