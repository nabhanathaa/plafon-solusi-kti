import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Peran = "pengelola" | "pimpinan" | "peneliti";
export type Tema = "terang" | "gelap" | "sistem";
export type Tampilan = "bingkai" | "penuh";

interface Pref {
  peran: Peran;
  tema: Tema;
  tampilan: Tampilan;
  sudahOrientasi: boolean;
}

const BAWAAN: Pref = { peran: "pengelola", tema: "terang", tampilan: "bingkai", sudahOrientasi: false };
const KUNCI = "plafon.pref.v1";

function baca(): Pref {
  try {
    const s = localStorage.getItem(KUNCI);
    if (!s) return BAWAAN;
    return { ...BAWAAN, ...(JSON.parse(s) as Partial<Pref>) };
  } catch {
    return BAWAAN;
  }
}

interface Ctx extends Pref {
  atur: (p: Partial<Pref>) => void;
}
const PrefCtx = createContext<Ctx | null>(null);

export function PreferensiProvider({ children }: { children: ReactNode }) {
  const [pref, setPref] = useState<Pref>(baca);
  const atur = useCallback((p: Partial<Pref>) => setPref((x) => ({ ...x, ...p })), []);

  useEffect(() => {
    try {
      localStorage.setItem(KUNCI, JSON.stringify(pref));
    } catch {
      /* penyimpanan bisa diblokir; aplikasi tetap jalan */
    }
  }, [pref]);

  useEffect(() => {
    const root = document.documentElement;
    if (pref.tema === "sistem") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", pref.tema === "gelap" ? "dark" : "light");
  }, [pref.tema]);

  const v = useMemo(() => ({ ...pref, atur }), [pref, atur]);
  return <PrefCtx.Provider value={v}>{children}</PrefCtx.Provider>;
}

export function usePreferensi() {
  const c = useContext(PrefCtx);
  if (!c) throw new Error("usePreferensi di luar PreferensiProvider");
  return c;
}

export const LABEL_PERAN: Record<Peran, { judul: string; uraian: string }> = {
  pengelola: { judul: "Pengelola energi", uraian: "Memantau PLTS dan menjadwalkan beban fleksibel harian." },
  pimpinan: { judul: "Pimpinan dan perencana", uraian: "Menguji batas ekspansi PLTS, biaya, dan emisi sebelum memutuskan." },
  peneliti: { judul: "Peneliti dan juri", uraian: "Memeriksa metode, data, asumsi, dan keterbatasan setiap angka." },
};
