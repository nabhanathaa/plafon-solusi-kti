/**
 * Model inti PLAFON, porting langsung dari notebook SPATIO-BESS_Analisis_Lengkap.ipynb.
 * Berkas ini sengaja tanpa impor agar bisa diuji dengan Node (scripts/cek-simulasi.ts).
 *
 * Pers. PLTS (Bab III):  E = P_STC · G/1000 · PR · [1 + γ (T_sel − 25)],  T_sel = T_a + (NOCT − 20)/800 · G
 * Pers. beban (3.6):     L(h) = g · Σ(L̄_i / ρ̄) · ρ_d · s(h),  s(h) = (b + (1−b) o(h)) / (b + (1−b) ō)
 * Batas kapasitas:        simulasi serakah per jam (sama dengan sel 10.1 notebook), deterministik untuk satu skenario.
 */

export const KONSTANTA = {
  P_STC_kWp: 1510,
  NOCT: 45,
  gamma: -0.0035,
  yieldUNTAN: 1183.430463576159, // 1.786.980 kWh/th ÷ 1.510 kWp (Antara/PPID UNTAN 2023)
  yieldDisperindag: 1228.76, // PLTS atap Disperindag ESDM Kalbar 2024
  L_akad: 526.48, // kW, jumlah rerata 20 gedung akademik Tabel 4.40 (Nasrullah dkk., 2020), Fisipol KT III dikoreksi
  L_rs: 147.97, // kW, Rumah Sakit UNTAN, Tabel 4.40
  gDasar: 7124.97 / 5874.17, // Y(2024)/Y(2020), fungsi pertumbuhan Nasrullah dkk. (2020)
  rhoUjian: 0.9,
  tarifLWBP: 735, // Rp/kWh, S-2/TM P=1, Permen ESDM 7/2024
  kWBP: 1.5,
  efKhatulistiwa: 1.63, // tCO2/MWh, CM ex-post Kepmen ESDM 163.K/HK.02/MEM.S/2021
  fleksE: 330, // kWh/hari: pompa 150, IPAL 60, RO 60, EV 60
  fleksP: 99, // kW
  precoolE: 400,
  precoolP: 150,
  etaRT: 0.9,
  socMin: 0.2,
  socMax: 0.9,
  cRate: 0.5,
} as const;

export const BEBAN_FLEKSIBEL = [
  { nama: "Pompa air ke tandon", E: 150, P: 30, catatan: "Tandon menjadi baterai air" },
  { nama: "Aerasi IPAL (porsi geser)", E: 60, P: 15, catatan: "Selama oksigen terlarut aman" },
  { nama: "RO/UF air bersih RS", E: 60, P: 10, catatan: "Tangki air bersih sebagai penyimpan" },
  { nama: "Pengisian EV internal", E: 60, P: 44, catatan: "Kendaraan operasional kampus" },
  { nama: "Pre-cooling gedung", E: 400, P: 150, catatan: "Penalti energi 20%, maks 15% beban AC" },
] as const;

export const TIPE_KODE = ["kuliah", "ujian", "antarsemester", "sabtu", "minggu", "libur_nasional", "cuti_bersama"] as const;
export type TipeHari = (typeof TIPE_KODE)[number];

export const LABEL_TIPE: Record<TipeHari, string> = {
  kuliah: "Hari kuliah",
  ujian: "Masa ujian",
  antarsemester: "Antarsemester",
  sabtu: "Sabtu",
  minggu: "Minggu",
  libur_nasional: "Libur nasional",
  cuti_bersama: "Cuti bersama",
};

export const isLibur = (t: number) => t >= 3;

const O_KERJA = [0, 0, 0, 0, 0, 0, 0.2, 0.6, 1, 1, 1, 1, 1, 1, 1, 1, 0.8, 0.5, 0.35, 0.3, 0.2, 0.1, 0, 0];
const O_LIBUR = [0, 0, 0, 0, 0, 0, 0, 0.3, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.3, 0.2, 0.2, 0.2, 0, 0, 0, 0];
const O_RS = [0.2, 0.2, 0.2, 0.2, 0.2, 0.3, 0.5, 0.8, 1, 1, 1, 1, 1, 1, 1, 1, 0.8, 0.7, 0.6, 0.6, 0.5, 0.4, 0.3, 0.2];

