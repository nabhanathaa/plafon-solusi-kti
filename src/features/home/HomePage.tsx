import { ArrowUpRight, BookOpen, CalendarClock, Gauge, Leaf, Pause, Play, Sun, Zap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LineChart } from "@/components/charts/LineChart";
import { Page, Reveal } from "@/components/layout/Page";
import { TopBar } from "@/components/layout/TopBar";
import { Card, SectionTitle } from "@/components/ui/Card";
import { Legend } from "@/components/ui/Legend";
import { Source } from "@/components/ui/Source";
import { ErrorState, LoadingBlock, Skeleton } from "@/components/ui/States";
import { StatTile } from "@/components/ui/StatTile";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/components/ui/cn";
import { useRingkasan } from "@/lib/data";
import { angka, jamLabel, tanggalISOPanjang, tanggalPanjang, tambahHari } from "@/lib/format";
import { LABEL_TIPE, PARAM_DASAR, TIPE_KODE, tipeHariPerkiraan, type TipeHari } from "@/lib/model";
import { useRamalanOpenMeteo } from "@/lib/openmeteo";
import { usePreferensi, type Peran } from "@/lib/preferensi";
import { hariIniWIB, jamIniWIB, olahRamalan } from "@/lib/ramalanPLTS";
import { useSistem } from "@/lib/sistem";

const JAM = Array.from({ length: 24 }, (_, j) => jamLabel(j));

function sapaan() {
  const j = jamIniWIB();
  return j < 11 ? "Selamat pagi" : j < 15 ? "Selamat siang" : j < 18 ? "Selamat sore" : "Selamat malam";
}

function HariIni() {
  const [ulang, setUlang] = useState(0);
  const om = useRamalanOpenMeteo(ulang);
  const { dasar } = useSistem(PARAM_DASAR);
  const tgl = hariIniWIB();
  const jam = jamIniWIB();
  const hari = useMemo(() => {
    if (om.status !== "siap" || !dasar) return null;
    return olahRamalan(om.data, dasar.d, PARAM_DASAR, dasar.PR.mid, 1.51).find((h) => h.tanggal === tgl) ?? null;
  }, [om, dasar, tgl]);

  const tipe = tipeHariPerkiraan(tgl);
  const libur = TIPE_KODE.indexOf(tipe) >= 3;

  return (
    <Card className="overflow-hidden">
      <div className="flex items-start justify-between gap-3 px-4 pt-4">
        <div>
          <p className="flex items-center gap-1.5 text-[12px] text-ink-3"><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-surplus opacity-60" /><span className="relative inline-flex size-2 rounded-full bg-surplus" /></span>PLTS 1,51 MWp · hari ini</p>
          <p className="mt-1 text-[15px] font-semibold text-ink">
            {hari == null ? "Mengambil ramalan cuaca" : hari.surplus > 1 ? `Surplus siang diperkirakan ${angka(hari.surplus, 0)} kWh` : "Semua produksi PLTS terserap kampus"}
          </p>
        </div>
        <StatusBadge status={hari ? "langsung" : "model"} />
      </div>

      {om.status === "galat" ? (
        <div className="p-4">
          <ErrorState title="Ramalan Open-Meteo belum bisa diambil" detail={`${om.pesan}. Tanpa ramalan, aplikasi tetap menampilkan profil rata-rata hasil model di bawah.`} onRetry={() => setUlang((x) => x + 1)} />
        </div>
      ) : hari == null ? (
        <div className="space-y-2 p-4" role="status" aria-live="polite">
          <span className="sr-only">Memuat ramalan</span>
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-[150px]" />
        </div>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-3 gap-2 px-3">
            {[
              { l: "Energi PLTS", v: hari.energiPV / 1000, d: 2, u: "MWh", c: "var(--c-pv)", i: Sun },
              { l: "Daya puncak", v: hari.puncakPV, d: 0, u: "kW", c: "var(--c-surplus)", i: Zap },
              { l: "Beban", v: hari.energiBeban / 1000, d: 1, u: "MWh", c: "var(--c-load)", i: Gauge },
            ].map((x) => (
              <div key={x.l} className="rounded-xl px-2.5 py-2" style={{ background: `color-mix(in srgb, ${x.c} 11%, transparent)` }}>
                <p className="flex items-center gap-1 text-[11px] text-ink-2">
                  <x.i className="size-3" style={{ color: x.c }} /> {x.l}
                </p>
                <p className="num mt-0.5 text-[16px] text-ink">
                  {angka(x.v, x.d)}
                  <span className="ml-0.5 text-[10.5px] text-ink-3">{x.u}</span>
                </p>
              </div>
            ))}
          </div>
          <div className="px-3 pt-3">
            <LineChart
              ariaLabel="Ramalan daya PLTS dan beban kampus hari ini per jam"
              xLabels={JAM}
              series={[
                { key: "pv", label: "PLTS", color: "var(--c-pv)", values: hari.pv },
                { key: "beban", label: "Beban", color: "var(--c-load)", values: hari.beban },
              ]}
              fillBetween={{ upper: "pv", lower: "beban", color: "var(--c-surplus)", label: "Surplus" }}
              unit="kW"
              height={168}
              markX={jam}
              markLabel="sekarang"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-1 pb-3">
            <Legend
              items={[
                { label: "PLTS (ramalan)", color: "var(--c-pv)" },
                { label: "Beban (skenario)", color: "var(--c-load)" },
                { label: "Surplus", color: "var(--c-surplus)", kind: "area" },
              ]}
            />
          </div>
        </>
      )}
      <div className="border-t border-line px-4 py-2.5">
        <p className="text-[11px] leading-relaxed text-ink-3">
          {LABEL_TIPE[tipe]} ({libur ? "beban rendah" : "beban penuh"}, perkiraan dari kalender akademik; libur nasional 2026 belum dimasukkan). Radiasi: Open-Meteo best_match. Beban: skenario Tabel 4.40 × pertumbuhan 1,21.
        </p>
      </div>
    </Card>
  );
}

