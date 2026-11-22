import { CloudOff, Info } from "lucide-react";
import { useMemo, useState } from "react";
import { HBar } from "@/components/charts/HBar";
import { LineChart } from "@/components/charts/LineChart";
import { Page, Reveal } from "@/components/layout/Page";
import { TopBar } from "@/components/layout/TopBar";
import { Card, SectionTitle } from "@/components/ui/Card";
import { Legend } from "@/components/ui/Legend";
import { Segmented } from "@/components/ui/Segmented";
import { Source } from "@/components/ui/Source";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/States";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/components/ui/cn";
import { useRingkasan } from "@/lib/data";
import { angka, jamLabel, tanggalISOPendek } from "@/lib/format";
import { BEBAN_FLEKSIBEL, LABEL_TIPE, PARAM_DASAR } from "@/lib/model";
import { useRamalanOpenMeteo } from "@/lib/openmeteo";
import { olahRamalan, type HariRamalan } from "@/lib/ramalanPLTS";
import { useSistem } from "@/lib/sistem";

type Kap = "1.51" | "3.02";

function jendela(h: HariRamalan, i: number) {
  const jam = h.rencana.jam.filter((x) => x.rincian[i] > 0.5).map((x) => x.jam);
  if (!jam.length) return null;
  return `${jamLabel(Math.min(...jam))}–${jamLabel(Math.max(...jam) + 1)}`;
}