const mean = (a: readonly number[]) => a.reduce((s, x) => s + x, 0) / a.length;
function bentuk(o: readonly number[], b: number): number[] {
  const den = b + (1 - b) * mean(o);
  return o.map((x) => (b + (1 - b) * x) / den);
}

export interface DeretJam {
  mulai: string; // tanggal pertama (WIB)
  tipeKode: string[];
  tipeHari: number[]; // per hari
  ghi: number[]; // W/m², per jam (awal interval, WIB)
  t2m10: number[]; // suhu ×10 °C
  awan: number[]; // tutupan awan %
}

export interface ParamBeban {
  g: number; // pertumbuhan beban terhadap 2019–2020
  rhoWe: number; // rasio beban hari libur
  rhoAs: number; // rasio beban antarsemester
  b: number; // porsi beban dasar dalam bentuk harian
  skala: number; // pengali tambahan (uji kepekaan tingkat beban, sel 4.6)
}

export const PARAM_DASAR: ParamBeban = { g: KONSTANTA.gDasar, rhoWe: 0.515, rhoAs: 0.8, b: 0.4, skala: 1 };

/** PLTS per jam untuk PR = 1 dan 1,51 MWp (kW). */
export function pvPerPR(d: DeretJam): Float64Array {
  const { P_STC_kWp, NOCT, gamma } = KONSTANTA;
  const n = d.ghi.length;
  const out = new Float64Array(n);
  for (let h = 0; h < n; h++) {
    const G = d.ghi[h];
    const ta = d.t2m10[h] / 10;
    const tsel = ta + ((NOCT - 20) / 800) * G;
    out[h] = (P_STC_kWp * G) / 1000 * (1 + gamma * (tsel - 25));
  }
  return out;
}

export function kalibrasiPR(pv1: Float64Array) {
  let s = 0;
  for (let i = 0; i < pv1.length; i++) s += pv1[i];
  const tahun = pv1.length / 8760; // 26.304 jam ≈ 3 tahun (termasuk 2024 kabisat)
  const yieldPR1 = s / Math.round(tahun) / KONSTANTA.P_STC_kWp;
  const lo = KONSTANTA.yieldUNTAN / yieldPR1;
  const hi = KONSTANTA.yieldDisperindag / yieldPR1;
  return { lo, hi, mid: (lo + hi) / 2 };
}

/** Beban kampus per jam (kW), Pers. 3.6. */
export function bebanKampus(d: DeretJam, p: ParamBeban): Float64Array {
  const nHari = d.tipeHari.length;
  const sK = bentuk(O_KERJA, p.b);
  const sL = bentuk(O_LIBUR, p.b);
  const sR = bentuk(O_RS, 0.6);
  const rho = new Float64Array(nHari);
  const rhoRS = new Float64Array(nHari);
  let rhoSum = 0;
  let rsSum = 0;
  for (let i = 0; i < nHari; i++) {
    const t = d.tipeHari[i];
    rho[i] = isLibur(t) ? p.rhoWe : t === 2 ? p.rhoAs : t === 1 ? KONSTANTA.rhoUjian : 1;
    rhoRS[i] = isLibur(t) ? 0.95 : 1;
    rhoSum += rho[i];
    rsSum += rhoRS[i];
  }
  const rhoBar = rhoSum / nHari;
  const rsBar = rsSum / nHari;
  const f = p.g * p.skala;
  const out = new Float64Array(nHari * 24);
  for (let i = 0; i < nHari; i++) {
    const s = isLibur(d.tipeHari[i]) ? sL : sK;
    for (let j = 0; j < 24; j++) {
      const akad = (KONSTANTA.L_akad / rhoBar) * rho[i] * s[j];
      const rs = (KONSTANTA.L_rs / rsBar) * rhoRS[i] * sR[j];
      out[i * 24 + j] = f * (akad + rs);
    }
  }
  return out;
}

export interface Strategi {
  fleksibel: boolean;
  bessKWh: number;
}

export interface HasilSimulasi {
  kapasitasMWp: number;
  pvMWh: number; // per tahun
  bebanMWh: number;
  surplusMWh: number; // tanpa pengelolaan
  sisaMWh: number; // setelah strategi
  terserapFleksMWh: number;
  terserapBessMWh: number;
  cf0: number; // % surplus terhadap produksi, tanpa pengelolaan
  cf: number; // % setelah strategi
  porsiPV: number; // % produksi terhadap beban
  hariSurplus: number; // hari/th
  surplusMaksKW: number;
  porsiLibur: number; // % surplus yang jatuh pada hari libur
  bulanan: number[]; // 12 nilai, MWh rata-rata per bulan (tanpa pengelolaan)
  bulananSisa: number[];
  perTipe: { tipe: string; mwh: number; hari: number }[];
}

