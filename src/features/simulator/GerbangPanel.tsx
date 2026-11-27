import { CheckCircle2, CircleDashed, Download, FlaskConical, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/components/ui/cn";
import { angka } from "@/lib/format";
import {
  BATAS_KONSERVATIF_MWP,
  bacaCSVMeter,
  batasP90,
  kalibrasiMeter,
  meterSintetis,
  type DeretJam,
  type HasilKalibrasi,
} from "@/lib/model";

export interface KalibrasiAktif {
  hasil: HasilKalibrasi;
  sumber: "berkas" | "sintetis";
  nama: string;
}

interface Props {
  d: DeretJam;
  fleks: boolean;
  theta: 1 | 5 | 10;
  terserapMWh: number;
  batasTengah: number | null; // batas simulator satu skenario dengan parameter aktif
  kalibrasi: KalibrasiAktif | null;
  onKalibrasi: (k: KalibrasiAktif | null) => void;
}

const TEMPLATE = "waktu,kW\n2026-03-02 00:00,402.5\n2026-03-02 01:00,398.0\n2026-03-02 02:00,395.1\n";

function unduh(nama: string, isi: string) {
  const url = URL.createObjectURL(new Blob([isi], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Langkah({ no, judul, selesai, children }: { no: number; judul: string; selesai: boolean; children: React.ReactNode }) {
  return (
    <li className="relative flex gap-3 pb-4 last:pb-0">
      <span
        aria-hidden
        className={cn(
          "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-[11px] font-semibold",
          selesai ? "border-good/40 bg-good/10 text-good" : "border-line-strong bg-sunken text-ink-3",
        )}
      >
        {selesai ? <CheckCircle2 className="size-3.5" /> : no}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-ink">
          Gerbang {no}. {judul}
          <span className="sr-only">{selesai ? " (terpenuhi)" : " (belum terpenuhi)"}</span>
        </p>
        <div className="mt-1 space-y-2 text-[12px] leading-relaxed text-ink-2">{children}</div>
      </div>
    </li>
  );
}

export function GerbangPanel({ d, fleks, theta, terserapMWh, batasTengah, kalibrasi, onKalibrasi }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [galat, setGalat] = useState<string | null>(null);

  const proses = (teks: string, sumber: KalibrasiAktif["sumber"], nama: string) => {
    const { rekaman, dilewati } = bacaCSVMeter(teks);
    const h = kalibrasiMeter(d, rekaman);
    if (!h) {
      setGalat("Berkas tidak memuat minimal 24 jam data yang terbaca. Gunakan format template: waktu (YYYY-MM-DD HH:MM, WIB) dan daya kW.");
      return;
    }
    setGalat(dilewati > 0 ? `${dilewati} baris tidak terbaca dan dilewati.` : null);
    onKalibrasi({ hasil: h, sumber, nama });
  };

  const pilihBerkas = async (f: File | undefined) => {
    if (!f) return;
    proses(await f.text(), "berkas", f.name);
    if (input.current) input.current.value = "";
  };

  const k = kalibrasi?.hasil;
  const p90 = batasP90(k ? k.skala : 1, theta, fleks);
  const gerbang2 = !!k && k.cukup && kalibrasi?.sumber === "berkas";
  const batasAman = k ? p90.nilai : fleks && theta === 5 ? BATAS_KONSERVATIF_MWP : null;

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13.5px] font-semibold text-ink">Protokol tiga gerbang</p>
        <StatusBadge status={gerbang2 ? "model" : "simulasi"} />
      </div>
      <p className="mt-0.5 text-[12px] text-ink-3">Kelola dulu, ukur kemudian, baru tambah kapasitas.</p>
      <ol className="mt-3.5">
        <Langkah no={1} judul="Kelola beban fleksibel" selesai={fleks}>
          {fleks ? (
            <p>
              Jadwal pompa, IPAL, RO, kendaraan listrik, dan pendinginan awal aktif. Pada kapasitas ini beban fleksibel menyerap{" "}
              <span className="num font-medium text-ink">{angka(terserapMWh, terserapMWh < 100 ? 1 : 0)} MWh/th</span>. Langkah ini dapat dimulai dengan SOP dan pengatur waktu, tanpa baterai.
            </p>
          ) : (
            <p>Aktifkan sakelar beban fleksibel. Tanpa langkah ini, setiap tambahan panel lebih cepat menabrak dinding akhir pekan.</p>
          )}
        </Langkah>

        <Langkah no={2} judul="Ukur beban kampus" selesai={gerbang2}>
          {!k ? (
            <p>Unggah data meter per jam dari gardu utama (minimal 14 hari yang memuat hari kuliah dan akhir pekan). PLAFON mencocokkan skala beban dan rasio beban libur, lalu menghitung ulang plafon di peramban, tanpa server.</p>
          ) : (
            <div className="rounded-xl border border-line bg-sunken/60 p-3">
              <p className="font-medium text-ink">
                {kalibrasi!.sumber === "sintetis" ? "Data sintetis uji fungsi (bukan data UNTAN)" : kalibrasi!.nama}
              </p>
              <p className="mt-0.5 text-[11.5px] text-ink-3">
                {k.hari} hari ({k.dari} s.d. {k.sampai}), {angka(k.jam, 0)} jam: {angka(k.jamKerja, 0)} jam hari kerja dan {angka(k.jamLibur, 0)} jam hari libur
              </p>
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[12px] @md:grid-cols-4">
                <div>
                  <dt className="text-ink-3">Beban rata-rata</dt>
                  <dd className="num text-ink">{angka(k.bebanRataKW, 0)} kW</dd>
                </div>
                <div>
                  <dt className="text-ink-3">Skala beban</dt>
                  <dd className="num text-ink">{angka(k.skala, 2)}×</dd>
                </div>
                <div>
                  <dt className="text-ink-3">Rasio libur</dt>
                  <dd className="num text-ink">{k.rhoWeDiukur ? angka(k.rhoWe, 2) : "0,52 (dasar)"}</dd>
                </div>
                <div>
                  <dt className="text-ink-3">Kecocokan</dt>
                  <dd className="num text-ink">
                    R² {angka(k.r2, 2)}; MAPE {angka(k.mape, 0)}%
                  </dd>
                </div>
              </dl>
              {k.pesan.map((m) => (
                <p key={m} className="mt-1.5 text-[11.5px] text-warn">
                  {m}
                </p>
              ))}
              <p className="mt-1.5 text-[11.5px] text-ink-3">Nilai skala dan rasio libur sudah diterapkan ke penggeser skenario.</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <input ref={input} type="file" accept=".csv,.txt,text/csv" className="sr-only" aria-label="Unggah CSV data meter per jam" onChange={(e) => pilihBerkas(e.target.files?.[0])} />
            <Button variant="primary" onClick={() => input.current?.click()}>
              <Upload className="size-3.5" /> Unggah CSV meter
            </Button>
            <Button onClick={() => unduh("template_meter_plafon.csv", TEMPLATE)}>
              <Download className="size-3.5" /> Template
            </Button>
            <Button variant="ghost" onClick={() => proses(meterSintetis(d, "2026-03-02", 56, 0.85, 0.52, 0.1), "sintetis", "sintetis")}>
              <FlaskConical className="size-3.5" /> Uji dengan data sintetis
            </Button>
            {k && (
              <Button variant="ghost" onClick={() => onKalibrasi(null)}>
                Hapus
              </Button>
            )}
          </div>
          {galat && <p className="text-[11.5px] text-warn">{galat}</p>}
          <p className="text-[10.5px] text-ink-3">Berkas dibaca di perangkat ini saja dan tidak dikirim ke mana pun.</p>
        </Langkah>

        <Langkah no={3} judul="Tambah kapasitas sampai batas aman" selesai={false}>
          <div className="flex items-start gap-2.5 rounded-xl border border-line p-3">
            <CircleDashed className="mt-0.5 size-4 shrink-0 text-ink-3" />
            <div className="min-w-0">
              {batasAman == null ? (
                <p>
                  Dengan pengaturan ini kapasitas sekarang sudah melampaui ambang {theta}% pada persentil ke-90. {fleks ? "" : "Aktifkan beban fleksibel terlebih dahulu."}
                </p>
              ) : (
                <p>
                  Batas aman{" "}
                  <span className="num text-[15px] font-semibold text-ink">{angka(batasAman, 2)} MWp</span>{" "}
                  {k ? (
                    <>
                      untuk beban terukur (persentil ke-90, interpolasi Tabel 4.11{p90.diLuarRentang ? "; skala di luar 0,70–1,30 sehingga dipakai baris terdekat" : ""}).
                    </>
                  ) : (
                    <>berlaku pada seluruh skala beban 0,70–1,30. Kapasitas di atasnya menunggu Gerbang 2.</>
                  )}
                </p>
              )}
              {batasTengah != null && (
                <p className="mt-1 text-[11.5px] text-ink-3">
                  Batas tengah satu skenario dengan parameter aktif: {angka(batasTengah, 2)} MWp. Selisihnya dengan batas aman adalah cadangan terhadap ketidakpastian.
                </p>
              )}
              <p className="mt-1 text-[11.5px] text-ink-3">Baterai tidak dipakai untuk menaikkan batas karena NPV-nya negatif; baterai hanya dinilai untuk cadangan daya RS UNTAN.</p>
            </div>
          </div>
        </Langkah>
      </ol>
    </Card>
  );
}