function AksiPeran({ peran }: { peran: Peran }) {
  const isi = {
    pengelola: { to: "/ramalan", icon: CalendarClock, judul: "Rencana beban fleksibel 48 jam", isi: "Pompa tandon, aerasi IPAL, RO, EV, dan pre-cooling ditempatkan di jam surplus." },
    pimpinan: { to: "/plafon", icon: Gauge, judul: "Uji batas ekspansi PLTS", isi: "Berapa MWp yang masih aman sebelum surplus akhir pekan terbuang lebih dari 5%?" },
    peneliti: { to: "/metode", icon: BookOpen, judul: "Periksa metode dan keterbatasan", isi: "Delapan tahap analisis, sumber data, asumsi, dan apa yang belum diukur." },
  }[peran];
  const Icon = isi.icon;
  return (
    <Link to={isi.to} className="hero-bg group relative flex items-center gap-3.5 overflow-hidden rounded-[var(--radius-card)] p-4 text-white shadow-[0_16px_32px_-16px_rgb(10_92_63/0.7)] transition-transform duration-300 hover:-translate-y-0.5 active:scale-[0.99]">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/18 ring-1 ring-white/25">
        <Icon className="size-5" strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold">{isi.judul}</span>
        <span className="mt-0.5 block text-[12px] leading-snug text-white/80">{isi.isi}</span>
      </span>
      <ArrowUpRight className="size-5 shrink-0 opacity-60 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </Link>
  );
}