/** Satu kali simulasi serakah per jam (sel 10.1 notebook) untuk satu kapasitas. */
export function simulasi(
  d: DeretJam,
  pv1: Float64Array,
  beban: Float64Array,
  PR: number,
  kapasitasMWp: number,
  st: Strategi,
): HasilSimulasi {
  const K = KONSTANTA;
  const kali = (kapasitasMWp * 1000) / K.P_STC_kWp;
  const n = beban.length;
  const tahun = n / 8766;
  const Eday = st.fleksibel ? K.fleksE + K.precoolE : 0;
  const Pfl = st.fleksibel ? K.fleksP + K.precoolP : 0;
  const fm = K.fleksE / 24; // beban fleksibel yang semula merata 24 jam
  const eta = Math.sqrt(K.etaRT);
  const E = st.bessKWh;
  let soc = K.socMin * E;
  let pvS = 0, LS = 0, S0 = 0, C = 0, serapF = 0, serapB = 0, sMax = 0, sLibur = 0;
  let sisaHari = 0;
  let hariS = 0;
  const bulan = new Array(12).fill(0);
  const bulanSisa = new Array(12).fill(0);
  const tipeMWh = new Array(TIPE_KODE.length).fill(0);
  const tipeHariN = new Array(TIPE_KODE.length).fill(0);
  const t0 = new Date(d.mulai + "T00:00:00Z").getTime();
  let bulanIni = 0;
  let surplusHariIni = 0;
  for (let h = 0; h < n; h++) {
    const hari = (h / 24) | 0;
    const tp = d.tipeHari[hari];
    if (h % 24 === 0) {
      sisaHari = Eday;
      bulanIni = new Date(t0 + hari * 86400000).getUTCMonth();
      tipeHariN[tp]++;
      surplusHariIni = 0;
    }
    const pv = kali * PR * pv1[h];
    const L = beban[h];
    pvS += pv;
    LS += L;
    const s0 = pv > L ? pv - L : 0;
    S0 += s0;
    surplusHariIni += s0;
    if (s0 > sMax) sMax = s0;
    if (isLibur(tp)) sLibur += s0;
    bulan[bulanIni] += s0;
    tipeMWh[tp] += s0;
    let sk = s0;
    if (st.fleksibel || E > 0) {
      const Lf = st.fleksibel ? L - fm : L;
      const s = pv > Lf ? pv - Lf : 0;
      const def = Lf > pv ? Lf - pv : 0;
      let ser = 0;
      if (st.fleksibel) {
        ser = Math.min(s, Pfl, sisaHari);
        sisaHari -= ser;
      }
      sk = s - ser;
      if (E > 0) {
        const ch = Math.max(0, Math.min(sk, K.cRate * E, (K.socMax * E - soc) / eta));
        const dis = Math.max(0, Math.min(def, K.cRate * E, (soc - K.socMin * E) * eta));
        soc += eta * ch - dis / eta;
        sk -= ch;
        serapB += ch;
      }
      serapF += ser;
    }
    C += sk;
    bulanSisa[bulanIni] += sk;
    if (h % 24 === 23 && surplusHariIni > 0) hariS++;
  }
  const th = Math.max(1, Math.round(tahun));
  const perTh = (x: number) => x / 1000 / th;
  return {
    kapasitasMWp,
    pvMWh: perTh(pvS),
    bebanMWh: perTh(LS),
    surplusMWh: perTh(S0),
    sisaMWh: perTh(C),
    terserapFleksMWh: perTh(Math.min(serapF, S0)),
    terserapBessMWh: perTh(serapB),
    cf0: (100 * S0) / pvS,
    cf: (100 * C) / pvS,
    porsiPV: (100 * pvS) / LS,
    hariSurplus: hariS / th,
    surplusMaksKW: sMax,
    porsiLibur: S0 > 0 ? (100 * sLibur) / S0 : 0,
    bulanan: bulan.map((x) => x / 1000 / th),
    bulananSisa: bulanSisa.map((x) => x / 1000 / th),
    perTipe: TIPE_KODE.map((t, i) => ({ tipe: t, mwh: tipeMWh[i] / 1000 / th, hari: tipeHariN[i] })),
  };
}

