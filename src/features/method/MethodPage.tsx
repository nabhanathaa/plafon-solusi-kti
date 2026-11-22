import { Page, Reveal } from "@/components/layout/Page";
import { TopBar } from "@/components/layout/TopBar";
import { Card, SectionTitle } from "@/components/ui/Card";
import { INFO_STATUS, StatusBadge } from "@/components/ui/StatusBadge";
import type { Status } from "@/lib/types";
import { PUSTAKA } from "@/data/pustaka";

const TAHAP: { n: string; judul: string; isi: string; alat: string; status: Status }[] = [
  { n: "1", judul: "Cuaca dan kalender", isi: "Radiasi, suhu, awan per jam 2023–2025 di titik PLTS; 1.096 hari diberi tipe (kuliah, ujian, antarsemester, akhir pekan, libur, cuti bersama).", alat: "ERA5-Land, SK Rektor, SKB 3 Menteri", status: "data" },
  { n: "2", judul: "Produksi PLTS", isi: "Model PLTS dengan suhu sel NOCT dan koefisien suhu; PR dikalibrasi ke perkiraan resmi produksi.", alat: "PR 0,736–0,764", status: "model" },
  { n: "3", judul: "Beban dan neraca", isi: "Beban 21 gedung Tabel 4.40 dikalikan pertumbuhan dan bentuk harian per tipe hari; surplus, defisit, konsumsi mandiri per jam.", alat: "Pers. 3.6–3.9", status: "asumsi" },
  { n: "4", judul: "Ketidakpastian", isi: "Monte Carlo 10.000 iterasi atas PR, g, ρ libur, ρ antarsemester, b; P50/P90 dan Spearman.", alat: "NumPy", status: "simulasi" },
  { n: "5", judul: "Prioritas spasial", isi: "226 gedung ≥ 200 m²: IP = 0,25 × [z(B24) + z(V) + z(LST) − z(J)]; Moran's I dan Getis-Ord Gi*.", alat: "Landsat, Sentinel-2, Open Buildings", status: "model" },
  { n: "6", judul: "Ramalan radiasi", isi: "XGBoost dengan Optuna dan TimeSeriesSplit (celah 72 jam), LSTM pembanding, fitur ramalan Open-Meteo; SHAP untuk penjelasan.", alat: "SS terhadap persistensi", status: "model" },
  { n: "7", judul: "Optimasi MILP", isi: "Hari representatif k-means; beban fleksibel, pre-cooling, dan ukuran BESS dipilih untuk meminimalkan biaya listrik.", alat: "PuLP 2.x, CBC", status: "model" },
  { n: "8", judul: "Ekonomi, emisi, batas", isi: "NPV, IRR, LCOS, tornado; CO₂ dua rezim; batas kapasitas dari CF P90 ≤ θ.", alat: "Simulasi serakah per jam", status: "simulasi" },
];

const BATAS = [
  "Beban per jam adalah skenario dari data 2019–2020, bukan meteran. Total konsumsi listrik UNTAN per tahun belum tersedia di sumber publik.",
  "Hubungan listrik PLTS ke tiap gedung belum diketahui; neraca menganggap satu jaringan kampus. Bila PLTS hanya melayani sebagian gedung, surplus lebih besar.",
  "Arsip ramalan Open-Meteo berjeda pendek, sehingga skill score dengan Open-Meteo adalah batas atas.",
  "Beban fleksibel dan pre-cooling memakai asumsi rekayasa yang perlu dicocokkan dengan inventaris pompa, IPAL, dan AC.",
  "Aturan B24 (gedung 24 jam) ditetapkan penulis dari tag OpenStreetMap.",
  "Libur nasional 2026–2027 belum dimasukkan ke perkiraan tipe hari di layar Beranda dan Ramalan.",
];

export default function MethodPage() {
  return (
    <>
      <TopBar title="Metode dan data" subtitle="Angka apa adanya" />
      <Page>
        <Reveal>
          <SectionTitle eyebrow="Label kejujuran" title="Cara membaca setiap angka" />
          <Card className="divide-y divide-line">
            {(Object.keys(INFO_STATUS) as Status[]).map((s) => (
              <div key={s} className="flex items-start gap-3 px-4 py-3">
                <StatusBadge status={s} className="mt-0.5 w-[118px] justify-center" />
                <p className="text-[12.5px] leading-relaxed text-ink-2">{INFO_STATUS[s].arti}</p>
              </div>
            ))}
          </Card>
        </Reveal>

        <Reveal className="mt-7">
          <SectionTitle eyebrow="Alur analisis" title="Delapan tahap dari notebook" />
          <ol className="relative space-y-2.5 @2xl:grid @2xl:grid-cols-2 @2xl:gap-2.5 @2xl:space-y-0">
            {TAHAP.map((t) => (
              <li key={t.n}>
                <Card className="h-full p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="num grid size-7 place-items-center rounded-lg border border-line-strong text-[12px] text-ink">{t.n}</span>
                      <p className="text-[14px] font-semibold text-ink">{t.judul}</p>
                    </div>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-ink-2">{t.isi}</p>
                  <p className="mt-1.5 text-[11px] text-ink-3">{t.alat}</p>
                </Card>
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal className="mt-7">
          <SectionTitle eyebrow="Yang belum diketahui" title="Keterbatasan" />
          <Card className="p-4">
            <ul className="space-y-2.5">
              {BATAS.map((b, i) => (
                <li key={i} className="flex gap-3 text-[12.5px] leading-relaxed text-ink-2">
                  <span className="num mt-px text-[11px] text-ink-3">{String(i + 1).padStart(2, "0")}</span>
                  {b}
                </li>
              ))}
            </ul>
          </Card>
        </Reveal>

        <Reveal className="mt-7">
          <SectionTitle eyebrow="Rujukan" title="Sumber data dan pustaka" />
          <Card className="divide-y divide-line">
            {PUSTAKA.map((p) => (
              <div key={p.ref} className="px-4 py-3">
                <p className="text-[12.5px] leading-relaxed text-ink">{p.ref}</p>
                <p className="mt-0.5 text-[11px] text-ink-3">Dipakai untuk: {p.untuk}</p>
              </div>
            ))}
          </Card>
        </Reveal>
      </Page>
    </>
  );
}