function Arsip() {
  const { dasar, beban, deret } = useSistem(PARAM_DASAR);
  // bawaan: tanggal yang sama dengan hari ini, pada tahun 2025
  const [hari, setHari] = useState(() => {
    const md = hariIniWIB().slice(5);
    const t = Date.parse(`2025-${md === "02-29" ? "02-28" : md}T00:00:00Z`) - Date.parse("2023-01-01T00:00:00Z");
    return Math.round(t / 86400000);
  });
  const [jalan, setJalan] = useState(false);
  const n = dasar?.d.tipeHari.length ?? 1096;

  useEffect(() => {
    if (!jalan) return;
    const id = setInterval(() => setHari((h) => (h + 1) % n), 650);
    return () => clearInterval(id);
  }, [jalan, n]);

  if (deret.status === "galat") return <ErrorState detail={deret.pesan} />;
  if (!dasar || !beban) return <LoadingBlock rows={2} label="Memuat arsip per jam" />;

  const iso = tambahHari(dasar.d.mulai, hari);
  const tipe = TIPE_KODE[dasar.d.tipeHari[hari]] as TipeHari;
  const pv = Array.from({ length: 24 }, (_, j) => dasar.PR.mid * dasar.pv1[hari * 24 + j]);
  const L = Array.from({ length: 24 }, (_, j) => beban[hari * 24 + j]);
  const ePV = pv.reduce((a, b) => a + b, 0);
  const sur = pv.reduce((a, p, j) => a + Math.max(0, p - L[j]), 0);
  const ghiMaks = Math.max(...dasar.d.ghi.slice(hari * 24, hari * 24 + 24));

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold text-ink">{tanggalISOPanjang(iso)}</p>
          <p className="mt-0.5 text-[12px] text-ink-3">{LABEL_TIPE[tipe]} · radiasi puncak {angka(ghiMaks)} W/m²</p>
        </div>
        <button
          type="button"
          onClick={() => setJalan((j) => !j)}
          aria-pressed={jalan}
          aria-label={jalan ? "Hentikan putar ulang" : "Putar ulang hari demi hari"}
          className="grid size-9 shrink-0 place-items-center rounded-full border border-line-strong text-ink transition-colors hover:bg-sunken"
        >
          {jalan ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-sunken px-3 py-2">
          <p className="text-[11px] text-ink-3">Produksi PLTS</p>
          <p className="num text-[15px] text-ink">{angka(ePV / 1000, 2)} MWh</p>
        </div>
        <div className="rounded-xl bg-sunken px-3 py-2">
          <p className="text-[11px] text-ink-3">Surplus terbuang</p>
          <p className={cn("num text-[15px]", sur > 1 ? "text-surplus" : "text-ink")}>{angka(sur, 0)} kWh</p>
        </div>
      </div>
      <div className="mt-3">
        <LineChart
          ariaLabel={`Arsip PLTS dan beban tanggal ${iso}`}
          xLabels={JAM}
          series={[
            { key: "pv", label: "PLTS", color: "var(--c-pv)", values: pv },
            { key: "beban", label: "Beban", color: "var(--c-load)", values: L },
          ]}
          fillBetween={{ upper: "pv", lower: "beban", color: "var(--c-surplus)", label: "Surplus" }}
          unit="kW"
          yMax={1600}
          height={160}
        />
      </div>
      <label htmlFor="geser-hari" className="sr-only">
        Pilih hari dalam arsip 2023 sampai 2025
      </label>
      <input
        id="geser-hari"
        type="range"
        className="range mt-2"
        min={0}
        max={n - 1}
        value={hari}
        onChange={(e) => {
          setJalan(false);
          setHari(Number(e.target.value));
        }}
        style={{ ["--pct" as string]: `${(hari / (n - 1)) * 100}%` }}
        aria-valuetext={iso}
      />
      <div className="flex justify-between text-[10.5px] text-ink-3">
        <span>1 Jan 2023</span>
        <span>31 Des 2025</span>
      </div>
      <Source>
        Radiasi ERA5-Land per jam (Copernicus) diubah menjadi daya PLTS dengan PR terkalibrasi {angka(dasar.PR.mid, 3)}. Beban adalah skenario dasar (bukan meteran). <StatusBadge status="model" className="ml-1 align-middle" />
      </Source>
    </Card>
  );
}