export interface TitikKurva {
  mwp: number;
  cfTanpa: number;
  cfStrategi: number;
}

/** Kurva "dinding": CF terhadap kapasitas, untuk menemukan batas θ. */
export function kurvaBatas(
  d: DeretJam,
  pv1: Float64Array,
  beban: Float64Array,
  PR: number,
  st: Strategi,
  dari = 1.0,
  sampai = 4.6,
  langkah = 0.1,
): TitikKurva[] {
  const out: TitikKurva[] = [];
  for (let c = dari; c <= sampai + 1e-9; c += langkah) {
    const mwp = Math.round(c * 100) / 100;
    const r = simulasi(d, pv1, beban, PR, mwp, st);
    out.push({ mwp, cfTanpa: r.cf0, cfStrategi: r.cf });
  }
  return out;
}

/** Kapasitas terbesar dengan CF ≤ θ (interpolasi linear antartitik). */
export function batasDari(kurva: TitikKurva[], theta: number, kunci: "cfTanpa" | "cfStrategi"): number | null {
  if (!kurva.length || kurva[0][kunci] > theta) return null;
  for (let i = 1; i < kurva.length; i++) {
    const a = kurva[i - 1];
    const b = kurva[i];
    if (b[kunci] > theta) {
      const t = (theta - a[kunci]) / (b[kunci] - a[kunci] || 1);
      return a.mwp + t * (b.mwp - a.mwp);
    }
  }
  return kurva[kurva.length - 1].mwp;
}

/* ---------- Kalender untuk hari ini dan ramalan (di luar periode data 2023–2025) ---------- */

// Periode kuliah dari SK Rektor UNTAN (kalender_akademik_UNTAN_2022_2027.csv)
const PERIODE_KULIAH: [string, string][] = [
  ["2025-08-11", "2025-11-21"],
  ["2026-02-02", "2026-05-23"],
  ["2026-08-10", "2026-11-20"],
  ["2027-02-01", "2027-05-22"],
];
const PERIODE_UJIAN: [string, string][] = [["2025-11-24", "2025-12-05"]];

export function tanggalWIB(d: Date): string {
  const wib = new Date(d.getTime() + 7 * 3600_000);
  return wib.toISOString().slice(0, 10);
}

/**
 * Tipe hari untuk tanggal di luar data. Libur nasional dan cuti bersama 2026–2027 belum dimasukkan,
 * sehingga hasilnya diberi label "perkiraan".
 */
export function tipeHariPerkiraan(iso: string): TipeHari {
  const dow = new Date(iso + "T00:00:00Z").getUTCDay();
  if (dow === 6) return "sabtu";
  if (dow === 0) return "minggu";
  if (PERIODE_UJIAN.some(([a, b]) => iso >= a && iso <= b)) return "ujian";
  if (PERIODE_KULIAH.some(([a, b]) => iso >= a && iso <= b)) return "kuliah";
  return "antarsemester";
}

/** Profil beban 24 jam untuk satu tipe hari (rata-rata jangka panjang konsisten dengan Pers. 3.6). */
export function profilBebanHari(d: DeretJam, p: ParamBeban, tipe: TipeHari): number[] {
  const idx = TIPE_KODE.indexOf(tipe);
  const nHari = d.tipeHari.length;
  let rhoSum = 0;
  let rsSum = 0;
  for (let i = 0; i < nHari; i++) {
    const t = d.tipeHari[i];
    rhoSum += isLibur(t) ? p.rhoWe : t === 2 ? p.rhoAs : t === 1 ? KONSTANTA.rhoUjian : 1;
    rsSum += isLibur(t) ? 0.95 : 1;
  }
  const rhoBar = rhoSum / nHari;
  const rsBar = rsSum / nHari;
  const lib = isLibur(idx);
  const rho = lib ? p.rhoWe : idx === 2 ? p.rhoAs : idx === 1 ? KONSTANTA.rhoUjian : 1;
  const s = bentuk(lib ? O_LIBUR : O_KERJA, p.b);
  const sR = bentuk(O_RS, 0.6);
  const f = p.g * p.skala;
  return s.map((sj, j) => f * ((KONSTANTA.L_akad / rhoBar) * rho * sj + (KONSTANTA.L_rs / rsBar) * (lib ? 0.95 : 1) * sR[j]));
}

