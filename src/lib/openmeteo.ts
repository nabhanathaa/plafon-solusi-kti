import { useEffect, useState } from "react";

export const LOKASI_PLTS = { lat: -0.060222, lon: 109.342833 };

export interface RamalanJam {
  waktu: string; // "YYYY-MM-DDTHH:00" WIB, awal interval
  tanggal: string;
  jam: number;
  ghi: number;
  suhu: number;
  awan: number;
}

type Keadaan = { status: "memuat" } | { status: "siap"; data: RamalanJam[]; diambil: Date } | { status: "galat"; pesan: string };

let tembolok: { t: number; data: RamalanJam[] } | null = null;

/**
 * Ramalan NWP Open-Meteo (best_match) untuk titik PLTS UNTAN.
 * shortwave_radiation adalah rata-rata jam SEBELUMNYA (label = akhir interval), jadi digeser −1 jam
 * agar sama dengan konvensi notebook (label = awal interval).
 */
async function ambil(): Promise<RamalanJam[]> {
  if (tembolok && Date.now() - tembolok.t < 30 * 60_000) return tembolok.data;
  const q = new URLSearchParams({
    latitude: String(LOKASI_PLTS.lat),
    longitude: String(LOKASI_PLTS.lon),
    hourly: "shortwave_radiation,temperature_2m,cloud_cover",
    timezone: "Asia/Jakarta",
    forecast_days: "3",
    models: "best_match",
  });
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), 12_000);
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { signal: ctl.signal });
    if (!r.ok) throw new Error(`Open-Meteo menjawab HTTP ${r.status}`);
    const j = (await r.json()) as { hourly: { time: string[]; shortwave_radiation: number[]; temperature_2m: number[]; cloud_cover: number[] } };
    const h = j.hourly;
    const data: RamalanJam[] = [];
    for (let i = 1; i < h.time.length; i++) {
      const awal = h.time[i - 1];
      data.push({
        waktu: awal,
        tanggal: awal.slice(0, 10),
        jam: Number(awal.slice(11, 13)),
        ghi: h.shortwave_radiation[i] ?? 0,
        suhu: h.temperature_2m[i] ?? 27,
        awan: h.cloud_cover[i] ?? 0,
      });
    }
    tembolok = { t: Date.now(), data };
    return data;
  } finally {
    clearTimeout(to);
  }
}

export function useRamalanOpenMeteo(ulang = 0): Keadaan {
  const [k, setK] = useState<Keadaan>({ status: "memuat" });
  useEffect(() => {
    let aktif = true;
    setK({ status: "memuat" });
    ambil()
      .then((data) => aktif && setK({ status: "siap", data, diambil: new Date(tembolok?.t ?? Date.now()) }))
      .catch((e: unknown) => {
        if (!aktif) return;
        const pesan = e instanceof DOMException && e.name === "AbortError" ? "Waktu tunggu habis" : e instanceof Error ? e.message : String(e);
        setK({ status: "galat", pesan });
      });
    return () => {
      aktif = false;
    };
  }, [ulang]);
  return k;
}
