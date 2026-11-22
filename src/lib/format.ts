const cache = new Map<string, Intl.NumberFormat>();
function nf(min: number, max: number) {
  const k = `${min}-${max}`;
  let f = cache.get(k);
  if (!f) {
    f = new Intl.NumberFormat("id-ID", { minimumFractionDigits: min, maximumFractionDigits: max });
    cache.set(k, f);
  }
  return f;
}

/** Angka gaya Indonesia: titik ribuan, koma desimal. */
export const angka = (x: number | null | undefined, desimal = 0, minDesimal = desimal) =>
  x == null || Number.isNaN(x) ? "–" : nf(minDesimal, desimal).format(x);

export const persen = (x: number | null | undefined, desimal = 1) => (x == null ? "–" : `${angka(x, desimal)}%`);

export const rupiahJuta = (juta: number) => `Rp${angka(juta, juta >= 100 ? 0 : 1)} juta`;

const hariFmt = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
const tglPendek = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
const tglPanjangUTC = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const tanggalPanjang = (d: Date) => hariFmt.format(d);
/** Untuk tanggal ISO "YYYY-MM-DD" yang sudah berarti tanggal WIB. */
export const tanggalISOPanjang = (iso: string) => tglPanjangUTC.format(new Date(iso + "T00:00:00Z"));
export const tanggalISOPendek = (iso: string) => tglPendek.format(new Date(iso + "T00:00:00Z"));

export const jamLabel = (j: number) => `${String(j).padStart(2, "0")}.00`;

export function tambahHari(iso: string, n: number) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