/** Konversi radiasi (W/m²) dan suhu (°C) menjadi daya PLTS (kW). */
export function dayaPV(G: number, ta: number, PR: number, kapasitasMWp: number) {
  const { NOCT, gamma } = KONSTANTA;
  const tsel = ta + ((NOCT - 20) / 800) * G;
  return Math.max(0, kapasitasMWp * 1000 * (G / 1000) * PR * (1 + gamma * (tsel - 25)));
}

export interface JamRencana {
  jam: number;
  pv: number;
  beban: number;
  surplus: number;
  diserap: number;
  rincian: number[]; // per beban fleksibel
}

/**
 * Rencana penjadwalan serakah beban fleksibel ke jam surplus (L2/L4) untuk satu hari ramalan.
 * Beban fleksibel yang semula merata diangkat dari beban dasar lalu ditempatkan di jam surplus terbesar dulu.
 */
export function rencanaFleksibel(pv: number[], beban: number[]): { jam: JamRencana[]; total: number; perBeban: number[] } {
  const fm = KONSTANTA.fleksE / 24;
  const jam: JamRencana[] = pv.map((p, j) => {
    const Lf = beban[j] - fm;
    return { jam: j, pv: p, beban: beban[j], surplus: Math.max(0, p - Lf), diserap: 0, rincian: BEBAN_FLEKSIBEL.map(() => 0) };
  });
  const urut = [...jam].filter((x) => x.surplus > 0).sort((a, b) => b.surplus - a.surplus);
  const sisa: number[] = BEBAN_FLEKSIBEL.map((b) => b.E);
  for (const x of urut) {
    let ruang = x.surplus;
    BEBAN_FLEKSIBEL.forEach((b, i) => {
      if (ruang <= 0 || sisa[i] <= 0) return;
      const ambil = Math.min(ruang, b.P, sisa[i]);
      x.rincian[i] += ambil;
      sisa[i] -= ambil;
      ruang -= ambil;
      x.diserap += ambil;
    });
  }
  const perBeban = BEBAN_FLEKSIBEL.map((b, i) => b.E - sisa[i]);
  return { jam, total: perBeban.reduce((a, b) => a + b, 0), perBeban };
}

/* ---------- Gerbang 2 (Ukur): kalibrasi skenario beban dengan data meter per jam ---------- */

export interface RekamanMeter {
  tanggal: string; // YYYY-MM-DD (WIB)
  jam: number; // 0–23, awal interval
  kW: number; // daya rata-rata jam tersebut
}

export interface HasilBacaMeter {
  rekaman: RekamanMeter[];
  dilewati: number; // baris yang tidak terbaca
}

/**
 * Membaca CSV meter: kolom pertama waktu (YYYY-MM-DD HH:MM atau YYYY-MM-DDTHH:MM, WIB), kolom kedua daya kW.
 * Pemisah koma, titik koma, atau tab; desimal titik atau koma (bila pemisah kolom bukan koma).
 * Data 15 menit dirata-ratakan menjadi per jam.
 */
export function bacaCSVMeter(teks: string): HasilBacaMeter {
  const baris = teks.replace(/^﻿/, "").split(/\r?\n/);
  const kumpul = new Map<string, { s: number; n: number }>();
  let dilewati = 0;
  for (const b0 of baris) {
    const b = b0.trim();
    if (!b) continue;
    const pemisah = b.includes(";") ? ";" : b.includes("\t") ? "\t" : ",";
    const kol = b.split(pemisah).map((x) => x.trim().replace(/^"|"$/g, ""));
    const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{1,2})(?::(\d{2}))?/.exec(kol[0] ?? "");
    const v = Number((kol[1] ?? "").replace(pemisah === "," ? /$^/ : /,/, "."));
    if (!m || !Number.isFinite(v) || v < 0) {
      dilewati++;
      continue;
    }
    const jam = Number(m[2]);
    if (jam > 23) {
      dilewati++;
      continue;
    }
    const kunci = `${m[1]}|${jam}`;
    const x = kumpul.get(kunci) ?? { s: 0, n: 0 };
    x.s += v;
    x.n++;
    kumpul.set(kunci, x);
  }
  const rekaman = [...kumpul.entries()]
    .map(([k, x]) => {
      const [tanggal, j] = k.split("|");
      return { tanggal, jam: Number(j), kW: x.s / x.n };
    })
    .sort((a, b) => (a.tanggal + String(a.jam).padStart(2, "0") < b.tanggal + String(b.jam).padStart(2, "0") ? -1 : 1));
  // baris judul tidak dihitung sebagai galat
  if (dilewati > 0 && rekaman.length > 0 && !/^\d{4}-/.test(baris[0].trim())) dilewati--;
  return { rekaman, dilewati };
}

