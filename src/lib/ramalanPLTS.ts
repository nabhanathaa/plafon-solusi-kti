import { dayaPV, profilBebanHari, rencanaFleksibel, tanggalWIB, tipeHariPerkiraan, type DeretJam, type ParamBeban, type TipeHari } from "./model";
import type { RamalanJam } from "./openmeteo";

export interface HariRamalan {
  tanggal: string;
  tipe: TipeHari;
  ghi: number[];
  awan: number[];
  pv: number[];
  beban: number[];
  energiPV: number; // kWh
  energiBeban: number;
  surplus: number; // kWh tanpa pengelolaan
  puncakPV: number;
  rencana: ReturnType<typeof rencanaFleksibel>;
}

/** Ubah ramalan Open-Meteo menjadi neraca PLTS per hari (24 jam lengkap saja). */
export function olahRamalan(data: RamalanJam[], d: DeretJam, param: ParamBeban, PR: number, kapasitasMWp: number): HariRamalan[] {
  const perTgl = new Map<string, RamalanJam[]>();
  for (const r of data) {
    const a = perTgl.get(r.tanggal) ?? [];
    a.push(r);
    perTgl.set(r.tanggal, a);
  }
  const out: HariRamalan[] = [];
  for (const [tanggal, rows] of perTgl) {
    if (rows.length < 24) continue;
    rows.sort((a, b) => a.jam - b.jam);
    const tipe = tipeHariPerkiraan(tanggal);
    const beban = profilBebanHari(d, param, tipe);
    const pv = rows.map((r) => dayaPV(r.ghi, r.suhu, PR, kapasitasMWp));
    let s = 0;
    pv.forEach((p, j) => (s += Math.max(0, p - beban[j])));
    out.push({
      tanggal,
      tipe,
      ghi: rows.map((r) => r.ghi),
      awan: rows.map((r) => r.awan),
      pv,
      beban,
      energiPV: pv.reduce((a, b) => a + b, 0),
      energiBeban: beban.reduce((a, b) => a + b, 0),
      surplus: s,
      puncakPV: Math.max(...pv),
      rencana: rencanaFleksibel(pv, beban),
    });
  }
  return out;
}

export const hariIniWIB = () => tanggalWIB(new Date());
export const jamIniWIB = () => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Jakarta" }).format(new Date())) % 24;
