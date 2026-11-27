import { AnimatePresence, motion } from "framer-motion";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useRingkasan } from "@/lib/data";
import type { Ringkasan } from "@/lib/types";
import { cn } from "@/components/ui/cn";

interface Pesan {
  dari: "bot" | "saya";
  teks: string;
  tujuan?: { label: string; ke: string };
}

const SARAN = ["Berapa batas PLTS UNTAN?", "Apa itu surplus?", "Apakah baterai layak?", "Cara baca label angka", "Gedung mana prioritas?", "Apa keterbatasannya?", "Cara unggah data meter"];

const fmt = (n: number | null | undefined, d = 2) => (n == null ? "belum ada" : n.toLocaleString("id-ID", { maximumFractionDigits: d }));

function jawab(q: string, R: Ringkasan | null): Pesan {
  const s = q.toLowerCase();
  const has = (...k: string[]) => k.some((x) => s.includes(x));
  const b0 = R?.batas.find((r) => r.Strategi === "Tanpa pengelolaan")?.["5%"];
  const b1 = R?.batas.find((r) => r.Strategi === "L2+L4")?.["5%"];
  const npv = R?.ekonomi.find((r) => r.E_kWh === 500)?.NPV_juta;
  const lcos = R?.ekonomi.find((r) => r.E_kWh === 500)?.LCOS_Rp_kWh;

  if (has("meter", "csv", "unggah", "kalibrasi", "gerbang", "data beban"))
    return {
      dari: "bot",
      teks: "PLAFON memakai protokol tiga gerbang: kelola beban fleksibel, ukur beban kampus, lalu tambah kapasitas sampai batas aman. Untuk gerbang kedua, unggah CSV meter per jam (kolom waktu dan kW, minimal 14 hari yang memuat hari kuliah dan akhir pekan) di halaman Plafon. Aplikasi mencocokkan skala beban dan rasio beban libur, lalu menghitung ulang batas di perangkat Anda tanpa mengirim data ke server. Sebelum ada data meter, batas yang aman pada semua tingkat beban adalah 1,61 MWp dengan beban fleksibel.",
      tujuan: { label: "Buka protokol", ke: "/plafon" },
    };
  if (has("batas", "plafon", "kapasitas", "berapa mwp", "ekspansi", "tambah panel"))
    return {
      dari: "bot",
      teks: `Pada ambang kehilangan energi 5%, PLTS UNTAN bisa tumbuh sampai sekitar ${fmt(b0)} MWp tanpa pengelolaan beban, dan ${fmt(b1)} MWp bila beban fleksibel dijadwalkan ke siang. Angka ini hasil model (P90 dari 300 kombinasi parameter). Simulator di layar Plafon memakai satu skenario, jadi hasilnya sedikit lebih longgar.`,
      tujuan: { label: "Buka simulator", ke: "/plafon" },
    };
  if (has("surplus", "terbuang", "ekspor"))
    return {
      dari: "bot",
      teks: "Surplus adalah daya PLTS yang melebihi beban kampus pada jam yang sama. Di UNTAN hampir semuanya muncul pada akhir pekan dan libur, saat beban turun tetapi matahari tetap bersinar. Ekspor ke PLN tidak diperhitungkan (Permen ESDM 2/2024 Pasal 13), jadi surplus dianggap tidak bernilai bagi kampus, meskipun secara fisik bisa saja mengalir ke jaringan. Geser tingkat beban atau libur di simulator untuk melihat kapan surplus mulai muncul.",
      tujuan: { label: "Coba di simulator", ke: "/plafon" },
    };
  if (has("bess", "baterai", "storage", "layak", "npv", "lcos"))
    return {
      dari: "bot",
      teks: `Untuk kondisi sekarang, baterai belum layak secara ekonomi. Contoh BESS 500 kWh: NPV sekitar ${fmt(npv, 0)} juta rupiah dan LCOS sekitar Rp ${fmt(lcos, 0)}/kWh, jauh di atas tarif Rp 735/kWh. Optimasi MILP pun memilih ukuran BESS nol. Jadwalkan beban fleksibel dulu; baterai baru masuk akal bila surplus jauh lebih besar. Ini hasil model dengan asumsi harga US$200/kWh.`,
      tujuan: { label: "Lihat ekonomi BESS", ke: "/analitik" },
    };
  if (has("fleksibel", "jadwal", "l2", "l4", "pompa", "ipal", "pre-cooling", "precooling"))
    return {
      dari: "bot",
      teks: "Beban fleksibel adalah pekerjaan yang waktunya boleh digeser, misalnya pompa dan IPAL (L2) serta pendinginan awal ruangan (L4). Dipindah ke jam surplus siang hari, beban ini menyerap surplus tanpa baterai. Halaman Ramalan menampilkan rencana jam-demi-jamnya untuk 48 jam ke depan. Besaran bebannya masih asumsi rekayasa dan perlu dicocokkan dengan inventaris peralatan.",
      tujuan: { label: "Lihat rencana", ke: "/ramalan" },
    };
  if (has("peta", "gedung", "prioritas", "hot", "gi*", "ip "))
    return {
      dari: "bot",
      teks: "Peta menilai 226 gedung beratap lebih dari 200 m². Indeks Prioritas = 0,25 × [z(B24) + z(volume) + z(suhu permukaan) − z(jarak ke PLTS)]. Gedung dengan skor tinggi dan berklaster panas (Gi*) layak jadi pusat beban fleksibel lebih dulu. Ketuk gedung untuk melihat sumbangan tiap komponen.",
      tujuan: { label: "Buka peta", ke: "/peta" },
    };
  if (has("ramalan", "radiasi", "open-meteo", "openmeteo", "akurat", "xgboost", "lstm", "cuaca"))
    return {
      dari: "bot",
      teks: "Ramalan radiasi 48 jam diambil langsung dari Open-Meteo saat aplikasi dibuka, lalu diubah menjadi daya PLTS. Model XGBoost dan LSTM dilatih pada ERA5-Land 2023 sampai 2025. Catatan jujur: arsip ramalan Open-Meteo berjeda pendek, sehingga skill score yang tampil adalah batas atas, bukan jaminan.",
      tujuan: { label: "Buka ramalan", ke: "/ramalan" },
    };
  if (has("label", "data resmi", "hasil model", "asumsi", "simulasi", "baca angka", "arti"))
    return {
      dari: "bot",
      teks: "Setiap angka diberi lencana. Data resmi: dari dokumen atau regulasi. Hasil model: keluaran notebook analisis. Asumsi: nilai yang kami tetapkan dari sumber pendukung. Simulasi: dihitung ulang di peramban dari geseran Anda. Ramalan langsung: ditarik dari Open-Meteo saat ini.",
      tujuan: { label: "Halaman Metode", ke: "/metode" },
    };
  if (has("batas", "keterbatasan", "kelemahan", "meteran", "akurasi beban", "kurang"))
    return { dari: "bot", teks: "Yang belum kami ketahui: beban per jam masih skenario dari Tabel 4.40 (Nasrullah dkk., 2020), bukan meteran; total konsumsi tahunan UNTAN belum terbuka untuk publik; hubungan listrik PLTS ke tiap gedung belum jelas. Semua ini ditulis di halaman Metode." };
  if (has("emisi", "karbon", "co2"))
    return { dari: "bot", teks: "Emisi dihitung dua rezim. Rezim A: surplus yang terserap menggantikan listrik jaringan, memakai faktor emisi 1,31 sampai 1,67 (Kepmen ESDM 163/2021). Rezim B: bila tanpa surplus tidak ada emisi yang dihindari. Detail ada di tab Analitik.", tujuan: { label: "Lihat Analitik", ke: "/analitik" } };
  if (has("tim", "siapa", "pembuat", "lomba"))
    return { dari: "bot", teks: "Aplikasi ini dibuat Tim Coba-coba (Nabhan Athallah dan Maulidia Destariani) untuk LKTI Nasional EcoVibes x SRE UNTAN 2026." };
  if (has("halo", "hai", "hi", "bantu", "help", "apa kabar"))
    return { dari: "bot", teks: "Halo. Saya pendamping PLAFON. Tanyakan batas kapasitas PLTS, surplus, baterai, beban fleksibel, peta gedung, atau cara membaca angka. Pilih salah satu saran di bawah." };
  return { dari: "bot", teks: "Saya belum paham pertanyaan itu. Saya menjawab dari data aplikasi ini saja, tanpa tebak-tebakan. Coba salah satu topik: batas PLTS, surplus, baterai, beban fleksibel, peta, ramalan, atau keterbatasan." };
}