/** Tipe hari: dari kalender data bila tanggal di dalam 2023–2025, selain itu dari kalender perkiraan. */
export function tipeHariTanggal(d: DeretJam, iso: string): TipeHari {
  const i = Math.round((new Date(iso + "T00:00:00Z").getTime() - new Date(d.mulai + "T00:00:00Z").getTime()) / 86400000);
  if (i >= 0 && i < d.tipeHari.length) return TIPE_KODE[d.tipeHari[i]];
  return tipeHariPerkiraan(iso);
}

export interface HasilKalibrasi {
  jam: number;
  hari: number;
  jamKerja: number;
  jamLibur: number;
  dari: string;
  sampai: string;
  bebanRataKW: number; // rata-rata terukur
  skala: number;
  rhoWe: number;
  rhoWeDiukur: boolean; // false bila tidak ada data hari libur
  r2: number;
  mape: number; // %
  cukup: boolean; // minimal 14 hari dan mencakup hari kerja serta hari libur
  pesan: string[];
}

/**
 * Mencari skala beban dan rasio beban hari libur yang paling cocok dengan data meter (kuadrat terkecil).
 * Untuk setiap rasio libur, skala optimum dihitung tertutup; rasio libur dicari pada kisi 0,30–0,90.
 * Bentuk profil harian tetap mengikuti Pers. 3.6.
 */
export function kalibrasiMeter(d: DeretJam, rekaman: RekamanMeter[]): HasilKalibrasi | null {
  if (rekaman.length < 24) return null;
  const tipe = rekaman.map((r) => tipeHariTanggal(d, r.tanggal));
  const libur = tipe.map((t) => isLibur(TIPE_KODE.indexOf(t)));
  const jamLibur = libur.filter(Boolean).length;
  const jamKerja = rekaman.length - jamLibur;
  const basis = (rhoWe: number) => {
    const p: ParamBeban = { ...PARAM_DASAR, rhoWe, skala: 1 };
    const prof = new Map<TipeHari, number[]>();
    return rekaman.map((r, i) => {
      let x = prof.get(tipe[i]);
      if (!x) {
        x = profilBebanHari(d, p, tipe[i]);
        prof.set(tipe[i], x);
      }
      return x[r.jam];
    });
  };
  const cocok = (rhoWe: number) => {
    const b = basis(rhoWe);
    let mp = 0, pp = 0;
    b.forEach((p, i) => {
      mp += rekaman[i].kW * p;
      pp += p * p;
    });
    const s = pp > 0 ? mp / pp : 1;
    let sse = 0;
    b.forEach((p, i) => (sse += (rekaman[i].kW - s * p) ** 2));
    return { s, sse, b };
  };
  let rhoWe: number = PARAM_DASAR.rhoWe;
  let terbaik = cocok(rhoWe);
  const rhoWeDiukur = jamLibur >= 24 && jamKerja >= 24;
  if (rhoWeDiukur) {
    for (let r = 0.3; r <= 0.9001; r += 0.01) {
      const c = cocok(r);
      if (c.sse < terbaik.sse) {
        terbaik = c;
        rhoWe = Math.round(r * 100) / 100;
      }
    }
  }
  const m = rekaman.reduce((a, r) => a + r.kW, 0) / rekaman.length;
  let sst = 0, ape = 0, nApe = 0;
  rekaman.forEach((r, i) => {
    sst += (r.kW - m) ** 2;
    if (r.kW > 1) {
      ape += Math.abs(r.kW - terbaik.s * terbaik.b[i]) / r.kW;
      nApe++;
    }
  });
  const hari = new Set(rekaman.map((r) => r.tanggal)).size;
  const cukup = hari >= 14 && rhoWeDiukur;
  const pesan: string[] = [];
  if (hari < 14) pesan.push("Data kurang dari 14 hari. Hasil kalibrasi masih bersifat awal.");
  if (!rhoWeDiukur) pesan.push("Data belum memuat cukup jam hari kerja dan hari libur, sehingga rasio beban libur memakai nilai dasar 0,515.");
  return {
    jam: rekaman.length,
    hari,
    jamKerja,
    jamLibur,
    dari: rekaman[0].tanggal,
    sampai: rekaman[rekaman.length - 1].tanggal,
    bebanRataKW: m,
    skala: terbaik.s,
    rhoWe,
    rhoWeDiukur,
    r2: sst > 0 ? 1 - terbaik.sse / sst : 0,
    mape: nApe ? (100 * ape) / nApe : 0,
    cukup,
    pesan,
  };
}

