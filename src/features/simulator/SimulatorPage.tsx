import { AlertTriangle, CheckCircle2, RotateCcw } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { CurveChart } from "@/components/charts/CurveChart";
import { Page, Reveal } from "@/components/layout/Page";
import { TopBar } from "@/components/layout/TopBar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Legend } from "@/components/ui/Legend";
import { Segmented } from "@/components/ui/Segmented";
import { Slider } from "@/components/ui/Slider";
import { Source } from "@/components/ui/Source";
import { ErrorState, LoadingBlock } from "@/components/ui/States";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Switch } from "@/components/ui/Switch";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { cn } from "@/components/ui/cn";
import { useRingkasan } from "@/lib/data";
import { angka } from "@/lib/format";
import { batasDari, KONSTANTA, kurvaBatas, PARAM_DASAR, simulasi, type ParamBeban } from "@/lib/model";
import { useSistem } from "@/lib/sistem";
import { GerbangPanel, type KalibrasiAktif } from "./GerbangPanel";

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

interface Kendali {
  mwp: number;
  skala: number;
  rhoWe: number;
  fleks: boolean;
  bess: "0" | "1000" | "2000";
  theta: "1" | "5" | "10";
}
const AWAL: Kendali = { mwp: 2.2, skala: 1, rhoWe: PARAM_DASAR.rhoWe, fleks: true, bess: "0", theta: "5" };

function BatasAngka({ label, value, sub, tone }: { label: string; value: number | null; sub: string; tone: "muted" | "strong" }) {
  return (
    <div className={cn("rounded-2xl p-3.5", tone === "strong" ? "bg-brand text-brand-ink" : "border border-line bg-raised")}>
      <p className={cn("text-[11.5px]", tone === "strong" ? "opacity-70" : "text-ink-3")}>{label}</p>
      <p className="mt-2 text-[30px] leading-none font-medium tracking-[-0.03em]">
        {value == null ? <span className="text-[16px]">sudah terlampaui</span> : <AnimatedNumber className="num" value={value} decimals={2} />}
        {value != null && <span className={cn("ml-1 text-[12px] font-normal", tone === "strong" ? "opacity-60" : "text-ink-3")}>MWp</span>}
      </p>
      <p className={cn("mt-2 text-[11px] leading-snug", tone === "strong" ? "opacity-65" : "text-ink-3")}>{sub}</p>
    </div>
  );
}

function Hasil({ label, value, unit, decimals = 0, note }: { label: string; value: number; unit: string; decimals?: number; note?: string }) {
  return (
    <div className="min-w-0 bg-raised px-3.5 py-3">
      <p className="text-[11.5px] text-ink-3">{label}</p>
      <p className="num mt-1 text-[17px] text-ink">
        <AnimatedNumber value={value} decimals={decimals} />
        <span className="ml-1 text-[11px] text-ink-3">{unit}</span>
      </p>
      {note && <p className="mt-0.5 truncate text-[10.5px] text-ink-3">{note}</p>}
    </div>
  );
}

