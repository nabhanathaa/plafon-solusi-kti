import { Activity, Gauge, Layers, MapPinned, Maximize2, Scale } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { usePreferensi } from "@/lib/preferensi";
import { ChatBot } from "@/features/chat/ChatBot";
import { BottomNav } from "./BottomNav";
import { SideNav } from "./SideNav";
import { StatusBar } from "./StatusBar";
import { Mark } from "./Wordmark";

function useLebar(min: number) {
  const q = `(min-width: ${min}px)`;
  const [m, setM] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const f = () => setM(mq.matches);
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, [q]);
  return m;
}

function Fitur({ icon, judul, isi }: { icon: ReactNode; judul: string; isi: string }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-white/[0.05] p-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-white/10 text-[#5ee0a0]">{icon}</span>
        <div>
          <p className="text-[14px] font-semibold text-white">{judul}</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-white/60">{isi}</p>
        </div>
      </div>
    </div>
  );
}

/** Wadah aplikasi: layar penuh di ponsel/tablet; mode presentasi (bingkai ponsel) atau dasbor penuh di layar lebar. */
export function Shell({ children, overlay }: { children: ReactNode; overlay?: ReactNode }) {
  const { tampilan, atur } = usePreferensi();
  const lebar = useLebar(1100);

  if (!lebar) {
    return (
      <div className="@container relative flex h-dvh flex-col overflow-hidden bg-canvas">
        <main id="isi" className="scroll-area relative flex-1 overflow-y-auto">
          {children}
        </main>
        <BottomNav />
        <ChatBot />
        {overlay}
            <div id="lapisan-atas" className="pointer-events-none absolute inset-0 z-40 [&>*]:pointer-events-auto" />
      </div>
    );
  }

  if (tampilan === "penuh") {
    return (
      <div className="flex min-h-dvh bg-canvas">
        <SideNav />
        <div className="@container relative h-dvh min-w-0 flex-1">
          <main id="isi" className="scroll-area relative h-full overflow-y-auto">
            {children}
          </main>
          <ChatBot />
          {overlay}
            <div id="lapisan-atas" className="pointer-events-none absolute inset-0 z-40 [&>*]:pointer-events-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="shell-grid flex min-h-dvh items-center justify-center gap-10 overflow-hidden px-8 py-6 xl:gap-14">
      <aside className="hidden w-[340px] shrink-0 xl:block">
        <div className="flex items-center gap-2.5">
          <Mark />
          <span className="text-[15px] font-semibold tracking-[0.14em] text-white">PLAFON</span>
        </div>
        <h2 className="mt-6 text-[38px] leading-[1.05] font-semibold tracking-[-0.03em] text-white">
          Tahu batasnya
          <br />
          sebelum <span className="text-[#5ee0a0]">menambah panel.</span>
        </h2>
        <p className="mt-4 text-[14px] leading-relaxed text-white/65">
          Sistem pendukung keputusan untuk PLTS 1,51 MWp Universitas Tanjungpura. Ramalan radiasi, penjadwalan beban fleksibel, optimasi MILP, dan prioritas spasial gedung dalam satu aplikasi.
        </p>
        <div className="mt-6 space-y-3">
          <Fitur icon={<Gauge className="size-4" />} judul="Simulator plafon" isi="Geser kapasitas dan tingkat beban, lihat kapan surplus akhir pekan mulai terbuang. Dihitung ulang per jam untuk 26.304 jam data." />
          <Fitur icon={<MapPinned className="size-4" />} judul="Peta prioritas 226 gedung" isi="Indeks prioritas dari LST Landsat, volume bangunan, dan jarak ke PLTS, dengan klaster Gi* hot spot." />
        </div>
      </aside>

      <div className="relative shrink-0">
        <div className="relative h-[min(860px,calc(100dvh-48px))] w-[408px] rounded-[58px] border border-white/10 bg-[#0b0b0c] p-[11px] shadow-[0_40px_120px_-30px_rgb(0_0_0/0.8)]">
          <div className="@container relative flex h-full flex-col overflow-hidden rounded-[47px] bg-canvas">
            <StatusBar />
            <main id="isi" className="scroll-area relative flex-1 overflow-y-auto">
              {children}
            </main>
            <BottomNav />
        <ChatBot />
            {overlay}
            <div id="lapisan-atas" className="pointer-events-none absolute inset-0 z-40 [&>*]:pointer-events-auto" />
          </div>
        </div>
      </div>

      <aside className="hidden w-[320px] shrink-0 space-y-3 lg:block">
        <Fitur icon={<Layers className="size-4" />} judul="Tiga peran, satu sistem" isi="Pengelola energi, pimpinan, dan peneliti punya beranda masing-masing. Ganti peran lewat ikon profil." />
        <Fitur icon={<Activity className="size-4" />} judul="Ramalan langsung" isi="Radiasi 48 jam diambil dari Open-Meteo saat aplikasi dibuka, lalu diubah menjadi daya PLTS dan rencana penjadwalan." />
        <Fitur icon={<Scale className="size-4" />} judul="Angka apa adanya" isi="Setiap angka berlabel: data resmi, hasil model, asumsi, simulasi, atau ramalan langsung. Beban per jam adalah skenario, bukan meteran." />
        <button
          type="button"
          onClick={() => atur({ tampilan: "penuh" })}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/15 text-[13px] font-medium text-white/85 transition-colors hover:bg-white/5"
        >
          <Maximize2 className="size-4" /> Buka sebagai dasbor layar penuh
        </button>
        <p className="px-1 pt-1 text-[11.5px] leading-relaxed text-white/40">
          Prototipe untuk LKTI Nasional EcoVibes x SRE UNTAN 2026. Tampilan ini mengikuti ukuran ponsel; buka di ponsel untuk layar penuh.
        </p>
      </aside>
    </div>
  );
}