/** Data meter sintetis untuk uji fungsi (bukan data UNTAN): beban model × skala, rasio libur tertentu, dan derau. */
export function meterSintetis(d: DeretJam, dari: string, nHari: number, skala: number, rhoWe: number, derau = 0.1, benih = 2026): string {
  let x = benih;
  const acak = () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(acak() + 1e-12)) * Math.cos(2 * Math.PI * acak());
  const p: ParamBeban = { ...PARAM_DASAR, rhoWe, skala };
  const t0 = new Date(dari + "T00:00:00Z").getTime();
  const out = ["waktu,kW"];
  for (let i = 0; i < nHari; i++) {
    const iso = new Date(t0 + i * 86400000).toISOString().slice(0, 10);
    const prof = profilBebanHari(d, p, tipeHariTanggal(d, iso));
    for (let j = 0; j < 24; j++) out.push(`${iso} ${String(j).padStart(2, "0")}:00,${Math.max(0, prof[j] * (1 + derau * gauss())).toFixed(1)}`);
  }
  return out.join("\n");
}

/**
 * Batas kapasitas P90 (MWp) menurut skala beban, hasil notebook (300 kombinasi parameter, langkah 0,1 MWp; Tabel 4.11 naskah).
 * null berarti kapasitas sekarang 1,51 MWp sudah melampaui ambang.
 */
export const BATAS_P90: { skala: number; tanpa: Record<1 | 5 | 10, number | null>; fleks: Record<1 | 5 | 10, number | null> }[] = [
  { skala: 0.7, tanpa: { 1: null, 5: null, 10: 1.61 }, fleks: { 1: null, 5: 1.61, 10: 1.91 } },
  { skala: 0.85, tanpa: { 1: null, 5: 1.51, 10: 1.91 }, fleks: { 1: null, 5: 1.81, 10: 2.21 } },
  { skala: 1.0, tanpa: { 1: null, 5: 1.81, 10: 2.21 }, fleks: { 1: 1.71, 5: 2.11, 10: 2.61 } },
  { skala: 1.15, tanpa: { 1: 1.51, 5: 2.11, 10: 2.61 }, fleks: { 1: 1.91, 5: 2.41, 10: 2.91 } },
  { skala: 1.3, tanpa: { 1: 1.81, 5: 2.41, 10: 2.91 }, fleks: { 1: 2.11, 5: 2.71, 10: 3.31 } },
];

/** Batas konservatif yang berlaku pada seluruh skala beban 0,70–1,30 dengan beban fleksibel (θ = 5%). */
export const BATAS_KONSERVATIF_MWP = 1.61;

/** Interpolasi linear batas P90 pada skala beban tertentu. Di luar rentang 0,70–1,30 dipakai baris terdekat. */
export function batasP90(skala: number, theta: 1 | 5 | 10, fleks: boolean): { nilai: number | null; diLuarRentang: boolean } {
  const t = BATAS_P90;
  const kunci = fleks ? "fleks" : "tanpa";
  const diLuarRentang = skala < t[0].skala - 1e-9 || skala > t[t.length - 1].skala + 1e-9;
  const s = Math.min(Math.max(skala, t[0].skala), t[t.length - 1].skala);
  for (let i = 1; i < t.length; i++) {
    if (s <= t[i].skala + 1e-9) {
      const a = t[i - 1][kunci][theta];
      const b = t[i][kunci][theta];
      const u = (s - t[i - 1].skala) / (t[i].skala - t[i - 1].skala);
      if (a == null && b == null) return { nilai: null, diLuarRentang };
      if (a == null) return { nilai: u >= 0.999 ? b : null, diLuarRentang };
      return { nilai: a + u * ((b as number) - a), diLuarRentang };
    }
  }
  return { nilai: t[t.length - 1][kunci][theta], diLuarRentang };
}
