import { useMemo } from "react";
import { useDeret } from "./data";
import { bebanKampus, kalibrasiPR, pvPerPR, type DeretJam, type ParamBeban } from "./model";

/** Turunan berat dari deret jam, dihitung sekali per parameter. */
export function useSistem(param: ParamBeban, ulang = 0) {
  const deret = useDeret(ulang);
  const dasar = useMemo(() => {
    if (deret.status !== "siap") return null;
    const pv1 = pvPerPR(deret.data);
    return { d: deret.data as DeretJam, pv1, PR: kalibrasiPR(pv1) };
  }, [deret]);
  const beban = useMemo(() => (dasar ? bebanKampus(dasar.d, param) : null), [dasar, param]);
  return { deret, dasar, beban };
}