export default function SimulatorPage() {
  const [k, setK] = useState<Kendali>(AWAL);
  const [kal, setKal] = useState<KalibrasiAktif | null>(null);
  const atur = (p: Partial<Kendali>) => setK((x) => ({ ...x, ...p }));
  const kd = useDeferredValue(k);
  const param: ParamBeban = useMemo(() => ({ ...PARAM_DASAR, skala: kd.skala, rhoWe: kd.rhoWe }), [kd.skala, kd.rhoWe]);
  const { dasar, beban, deret } = useSistem(param);
  const nb = useRingkasan();
  const st = useMemo(() => ({ fleksibel: kd.fleks, bessKWh: Number(kd.bess) }), [kd.fleks, kd.bess]);
  const theta = Number(kd.theta);

  const kurva = useMemo(() => (dasar && beban ? kurvaBatas(dasar.d, dasar.pv1, beban, dasar.PR.mid, st) : []), [dasar, beban, st]);
  const hasil = useMemo(() => (dasar && beban ? simulasi(dasar.d, dasar.pv1, beban, dasar.PR.mid, kd.mwp, st) : null), [dasar, beban, kd.mwp, st]);
  const bTanpa = useMemo(() => batasDari(kurva, theta, "cfTanpa"), [kurva, theta]);
  const bStrat = useMemo(() => batasDari(kurva, theta, "cfStrategi"), [kurva, theta]);
  const menunggu = k !== kd;
  const adaStrategi = st.fleksibel || st.bessKWh > 0;
  const namaStrategi = [st.fleksibel && "L2+L4", st.bessKWh > 0 && `BESS ${st.bessKWh / 1000} MWh`].filter(Boolean).join(" + ") || "Tanpa pengelolaan";
  const terserap = hasil ? Math.max(0, hasil.surplusMWh - hasil.sisaMWh) : 0;
  const cfAkhir = hasil ? (adaStrategi ? hasil.cf : hasil.cf0) : 0;
  const aman = cfAkhir <= theta;
  const bebanRata = (KONSTANTA.L_akad + KONSTANTA.L_rs) * KONSTANTA.gDasar * k.skala;
  const terapkanKalibrasi = (x: KalibrasiAktif | null) => {
    setKal(x);
    if (x) {
      const jepit = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
      atur({ skala: Math.round(jepit(x.hasil.skala, 0.3, 1.5) * 100) / 100, rhoWe: jepit(x.hasil.rhoWe, 0.35, 0.75), fleks: true });
    } else atur({ skala: AWAL.skala, rhoWe: AWAL.rhoWe });
  };

  return (
    <>
      <TopBar title="Simulator plafon" subtitle="Seberapa besar PLTS UNTAN boleh tumbuh?" />
      <Page wide>
        <div className="grid gap-5 @4xl:grid-cols-[340px_1fr] @4xl:items-start">
          {/* Kendali */}
          <Reveal className="@4xl:sticky @4xl:top-20">
            <Card className="space-y-5 p-4">
              <Slider
                label="Kapasitas PLTS"
                value={k.mwp}
                min={1}
                max={4.6}
                step={0.01}
                onChange={(v) => atur({ mwp: v })}
                unit=" MWp"
                marks={[
                  { value: 1.51, label: "sekarang" },
                  { value: 3.02, label: "2×" },
                ]}
              />
              <Slider
                label="Skala beban kampus"
                value={k.skala}
                min={0.3}
                max={1.5}
                step={0.05}
                onChange={(v) => atur({ skala: v })}
                unit="×"
                hint={<>Rata-rata {angka(bebanRata, 0)} kW. Nilai 1 = Tabel 4.40 × pertumbuhan 1,21. Konsumsi tahunan UNTAN belum dipublikasikan, jadi ini skenario.</>}
              />
              <Slider
                label="Beban hari libur terhadap hari kuliah"
                value={k.rhoWe}
                min={0.35}
                max={0.75}
                step={0.01}
                onChange={(v) => atur({ rhoWe: v })}
                decimals={2}
                hint="Rentang literatur 0,46–0,57 (Sufriady dkk., 2025)."
              />
              <div className="space-y-4 border-t border-line pt-4">
                <Switch checked={k.fleks} onChange={(v) => atur({ fleks: v })} label="Beban fleksibel (L2+L4)" hint="Pompa, IPAL, RO, EV 330 kWh/hari dan pre-cooling 400 kWh/hari." />
                <div>
                  <p className="mb-1.5 text-[12.5px] font-medium text-ink-2">Micro-BESS</p>
                  <Segmented
                    label="Kapasitas baterai"
                    value={k.bess}
                    onChange={(v) => atur({ bess: v })}
                    options={[
                      { value: "0", label: "Tanpa" },
                      { value: "1000", label: "1 MWh" },
                      { value: "2000", label: "2 MWh" },
                    ]}
                  />
                </div>
                <div>
                  <p className="mb-1.5 text-[12.5px] font-medium text-ink-2">Batas surplus terbuang (θ)</p>
                  <Segmented
                    label="Ambang fraksi surplus"
                    value={k.theta}
                    onChange={(v) => atur({ theta: v })}
                    options={[
                      { value: "1", label: "1%" },
                      { value: "5", label: "5%" },
                      { value: "10", label: "10%" },
                    ]}
                  />
                </div>
              </div>
              <Button variant="ghost" className="w-full" onClick={() => { setK(AWAL); setKal(null); }}>
                <RotateCcw className="size-3.5" /> Kembalikan skenario dasar
              </Button>
            </Card>
          </Reveal>

          {/* Hasil */}
          <div className={cn("min-w-0 space-y-5 transition-opacity duration-200", menunggu && "opacity-70")} aria-busy={menunggu}>
            {deret.status === "galat" ? (
              <ErrorState detail={deret.status === "galat" ? deret.pesan : undefined} />
            ) : !hasil ? (
              <LoadingBlock rows={3} label="Memuat 26.304 jam data" />
            ) : (
              <>
                <Reveal>
                  <div className="grid grid-cols-2 gap-2.5">
                    <BatasAngka label="Batas tanpa pengelolaan" value={bTanpa} sub={`Kapasitas terbesar dengan surplus terbuang ≤ ${theta}% produksi`} tone="muted" />
                    <BatasAngka label={`Batas dengan ${namaStrategi}`} value={adaStrategi ? bStrat : bTanpa} sub={adaStrategi && bStrat && bTanpa ? `Naik ${angka(bStrat - bTanpa, 2)} MWp berkat pengelolaan` : "Aktifkan strategi untuk menaikkan plafon"} tone="strong" />
                  </div>
                  <div
                    className={cn("mt-2.5 flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-[12.5px]", aman ? "border-good/30 bg-good/6" : "border-bad/30 bg-bad/6")}
                    role="status"
                    aria-live="polite"
                  >
                    {aman ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-good" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0 text-bad" />}
                    <p className="text-ink-2">
                      <span className="font-medium text-ink">{aman ? "Masih di bawah plafon. " : "Melewati plafon. "}</span>
                      Pada {angka(k.mwp, 2)} MWp, {angka(cfAkhir, 1)}% produksi PLTS masih terbuang atau diekspor tanpa nilai bagi kampus
                      {adaStrategi ? ` setelah ${namaStrategi}` : ""}.
                    </p>
                  </div>
                </Reveal>

                <Reveal>
                  {dasar && (
                    <GerbangPanel
                      d={dasar.d}
                      fleks={st.fleksibel}
                      theta={theta as 1 | 5 | 10}
                      terserapMWh={hasil.terserapFleksMWh}
                      batasTengah={st.fleksibel ? bStrat : bTanpa}
                      kalibrasi={kal}
                      onKalibrasi={terapkanKalibrasi}
                    />
                  )}
                </Reveal>

                <Reveal>
                  <Card className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[13.5px] font-semibold text-ink">Dinding akhir pekan</p>
                      <StatusBadge status="simulasi" />
                    </div>
                    <p className="mt-0.5 text-[12px] text-ink-3">Fraksi produksi yang terbuang (CF) terhadap kapasitas PLTS</p>
                    <div className="mt-3">
                      <CurveChart data={kurva} theta={theta} current={k.mwp} batasTanpa={bTanpa} batasStrategi={adaStrategi ? bStrat : null} labelStrategi={namaStrategi} />
                    </div>
                    <div className="mt-1">
                      <Legend
                        items={[
                          { label: "Tanpa pengelolaan", color: "var(--c-ink-3)", kind: "dash" },
                          { label: namaStrategi, color: "var(--c-surplus)" },
                          { label: "Ambang θ", color: "var(--c-bad)", kind: "dash" },
                        ]}
                      />
                    </div>
                  </Card>
                </Reveal>

                <Reveal>
                  <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line @2xl:grid-cols-4">
                    <Hasil label="Produksi PLTS" value={hasil.pvMWh} unit="MWh/th" note={`${angka(hasil.porsiPV, 1)}% dari beban`} />
                    <Hasil label="Surplus tanpa pengelolaan" value={hasil.surplusMWh} unit="MWh/th" decimals={hasil.surplusMWh < 100 ? 1 : 0} note={`CF ${angka(hasil.cf0, 1)}%`} />
                    <Hasil label="Terserap strategi" value={terserap} unit="MWh/th" decimals={terserap < 100 ? 1 : 0} note={adaStrategi ? namaStrategi : "strategi nonaktif"} />
                    <Hasil label="Masih terbuang" value={adaStrategi ? hasil.sisaMWh : hasil.surplusMWh} unit="MWh/th" decimals={1} note={`CF ${angka(cfAkhir, 1)}%`} />
                    <Hasil label="Hari dengan surplus" value={hasil.hariSurplus} unit="hari/th" note={`${angka(hasil.porsiLibur, 0)}% surplus di hari libur`} />
                    <Hasil label="Surplus maksimum" value={hasil.surplusMaksKW} unit="kW" />
                    <Hasil label="CO₂ dihindari, rezim A" value={terserap * KONSTANTA.efKhatulistiwa} unit="t/th" note="FE 1,63 t/MWh; rezim B = 0" />
                    <Hasil label="Penghematan kasar" value={(terserap * 1000 * KONSTANTA.tarifLWBP) / 1e6} unit="juta Rp/th" decimals={1} note="× tarif LWBP Rp735/kWh" />
                  </div>
                  <Source>
                    Rezim A: surplus dibuang atau dibatasi (zero-export), sehingga yang terserap benar-benar mengganti listrik PLN. Rezim B: surplus sudah diekspor ke jaringan, sehingga emisi total tidak berubah, hanya nilai ekonominya berpindah ke kampus. Faktor emisi: Kepmen ESDM 163.K/HK.02/MEM.S/2021.
                  </Source>
                </Reveal>

                <Reveal>
                  <Card className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13.5px] font-semibold text-ink">Surplus per bulan</p>
                      <span className="text-[11px] text-ink-3">rata-rata 2023–2025</span>
                    </div>
                    <div className="mt-3">
                      <BarChart
                        ariaLabel="Surplus bulanan tanpa pengelolaan dan yang masih terbuang"
                        labels={BULAN}
                        values={hasil.bulanan}
                        overlay={adaStrategi ? { values: hasil.bulananSisa, label: "Masih terbuang", color: "var(--c-ink-3)" } : undefined}
                        color="var(--c-surplus)"
                        label="Surplus"
                        unit="MWh"
                      />
                    </div>
                    <Legend items={[{ label: "Surplus tanpa pengelolaan", color: "var(--c-surplus)", kind: "area" }, ...(adaStrategi ? [{ label: "Masih terbuang", color: "var(--c-ink-3)", kind: "area" as const }] : [])]} />
                  </Card>
                </Reveal>

                <Reveal>
                  <Card className="p-4">
                    <p className="text-[13.5px] font-semibold text-ink">Bandingkan dengan notebook (P90)</p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-ink-3">
                      Simulator ini menghitung satu skenario. Notebook menghitung 300 kombinasi parameter dan mengambil persentil ke-90, sehingga batasnya lebih ketat.
                    </p>
                    {nb.status === "siap" && (
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[300px] text-[12px]">
                          <caption className="sr-only">Batas kapasitas PLTS hasil notebook, CF P90</caption>
                          <thead>
                            <tr className="border-b border-line text-left text-ink-3">
                              <th className="py-1.5 font-medium">Strategi</th>
                              <th className="py-1.5 text-right font-medium">θ 1%</th>
                              <th className="py-1.5 text-right font-medium">θ 5%</th>
                              <th className="py-1.5 text-right font-medium">θ 10%</th>
                            </tr>
                          </thead>
                          <tbody>
                            {nb.data.batas.map((b) => (
                              <tr key={b.Strategi} className="border-b border-line/70 last:border-0">
                                <td className="py-1.5 text-ink-2">{b.Strategi}</td>
                                {(["1%", "5%", "10%"] as const).map((t) => (
                                  <td key={t} className="num py-1.5 text-right text-ink">
                                    {b[t] == null ? "–" : angka(b[t], 2)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        <p className="mt-1.5 text-[10.5px] text-ink-3">Tanda – berarti batas sudah terlampaui pada 1,51 MWp. Satuan MWp.</p>
                      </div>
                    )}
                  </Card>
                </Reveal>
              </>
            )}
          </div>
        </div>
      </Page>
    </>
  );
}