export default function HomePage() {
  const { peran } = usePreferensi();
  const r = useRingkasan();
  const sekarang = new Date();
  return (
    <>
      <TopBar title={sapaan()} subtitle={tanggalPanjang(sekarang)} />
      <Page>
        <div className="grid gap-4 @4xl:grid-cols-[1.25fr_1fr]">
          <div className="space-y-4">
            <Reveal>
              <HariIni />
            </Reveal>
            <Reveal delay={0.05}>
              <AksiPeran peran={peran} />
            </Reveal>
          </div>

          <Reveal delay={0.08}>
            <SectionTitle eyebrow="Ringkasan tiga tahun" title="Angka kunci 2023–2025" />
            {r.status === "galat" ? (
              <ErrorState detail={r.pesan} />
            ) : r.status === "memuat" ? (
              <LoadingBlock rows={2} />
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <StatTile icon={Sun} warna="var(--c-pv)" label="Produksi PLTS per tahun" value={1821} unit="MWh" status="model" hint="PR 0,736–0,764" />
                <StatTile icon={Zap} warna="var(--c-load)" label="Porsi PLTS terhadap beban" value={25.4} decimals={1} unit="%" status="model" hint="beban = skenario" />
                <StatTile icon={Leaf} warna="var(--c-surplus)" label="Surplus 1,51 MWp (median)" value={r.data.monteCarlo["surplus_MWh_th"].P50} decimals={1} unit="MWh/th" status="simulasi" hint="10.000 iterasi" />
                <StatTile icon={Gauge} warna="var(--c-accent)" label="Batas aman tanpa pengelolaan" value={r.data.batas[0]["5%"]} decimals={2} unit="MWp" status="simulasi" tone="accent" hint="CF P90 ≤ 5%" />
              </div>
            )}
            <Source>
              Produksi dikalibrasi ke perkiraan resmi 1.786.980 kWh/tahun (Antara, 2023). Seluruh surplus pada kapasitas sekarang jatuh di akhir pekan dan hari libur.
            </Source>
          </Reveal>
        </div>

        <Reveal className="mt-7" delay={0.04}>
          <SectionTitle eyebrow="Pemantauan arsip" title="Putar ulang 1.096 hari" />
          <Arsip />
        </Reveal>

        <Reveal className="mt-7">
          <SectionTitle eyebrow="Temuan utama" title="Apa yang dikatakan data" />
          <div className="grid gap-2.5 @2xl:grid-cols-3">
            {[
              { n: "01", j: "Masalahnya bukan surplus sekarang", i: "Pada 1,51 MWp surplus hanya sekitar 6 MWh per tahun. Beban kampus masih sekitar 4 kali produksi PLTS rata-rata.", s: "simulasi" as const },
              { n: "02", j: "Dinding akhir pekan membatasi ekspansi", i: "Tanpa pengelolaan, PLTS hanya bisa tumbuh sampai 1,81 MWp sebelum lebih dari 5% produksi terbuang. Beban fleksibel menaikkannya ke 2,11 MWp.", s: "simulasi" as const },
              { n: "03", j: "Beban fleksibel lebih dulu, baterai belakangan", i: "MILP memilih baterai 0 kWh. NPV baterai negatif di semua ukuran dan rentang tornado (LCOS Rp2.700–3.800/kWh, tarif Rp735/kWh).", s: "model" as const },
            ].map((t) => (
              <Card key={t.n} className="p-4">
                <div className="flex items-center justify-between">
                  <span className="num text-[12px] text-accent">{t.n}</span>
                  <StatusBadge status={t.s} />
                </div>
                <p className="mt-2 text-[14px] leading-snug font-semibold text-ink">{t.j}</p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-2">{t.i}</p>
              </Card>
            ))}
          </div>
        </Reveal>
      </Page>
    </>
  );
}
