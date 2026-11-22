import { Check, Monitor, Moon, Smartphone, Sun } from "lucide-react";
import { Page, Reveal } from "@/components/layout/Page";
import { TopBar } from "@/components/layout/TopBar";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { Segmented } from "@/components/ui/Segmented";
import { cn } from "@/components/ui/cn";
import { TIM } from "@/data/tim";
import { LABEL_PERAN, usePreferensi, type Peran, type Tema } from "@/lib/preferensi";

export default function AccountPage() {
  const { peran, tema, tampilan, atur } = usePreferensi();
  return (
    <>
      <TopBar title="Peran dan tampilan" subtitle="Beranda menyesuaikan peran yang dipilih" />
      <Page>
        <Reveal>
          <SectionTitle eyebrow="Masuk sebagai" title="Pilih peran" />
          <div role="radiogroup" aria-label="Peran pengguna" className="space-y-2">
            {(Object.keys(LABEL_PERAN) as Peran[]).map((p) => {
              const aktif = p === peran;
              return (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={aktif}
                  onClick={() => atur({ peran: p })}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-[var(--radius-card)] border p-4 text-left transition-colors",
                    aktif ? "border-ink bg-raised" : "border-line bg-raised hover:border-line-strong",
                  )}
                >
                  <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border", aktif ? "border-ink bg-ink text-canvas" : "border-line-strong")}>
                    {aktif && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <span>
                    <span className="block text-[14px] font-semibold text-ink">{LABEL_PERAN[p].judul}</span>
                    <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-2">{LABEL_PERAN[p].uraian}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Reveal>

        <Reveal className="mt-7">
          <SectionTitle eyebrow="Tampilan" title="Tema dan tata letak" />
          <Card className="space-y-4 p-4">
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-medium text-ink-2">
                {tema === "gelap" ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />} Tema
              </p>
              <Segmented<Tema>
                label="Tema warna"
                value={tema}
                onChange={(v) => atur({ tema: v })}
                options={[
                  { value: "terang", label: "Terang" },
                  { value: "gelap", label: "Gelap" },
                  { value: "sistem", label: "Ikuti sistem" },
                ]}
              />
            </div>
            <div className="hidden lg:block">
              <p className="mb-1.5 text-[12.5px] font-medium text-ink-2">Layar lebar</p>
              <div className="flex gap-2">
                <Button variant={tampilan === "bingkai" ? "primary" : "secondary"} onClick={() => atur({ tampilan: "bingkai" })}>
                  <Smartphone className="size-4" /> Mode presentasi
                </Button>
                <Button variant={tampilan === "penuh" ? "primary" : "secondary"} onClick={() => atur({ tampilan: "penuh" })}>
                  <Monitor className="size-4" /> Dasbor penuh
                </Button>
              </div>
            </div>
            <Button variant="ghost" onClick={() => atur({ sudahOrientasi: false })}>
              Tampilkan pengenalan lagi
            </Button>
          </Card>
        </Reveal>

        <Reveal className="mt-7">
          <Card className="p-4">
            <p className="text-[12px] text-ink-3">{TIM.lomba}</p>
            <p className="mt-1 text-[14px] font-semibold text-ink">{TIM.nama}</p>
            <p className="mt-0.5 text-[12.5px] text-ink-2">{TIM.anggota.join(" · ")}</p>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-3">
              Studi kasus PLTS ground-mounted 1,51 MWp Universitas Tanjungpura, Pontianak. Aplikasi ini prototipe penelitian; bukan sistem kendali resmi kampus.
            </p>
          </Card>
        </Reveal>
      </Page>
    </>
  );
}
