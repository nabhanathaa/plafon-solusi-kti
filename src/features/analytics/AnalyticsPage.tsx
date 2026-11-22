import { useState, type ReactNode } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { HBar } from "@/components/charts/HBar";
import { Page, Reveal } from "@/components/layout/Page";
import { TopBar } from "@/components/layout/TopBar";
import { Card } from "@/components/ui/Card";
import { Segmented } from "@/components/ui/Segmented";
import { Source } from "@/components/ui/Source";
import { ErrorState, LoadingBlock } from "@/components/ui/States";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Tabs } from "@/components/ui/Tabs";
import { cn } from "@/components/ui/cn";
import { useRingkasan } from "@/lib/data";
import { angka } from "@/lib/format";
import { LABEL_TIPE, type TipeHari } from "@/lib/model";
import type { Ringkasan, Status } from "@/lib/types";

type Tab = "surplus" | "ekonomi" | "karbon" | "data";

function Panel({ title, status, children, note }: { title: string; status: Status; children: ReactNode; note?: ReactNode }) {
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <h3 className="text-[13.5px] leading-snug font-semibold text-ink">{title}</h3>
        <StatusBadge status={status} />
      </div>
      {children}
      {note && <Source>{note}</Source>}
    </Card>
  );
}

function Tabel({ head, rows, caption, alignRight = [] }: { head: string[]; rows: (string | number)[][]; caption: string; alignRight?: number[] }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full min-w-[300px] text-[12px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-left text-ink-3">
            {head.map((h, i) => (
              <th key={h} className={cn("py-1.5 pr-2 font-medium whitespace-nowrap", alignRight.includes(i) && "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line/70 last:border-0">
              {r.map((c, j) => (
                <td key={j} className={cn("py-1.5 pr-2", alignRight.includes(j) ? "num text-right whitespace-nowrap text-ink" : "text-ink-2")}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Surplus({ d }: { d: Ringkasan }) {
  const mc = d.monteCarlo["surplus_MWh_th"];
  return (
    <div className="grid gap-4 @3xl:grid-cols-2">
      <Panel title="Surplus per hari menurut tipe hari, 1,51 MWp" status="model" note="Seluruh surplus jatuh di Sabtu, Minggu, libur nasional, dan cuti bersama. Hari kuliah, ujian, dan antarsemester tidak pernah surplus.">
        <BarChart
          ariaLabel="Surplus rata-rata per hari menurut tipe hari"
          labels={d.surplusTipe.map((x) => ({ kuliah: "Kuliah", ujian: "Ujian", antarsemester: "Antar", sabtu: "Sab", minggu: "Min", libur_nasional: "Libur", cuti_bersama: "Cuti" })[x.tipe] ?? x.tipe)}
          values={d.surplusTipe.map((x) => x.surplus_per_hari_kWh)}
          color="var(--c-surplus)"
          label="Surplus"
          unit="kWh/hari"
          decimals={0}
        />
      </Panel>
      <Panel title="Ketidakpastian surplus tahunan, 1,51 MWp" status="simulasi" note="Monte Carlo 10.000 iterasi atas PR, pertumbuhan beban g, ρ libur, ρ antarsemester, dan porsi beban dasar b. P90 berarti 90% iterasi lebih besar dari angka ini.">
        <div className="grid grid-cols-3 gap-2">
          {[
            ["P90", mc.P90],
            ["P50", mc.P50],
            ["P10", mc.P10],
          ].map(([l, v]) => (
            <div key={l as string} className="rounded-xl bg-sunken px-3 py-2.5">
              <p className="text-[11px] text-ink-3">{l}</p>
              <p className="num mt-0.5 text-[18px] text-ink">{angka(v as number, 1)}</p>
              <p className="text-[10.5px] text-ink-3">MWh/th</p>
            </div>
          ))}
        </div>
        <p className="mt-4 mb-2 text-[12px] font-medium text-ink-2">Parameter paling berpengaruh (Spearman ρ)</p>
        <HBar
          ariaLabel="Korelasi Spearman parameter terhadap surplus"
          decimals={2}
          max={1}
          rows={[...d.spearman]
            .sort((a, b) => Math.abs(b.surplus_MWh_th) - Math.abs(a.surplus_MWh_th))
            .map((x) => ({
              label: { g: "Pertumbuhan beban g", rho_we: "Beban hari libur ρ_we", b: "Porsi beban dasar b", rho_as: "Beban antarsemester ρ_as", PR: "Performance ratio PR" }[x.parameter] ?? x.parameter,
              value: Math.abs(x.surplus_MWh_th),
              color: x.surplus_MWh_th < 0 ? "var(--c-load)" : "var(--c-pv)",
              note: x.surplus_MWh_th < 0 ? "makin besar, surplus makin kecil" : "makin besar, surplus makin besar",
            }))}
        />
      </Panel>
      <Panel
        title="Kalau beban kampus sebenarnya lebih kecil"
        status="simulasi"
        note="Uji kepekaan sel 4.6 notebook. Angka beban tahunan UNTAN yang sebenarnya adalah data terpenting yang masih kurang."
      >
        <Tabel
          caption="Kepekaan surplus terhadap tingkat beban"
          head={["Skala", "Beban", "Surplus", "Hari libur"]}
          alignRight={[1, 2, 3]}
          rows={d.skalaBeban.map((x) => [
            `${angka(x.Faktor_skala_beban, 1)}×`,
            `${angka(x.Beban_rata2_kW, 0)} kW`,
            `${angka(x.Surplus_MWh_th, 0)} MWh/th`,
            `${angka(x["Surplus_libur_%_dari_PV_harian"], 0)}% PV`,
          ])}
        />
      </Panel>
      <Panel title="Dinding akhir pekan per kelipatan kapasitas" status="simulasi" note="Skenario dasar, tanpa pengelolaan. Di atas 2× kapasitas, hari kerja mulai ikut surplus.">
        <Tabel
          caption="Surplus menurut kapasitas"
          head={["Kapasitas", "Surplus", "CF", "Per hari libur"]}
          alignRight={[1, 2, 3]}
          rows={d.dinding.map((x) => [String(x["Skenario"]), `${angka(Number(x["Surplus_MWh_th"]), 0)} MWh`, `${angka(Number(x["CF_%"]), 1)}%`, `${angka(Number(x["Surplus_per_hari_libur_kWh"]), 0)} kWh`])}
        />
      </Panel>
    </div>
  );
}

function Ekonomi({ d }: { d: Ringkasan }) {
  const [sk, setSk] = useState<"kini" | "eksp">("eksp");
  const nama = sk === "kini" ? "S-Kini (1,51 MWp)" : "S-Ekspansi (3,02 MWp)";
  const ek = d.ekonomi.filter((x) => x.Skenario === nama);
  const milp = d.milp.filter((x) => x.Skenario === nama);
  const tMax = Math.max(...d.tornado.map((t) => Math.max(Math.abs(t.NPV_bawah_juta), Math.abs(t.NPV_atas_juta))));
  return (
    <div className="space-y-4">
      <Segmented
        label="Skenario kapasitas"
        value={sk}
        onChange={setSk}
        options={[
          { value: "kini", label: "1,51 MWp sekarang" },
          { value: "eksp", label: "3,02 MWp ekspansi" },
        ]}
      />
      <div className="grid gap-4 @3xl:grid-cols-2">
        <Panel title="Hasil optimasi MILP per strategi" status="model" note="MILP (PuLP + CBC) pada hari representatif k-means. Kapasitas baterai dipilih oleh solver dan hasilnya 0 kWh.">
          <Tabel
            caption="Hasil MILP"
            head={["Strategi", "Terserap", "Hemat/th", "BESS"]}
            alignRight={[1, 2, 3]}
            rows={milp.map((x) => [
              x.Strategi.replace(/^S\d /, ""),
              `${angka(x["Penyerapan_%"], 0)}%`,
              `Rp${angka(x.Hemat_biaya_listrik_juta_Rp_th, 1)} jt`,
              `${angka(x.Kapasitas_BESS_kWh, 0)} kWh`,
            ])}
          />
        </Panel>
        <Panel title="Biaya simpan baterai (LCOS) dibanding tarif listrik" status="model" note="Harga baterai US$200/kWh, kurs Rp16.959, umur 6.000 siklus, η 90%. Tarif S-2/TM LWBP Rp735/kWh (Permen ESDM 7/2024); tarif efektif nyata Perpustakaan UNTAN 2021–2023 Rp735–788/kWh.">
          <HBar
            ariaLabel="LCOS menurut ukuran baterai"
            unit=""
            decimals={0}
            rows={[
              { label: "Tarif PLN LWBP", value: 735, color: "var(--c-good)", emphasis: true, note: "Rp/kWh" },
              ...ek.map((x) => ({ label: `BESS ${angka(x.E_kWh, 0)} kWh`, value: x.LCOS_Rp_kWh, color: "var(--c-bad)", note: `NPV Rp${angka(x.NPV_juta, 0)} juta` })),
            ]}
          />
        </Panel>
      </div>
      <Panel title="Tornado NPV Micro-BESS 1 MWh, skenario ekspansi" status="simulasi" note="Setiap parameter diubah ke batas bawah dan atas. Tidak ada batang yang menyentuh NPV = 0, jadi kesimpulan 'beban fleksibel dulu' kokoh.">
        <ul className="space-y-2.5" aria-label="Tornado NPV">
          {[...d.tornado].reverse().map((t) => {
            const lo = Math.min(t.NPV_bawah_juta, t.NPV_atas_juta);
            const hi = Math.max(t.NPV_bawah_juta, t.NPV_atas_juta);
            return (
              <li key={t.Parameter}>
                <div className="flex justify-between gap-2 text-[11.5px]">
                  <span className="text-ink-2">{t.Parameter}</span>
                  <span className="num text-ink">
                    {angka(lo, 0)} s.d. {angka(hi, 0)}
                  </span>
                </div>
                <div className="relative mt-1 h-2 rounded-full bg-sunken">
                  <span className="absolute top-[-3px] right-0 h-[14px] w-px bg-ink" title="NPV = 0" />
                  <span className="absolute top-0 h-full rounded-full bg-bad/75" style={{ left: `${100 - (Math.abs(lo) / tMax) * 100}%`, width: `${((hi - lo) / tMax) * 100}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-right text-[10.5px] text-ink-3">juta Rp · garis tegak di kanan = NPV 0</p>
      </Panel>
    </div>
  );
}

function Karbon({ d }: { d: Ringkasan }) {
  return (
    <div className="grid gap-4 @3xl:grid-cols-2">
      <Panel title="Emisi yang dihindari oleh L2+L4" status="model" note="FE grid Khatulistiwa: OM 1,67; CM ex-post 1,63; ex-ante 1,31 tCO₂/MWh (Kepmen ESDM 163.K/HK.02/MEM.S/2021).">
        <Tabel
          caption="Emisi CO2 per skenario"
          head={["Skenario", "Terserap", "Rezim A", "Rezim B"]}
          alignRight={[1, 2, 3]}
          rows={d.emisi
            .filter((x) => x["Strategi"] === "S1")
            .map((x) => [String(x["Skenario"]).replace(/ \(.*\)/, ""), `${angka(Number(x["Terserap_MWh_th"]), 1)} MWh`, `${angka(Number(x["CO2_rezimA_EF1,63_t"]), 0)} t`, "0 t"])}
        />
      </Panel>
      <Panel title="Mengapa ada dua rezim" status="asumsi">
        <div className="space-y-3 text-[12.5px] leading-relaxed text-ink-2">
          <p>
            <span className="font-medium text-ink">Rezim A.</span> Surplus dibatasi atau dibuang, misalnya dengan pengaturan zero-export. Setiap kWh yang diserap kampus mengganti listrik PLN, sehingga emisi benar-benar turun.
          </p>
          <p>
            <span className="font-medium text-ink">Rezim B.</span> Surplus sudah mengalir ke jaringan PLN. Emisi sistem tidak berubah, tetapi menurut Permen ESDM 2/2024 Pasal 13 energi ekspor tidak diperhitungkan sebagai pengurang tagihan, sehingga manfaatnya hilang bagi kampus.
          </p>
          <p className="text-ink-3">Berita lokal menyebut kelebihan daya PLTS UNTAN mengalir ke jaringan PLN, tetapi skema resminya belum dipublikasikan. Karena itu keduanya dilaporkan.</p>
        </div>
      </Panel>
    </div>
  );
}

function Data({ d }: { d: Ringkasan }) {
  return (
    <div className="grid gap-4 @3xl:grid-cols-2">
      <Panel title="Radiasi dan produksi tahunan" status="model" note="Radiasi ERA5-Land 0,1° (Copernicus). Produksi dikalibrasi ke 1.786.980 kWh/th (Antara, 2023) dan 1.229 kWh/kWp PLTS Disperindag Kalbar.">
        <Tabel
          caption="Radiasi dan produksi per tahun"
          head={["Tahun", "Radiasi", "Produksi", "Daya maks"]}
          alignRight={[1, 2, 3]}
          rows={d.radiasi.map((x, i) => [
            String(x.tahun),
            `${angka(x.H_rerata, 2)} kWh/m²`,
            `${angka(d.produksi[i]?.Energi_MWh, 0)} MWh`,
            `${angka(d.produksi[i]?.Daya_maks_kW, 0)} kW`,
          ])}
        />
      </Panel>
      <Panel title="Validasi silang data radiasi" status="data" note="NASA POWER dan Open-Meteo diunduh tim pada run lokal 22 Nov 2026.">
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-[12px]">
          <dt className="text-ink-3">Korelasi harian ERA5 vs NASA</dt>
          <dd className="num text-right text-ink">r = {angka(d.validasiNasa.r, 3)}</dd>
          <dt className="text-ink-3">Bias ERA5 − NASA</dt>
          <dd className="num text-right text-ink">{angka(d.validasiNasa.MBE, 2)} kWh/m²/hari</dd>
          <dt className="text-ink-3">Rata-rata NASA / ERA5</dt>
          <dd className="num text-right text-ink">
            {angka(d.validasiNasa.nasa, 2)} / {angka(d.validasiNasa.era5, 2)}
          </dd>
          <dt className="text-ink-3">Korelasi per jam Open-Meteo vs ERA5</dt>
          <dd className="num text-right text-ink">{angka(d.openMeteo.korelasi, 3)}</dd>
        </dl>
        <p className="mt-3 text-[11.5px] leading-relaxed text-ink-3">ERA5-Land sedikit lebih rendah dari NASA POWER, sehingga produksi yang dihitung cenderung konservatif sebelum dikalibrasi.</p>
      </Panel>
      <Panel title="Kalender 2023–2025" status="data" note="Kalender akademik SK Rektor UNTAN, libur nasional dan cuti bersama SKB 3 Menteri.">
        <HBar
          ariaLabel="Jumlah hari menurut tipe"
          decimals={0}
          unit=" hari"
          rows={d.tipeHari.map((x) => ({ label: LABEL_TIPE[x.tipe_hari as TipeHari], value: x.jumlah_hari, color: ["sabtu", "minggu", "libur_nasional", "cuti_bersama"].includes(x.tipe_hari) ? "var(--c-surplus)" : "var(--c-load)" }))}
        />
        <p className="mt-3 text-[11.5px] text-ink-3">616 dari 1.096 hari (56%) tanpa perkuliahan.</p>
      </Panel>
      <Panel title="Beban 21 gedung, Tabel 4.40" status="data" note="Nasrullah, Arsyad & Sirait (2020), J3EIT 8(2), Mei 2019–April 2020. Fisipol KT III dikoreksi karena rata-rata melebihi puncak (FB 2,88).">
        <div className="max-h-[300px] overflow-y-auto scroll-area">
          <Tabel
            caption="Tabel 4.40"
            head={["Gedung", "Puncak", "Rata-rata"]}
            alignRight={[1, 2]}
            rows={[...d.tabel440].sort((a, b) => b.rerata_kW_bersih - a.rerata_kW_bersih).map((x) => [x.anomali ? `${x.gedung} (dikoreksi)` : x.gedung, `${angka(x.puncak_kW, 0)} kW`, `${angka(x.rerata_kW_bersih, 1)} kW`])}
          />
        </div>
      </Panel>
    </div>
  );
}

export default function AnalyticsPage() {
  const [tab, setTab] = useState<Tab>("surplus");
  const [ulang, setUlang] = useState(0);
  const r = useRingkasan(ulang);
  return (
    <>
      <TopBar title="Analitik" subtitle="Hasil lengkap notebook, 2023–2025" />
      <Page wide>
        <Tabs
          label="Bagian analitik"
          value={tab}
          onChange={setTab}
          items={[
            { value: "surplus", label: "Surplus" },
            { value: "ekonomi", label: "Ekonomi" },
            { value: "karbon", label: "Karbon" },
            { value: "data", label: "Data" },
          ]}
        />
        <div className="mt-4" role="tabpanel" aria-label={tab}>
          {r.status === "galat" ? (
            <ErrorState detail={r.pesan} onRetry={() => setUlang((x) => x + 1)} />
          ) : r.status === "memuat" ? (
            <LoadingBlock rows={3} />
          ) : (
            <Reveal key={tab}>
              {tab === "surplus" && <Surplus d={r.data} />}
              {tab === "ekonomi" && <Ekonomi d={r.data} />}
              {tab === "karbon" && <Karbon d={r.data} />}
              {tab === "data" && <Data d={r.data} />}
            </Reveal>
          )}
        </div>
      </Page>
    </>
  );
}
