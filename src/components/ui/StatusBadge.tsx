import type { Status } from "@/lib/types";
import { cn } from "./cn";

export const INFO_STATUS: Record<Status, { label: string; arti: string; kelas: string }> = {
  data: { label: "Data resmi", arti: "Angka dari dokumen, jurnal, atau data terukur yang sumbernya disebut.", kelas: "text-good border-good/35 bg-good/8" },
  model: { label: "Hasil model", arti: "Dihitung dari data dengan model di notebook. Bergantung pada asumsi beban.", kelas: "text-load border-load/35 bg-load/8" },
  asumsi: { label: "Asumsi", arti: "Nilai rekayasa atau skenario yang belum diukur di UNTAN.", kelas: "text-warn border-warn/40 bg-warn/8" },
  simulasi: { label: "Simulasi", arti: "Hasil simulasi skenario (Monte Carlo, serakah, atau MILP), bukan pengukuran.", kelas: "text-ink-2 border-line-strong bg-sunken" },
  langsung: { label: "Ramalan langsung", arti: "Diambil saat ini dari API Open-Meteo, lalu dikonversi dengan model PLTS.", kelas: "text-surplus border-surplus/35 bg-surplus/8" },
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const s = INFO_STATUS[status];
  return (
    <span
      title={s.arti}
      className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-[2px] text-[10.5px] leading-4 font-medium whitespace-nowrap", s.kelas, className)}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current opacity-80" />
      {s.label}
    </span>
  );
}