function Rencana({ hari }: { hari: HariRamalan[] }) {
  return (
    <div className="grid gap-3 @3xl:grid-cols-2">
      {hari.map((h) => {
        const ada = h.surplus > 1;
        return (
          <Card key={h.tanggal} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[14px] font-semibold text-ink">{tanggalISOPendek(h.tanggal)}</p>
                <p className="text-[12px] text-ink-3">{LABEL_TIPE[h.tipe]}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-ink-3">Surplus tanpa jadwal</p>
                <p className={cn("num text-[16px]", ada ? "text-surplus" : "text-ink")}>{angka(h.surplus, 0)} kWh</p>
              </div>
            </div>
            {ada ? (
              <>
                <ul className="mt-3 divide-y divide-line border-y border-line">
                  {BEBAN_FLEKSIBEL.map((b, i) => {
                    const e = h.rencana.perBeban[i];
                    const w = jendela(h, i);
                    return (
                      <li key={b.nama} className="flex items-center justify-between gap-3 py-2 text-[12.5px]">
                        <span className="min-w-0">
                          <span className="block truncate text-ink">{b.nama}</span>
                          <span className="block text-[11px] text-ink-3">{w ? `Jalankan ${w}` : "Tetap jadwal biasa"}</span>
                        </span>
                        <span className="num shrink-0 text-ink-2">
                          {angka(e, 0)}/{b.E} kWh
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-2.5 text-[12px] text-ink-2">
                  Terserap <span className="num text-ink">{angka(Math.min(h.rencana.total, h.surplus), 0)} kWh</span> dari {angka(h.surplus, 0)} kWh surplus ({angka((100 * Math.min(h.rencana.total, h.surplus)) / h.surplus, 0)}%).
                </p>
              </>
            ) : (
              <p className="mt-3 rounded-xl bg-sunken px-3 py-2.5 text-[12px] leading-relaxed text-ink-2">
                Tidak ada surplus. Beban fleksibel cukup dijalankan pada jam LWBP dan dihindarkan dari jam WBP 17.00–22.00.
              </p>
            )}
          </Card>
        );
      })}
    </div>
  );
}

function KinerjaModel() {
  const r = useRingkasan();
  const [H, setH] = useState<"24" | "48">("24");
  if (r.status === "galat") return <ErrorState detail={r.pesan} />;
  if (r.status === "memuat") return <LoadingBlock rows={2} />;
  const rows = r.data.ramalan.filter((x) => String(x.H) === H && x.model !== "Persistensi");
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12.5px] text-ink-2">Skill score terhadap persistensi, uji 2025</p>
        <Segmented
          size="sm"
          label="Horizon ramalan"
          value={H}
          onChange={setH}
          options={[
            { value: "24", label: "24 jam" },
            { value: "48", label: "48 jam" },
          ]}
        />
      </div>
      <div className="mt-4">
        <HBar
          ariaLabel="Skill score model peramalan"
          decimals={2}
          max={0.7}
          rows={rows.map((x) => ({
            label: x.model,
            value: x.SS,
            emphasis: x.model.includes("Open-Meteo"),
            color: x.model.includes("Open-Meteo") ? "var(--c-surplus)" : x.model.includes("sempurna") ? "var(--c-line-strong)" : x.model === "Klimatologi" ? "var(--c-ink-3)" : "var(--c-load)",
            note: `RMSE ${angka(x.RMSE, 0)} W/m²${x.model.includes("sempurna") ? " · batas atas teoretis" : ""}${x.model.includes("Open-Meteo") ? " · cenderung optimistis" : ""}`,
          }))}
        />
      </div>
      <div className="mt-4 flex gap-2.5 rounded-xl bg-sunken p-3 text-[11.5px] leading-relaxed text-ink-2">
        <Info className="mt-0.5 size-3.5 shrink-0 text-ink-3" />
        <p>
          Tanpa data awan dari model cuaca, XGBoost hanya setara klimatologi. Menambah ramalan Open-Meteo menaikkan skill score menjadi 0,37–0,41. Arsip Open-Meteo disusun dari ramalan berjeda pendek, sehingga angka ini adalah batas atas; pengujian dengan arsip ramalan 1–2 hari sebelumnya masih perlu dilakukan.
        </p>
      </div>
      <Source>
        Run lokal tim, 22 Nov 2026. XGBoost dengan Optuna (25 percobaan) dan TimeSeriesSplit 5 lipatan, celah 72 jam; latih 2023–2024, uji 2025. <StatusBadge status="model" className="ml-1 align-middle" />
      </Source>
    </Card>
  );
}

export default function ForecastPage() {
  const [ulang, setUlang] = useState(0);
  const [kap, setKap] = useState<Kap>("1.51");
  const om = useRamalanOpenMeteo(ulang);
  const { dasar, deret } = useSistem(PARAM_DASAR);
  const hari = useMemo(() => {
    if (om.status !== "siap" || !dasar) return null;
    return olahRamalan(om.data, dasar.d, PARAM_DASAR, dasar.PR.mid, Number(kap)).slice(0, 2);
  }, [om, dasar, kap]);

  const gabung = useMemo(() => {
    if (!hari) return null;
    const lbl: string[] = [];
    hari.forEach((h) => h.pv.forEach((_, j) => lbl.push(j === 0 ? tanggalISOPendek(h.tanggal) : jamLabel(j))));
    return {
      lbl,
      pv: hari.flatMap((h) => h.pv),
      beban: hari.flatMap((h) => h.beban.map((b) => b - 330 / 24)),
      diserap: hari.flatMap((h) => h.rencana.jam.map((x) => x.diserap)),
      libur: hari.map((h, i) => ({ i, libur: ["sabtu", "minggu", "libur_nasional", "cuti_bersama"].includes(h.tipe) })).filter((x) => x.libur),
    };
  }, [hari]);

  return (
    <>
      <TopBar title="Ramalan dan jadwal" subtitle="48 jam ke depan di titik PLTS UNTAN" />
      <Page>
        <Reveal>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <Segmented
              label="Kapasitas PLTS"
              value={kap}
              onChange={setKap}
              options={[
                { value: "1.51", label: "1,51 MWp sekarang" },
                { value: "3.02", label: "3,02 MWp ekspansi" },
              ]}
            />
            <StatusBadge status="langsung" />
          </div>
          <Card className="p-4">
            {om.status === "galat" || deret.status === "galat" ? (
              <ErrorState
                title="Ramalan belum bisa diambil"
                detail={om.status === "galat" ? `${om.pesan}. Periksa koneksi internet; Open-Meteo gratis untuk penggunaan nonkomersial.` : deret.status === "galat" ? deret.pesan : undefined}
                onRetry={() => setUlang((x) => x + 1)}
              />
            ) : !gabung ? (
              <LoadingBlock rows={1} label="Mengambil ramalan Open-Meteo" />
            ) : (
              <>
                <LineChart
                  ariaLabel="Ramalan 48 jam daya PLTS, beban kampus, dan beban fleksibel yang dijadwalkan"
                  xLabels={gabung.lbl}
                  xTickEvery={6}
                  series={[
                    { key: "pv", label: "PLTS", color: "var(--c-pv)", values: gabung.pv },
                    { key: "beban", label: "Beban dasar", color: "var(--c-load)", values: gabung.beban },
                  ]}
                  fillBetween={{ upper: "pv", lower: "beban", color: "var(--c-surplus)", label: "Surplus" }}
                  bars={{ label: "Dijadwalkan", color: "var(--c-ink-2)", values: gabung.diserap }}
                  shadeX={gabung.libur.map((x) => ({ from: x.i * 24, to: x.i * 24 + 23 }))}
                  unit="kW"
                  height={210}
                />
                <div className="mt-2">
                  <Legend
                    items={[
                      { label: "PLTS", color: "var(--c-pv)" },
                      { label: "Beban dasar", color: "var(--c-load)" },
                      { label: "Surplus", color: "var(--c-surplus)", kind: "area" },
                      { label: "Beban fleksibel dijadwalkan", color: "var(--c-ink-2)", kind: "area" },
                    ]}
                  />
                </div>
                <Source>
                  Radiasi dan suhu: Open-Meteo best_match (diambil {om.status === "siap" ? new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(om.diambil) : "–"} WIB), digeser 1 jam ke awal interval. Daya PLTS memakai model notebook (NOCT 45 °C, γ −0,35%/°C, PR {dasar ? angka(dasar.PR.mid, 3) : "–"}). Latar abu-abu menandai hari libur. Beban adalah skenario.
                </Source>
              </>
            )}
          </Card>
        </Reveal>

        <Reveal className="mt-7">
          <SectionTitle eyebrow="Lapisan L2 dan L4" title="Rencana beban fleksibel" />
          {hari && hari.length ? (
            <Rencana hari={hari} />
          ) : om.status === "galat" ? (
            <EmptyState icon={<CloudOff className="size-5" />} title="Rencana menunggu ramalan" detail="Rencana dibuat dari ramalan cuaca. Coba lagi saat koneksi tersedia." />
          ) : (
            <LoadingBlock rows={2} />
          )}
          <Source>
            Penjadwalan serakah ke jam surplus terbesar, sama dengan simulasi batas di notebook. Kapasitas dan energi harian beban fleksibel adalah asumsi rekayasa yang perlu dicocokkan dengan inventaris UNTAN. <StatusBadge status="asumsi" className="ml-1 align-middle" />
          </Source>
        </Reveal>

        <Reveal className="mt-7">
          <SectionTitle eyebrow="Seberapa bisa dipercaya" title="Kinerja model peramalan" />
          <KinerjaModel />
        </Reveal>
      </Page>
    </>
  );
}
