// Uji regresi: simulasi di aplikasi harus sama dengan notebook (Tabel T06, T07b, simulasi serakah sel 10.1).
import { readFileSync } from "node:fs";
import { bebanKampus, kalibrasiPR, pvPerPR, simulasi, PARAM_DASAR, type DeretJam } from "../src/lib/model.ts";

const d = JSON.parse(readFileSync(new URL("../public/data/deret_jam.json", import.meta.url), "utf8")) as DeretJam;
const pv1 = pvPerPR(d);
const PR = kalibrasiPR(pv1);
const L = bebanKampus(d, PARAM_DASAR);
const cek = (nama: string, nilai: number, acuan: number, tol: number) => {
  const ok = Math.abs(nilai - acuan) <= tol;
  console.log(`${ok ? "OK  " : "GAGAL"} ${nama}: ${nilai.toFixed(2)} (acuan notebook ${acuan}, toleransi ${tol})`);
  if (!ok) process.exitCode = 1;
};
cek("PR tengah", PR.mid, 0.7496, 0.002);
const a = simulasi(d, pv1, L, PR.mid, 1.51, { fleksibel: false, bessKWh: 0 });
cek("Produksi 1,51 MWp (MWh/th)", a.pvMWh, 1821.2, 2);
cek("Beban (MWh/th)", a.bebanMWh, 7172.7, 3);
cek("Surplus 1,51 MWp (MWh/th)", a.surplusMWh, 9.0, 0.3);
const b = simulasi(d, pv1, L, PR.mid, 3.02, { fleksibel: false, bessKWh: 0 });
cek("Surplus 3,02 MWp (MWh/th)", b.surplusMWh, 544.2, 2);
cek("CF 3,02 MWp (%)", b.cf0, 14.9, 0.1);
const c = simulasi(d, pv1, L, PR.mid, 3.02, { fleksibel: true, bessKWh: 0 });
cek("Sisa setelah L2+L4 (MWh/th)", c.sisaMWh, 385.3, 2);
const e = simulasi(d, pv1, L, PR.mid, 3.02, { fleksibel: true, bessKWh: 1000 });
cek("Sisa setelah L2+L4+BESS 1 MWh (MWh/th)", e.sisaMWh, 253.0, 2);
