import { useEffect, useState } from "react";
import type { DeretJam } from "./model";
import type { GedungGeoJSON, Ringkasan } from "./types";

type Keadaan<T> = { status: "memuat" } | { status: "siap"; data: T } | { status: "galat"; pesan: string };

const tembolok = new Map<string, Promise<unknown>>();

function ambilJSON<T>(berkas: string): Promise<T> {
  const url = `${import.meta.env.BASE_URL}data/${berkas}`;
  let p = tembolok.get(url) as Promise<T> | undefined;
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`Gagal memuat ${berkas} (HTTP ${r.status})`);
      return r.json() as Promise<T>;
    });
    p.catch(() => tembolok.delete(url));
    tembolok.set(url, p);
  }
  return p;
}

function useJSON<T>(berkas: string, ulang = 0): Keadaan<T> {
  const [k, setK] = useState<Keadaan<T>>({ status: "memuat" });
  useEffect(() => {
    let aktif = true;
    setK({ status: "memuat" });
    ambilJSON<T>(berkas)
      .then((data) => aktif && setK({ status: "siap", data }))
      .catch((e: unknown) => aktif && setK({ status: "galat", pesan: e instanceof Error ? e.message : String(e) }));
    return () => {
      aktif = false;
    };
  }, [berkas, ulang]);
  return k;
}

export const useRingkasan = (ulang = 0) => useJSON<Ringkasan>("ringkasan.json", ulang);
export const useDeret = (ulang = 0) => useJSON<DeretJam>("deret_jam.json", ulang);
export const useGedung = (ulang = 0) => useJSON<GedungGeoJSON>("gedung.geojson", ulang);
export type { Keadaan };