export function ChatBot() {
  const ringkasan = useRingkasan();
  const R = ringkasan.status === "siap" ? ringkasan.data : null;
  const nav = useNavigate();
  const wadah = useRef<HTMLDivElement>(null);
  const akhir = useRef<HTMLDivElement>(null);
  const seret = useRef(false);
  const [buka, setBuka] = useState(false);
  const [teks, setTeks] = useState("");
  const [mengetik, setMengetik] = useState(false);
  const [pesan, setPesan] = useState<Pesan[]>([{ dari: "bot", teks: "Halo, saya pendamping PLAFON. Mau tahu seberapa besar PLTS UNTAN boleh dikembangkan? Tanyakan saja." }]);

  useEffect(() => {
    akhir.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [pesan, mengetik, buka]);

  const kirim = (q: string) => {
    const t = q.trim();
    if (!t || mengetik) return;
    setPesan((p) => [...p, { dari: "saya", teks: t }]);
    setTeks("");
    setMengetik(true);
    window.setTimeout(() => {
      setPesan((p) => [...p, jawab(t, R)]);
      setMengetik(false);
    }, 650);
  };

  const saran = useMemo(() => SARAN, []);

  return (
    <div ref={wadah} className="pointer-events-none absolute inset-0 z-[35]">
      <AnimatePresence>
        {buka && (
          <motion.section
            role="dialog"
            aria-label="Tanya PLAFON"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="pointer-events-auto absolute inset-x-3 bottom-[92px] flex max-h-[min(560px,72%)] min-h-[320px] flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_30px_70px_-20px_rgb(8_60_40/0.5)]"
          >
            <header className="flex items-center gap-2.5 bg-gradient-to-r from-[#0f8a5a] to-[#2fbf71] px-4 py-3 text-white">
              <span className="grid size-8 place-items-center rounded-full bg-white/20"><Bot className="size-4.5" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold leading-tight">Tanya PLAFON</p>
                <p className="text-[11px] text-white/80">Menjawab dari data aplikasi, tanpa tebakan</p>
              </div>
              <button type="button" aria-label="Tutup" onClick={() => setBuka(false)} className="grid size-8 place-items-center rounded-full hover:bg-white/15"><X className="size-4" /></button>
            </header>
            <div className="scroll-area flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3">
              {pesan.map((m, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn("flex flex-col gap-1.5", m.dari === "saya" ? "items-end" : "items-start")}>
                  <div className={cn("max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed", m.dari === "saya" ? "rounded-br-md bg-accent text-white" : "rounded-bl-md bg-sunken text-ink")}>{m.teks}</div>
                  {m.tujuan && (
                    <button type="button" onClick={() => { setBuka(false); nav(m.tujuan!.ke); }} className="rounded-full border border-accent/40 px-3 py-1 text-[11.5px] font-semibold text-accent hover:bg-accent-soft">
                      {m.tujuan.label} →
                    </button>
                  )}
                </motion.div>
              ))}
              {mengetik && (
                <div className="flex w-14 items-center justify-center gap-1 rounded-2xl rounded-bl-md bg-sunken py-3" aria-label="Mengetik">
                  {[0, 1, 2].map((d) => (
                    <motion.span key={d} className="size-1.5 rounded-full bg-ink-3" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: d * 0.12 }} />
                  ))}
                </div>
              )}
              <div ref={akhir} />
            </div>
            <div className="scroll-area flex gap-1.5 overflow-x-auto px-3 pb-2">
              {saran.map((s) => (
                <button key={s} type="button" onClick={() => kirim(s)} className="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-[11.5px] font-medium text-ink-2 hover:border-accent hover:text-accent">{s}</button>
              ))}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); kirim(teks); }} className="flex items-center gap-2 border-t border-line p-2.5">
              <input value={teks} onChange={(e) => setTeks(e.target.value)} placeholder="Tulis pertanyaan…" aria-label="Pertanyaan" className="h-10 min-w-0 flex-1 rounded-full bg-sunken px-4 text-[13px] text-ink outline-none placeholder:text-ink-3 focus:ring-2 focus:ring-accent/40" />
              <button type="submit" aria-label="Kirim" className="grid size-10 place-items-center rounded-full bg-accent text-white disabled:opacity-40" disabled={!teks.trim()}><Send className="size-4" /></button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {!buka && (
        <motion.button
          type="button"
          drag
          dragConstraints={wadah}
          dragElastic={0.12}
          dragMomentum={false}
          onDragStart={() => { seret.current = true; }}
          onDragEnd={() => { window.setTimeout(() => { seret.current = false; }, 60); }}
          onClick={() => !seret.current && setBuka(true)}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          whileTap={{ scale: 0.95 }}
          aria-label="Buka Tanya PLAFON. Bisa digeser."
          className="pointer-events-auto absolute right-3 bottom-[100px] flex cursor-grab touch-none items-center gap-2 rounded-full bg-gradient-to-r from-[#0f8a5a] to-[#2fbf71] py-2 pr-4 pl-2 text-white shadow-[0_14px_28px_-8px_rgb(15_138_90/0.7)] active:cursor-grabbing"
        >
          <span className="grid size-8 place-items-center rounded-full bg-white/20"><Sparkles className="size-4" /></span>
          <span className="text-left leading-tight">
            <span className="block text-[12.5px] font-bold">Tanya PLAFON</span>
            <span className="block text-[10px] text-white/80">Pendamping interaktif</span>
          </span>
        </motion.button>
      )}
    </div>
  );
}
