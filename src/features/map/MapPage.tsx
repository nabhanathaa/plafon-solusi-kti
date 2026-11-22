import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ChevronRight, Crosshair } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Page, Reveal } from "@/components/layout/Page";
import { TopBar } from "@/components/layout/TopBar";
import { Card, SectionTitle } from "@/components/ui/Card";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { Source } from "@/components/ui/Source";
import { ErrorState, Skeleton } from "@/components/ui/States";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useGedung } from "@/lib/data";
import { angka } from "@/lib/format";
import { LOKASI_PLTS } from "@/lib/openmeteo";
import { usePreferensi } from "@/lib/preferensi";
import type { GedungProps } from "@/lib/types";

type Lapisan = "ip" | "gi";
type Dasar = "peta" | "satelit";

// Ramp sekuensial satu hue (kuning ke merah bata), terang ke gelap = prioritas rendah ke tinggi
const RAMP = ["#ffe9b8", "#fbc45c", "#f08c2a", "#d4561a", "#962c0c"];
const GI: Record<string, { warna: string; label: string }> = {
  "hot spot": { warna: "#b2412c", label: "Hot spot (z > 1,96)" },
  "tidak bermakna": { warna: "#a19f97", label: "Tidak bermakna" },
  "cold spot": { warna: "#2f63a8", label: "Cold spot (z < −1,96)" },
};

const namaGedung = (p: GedungProps) => (p.nama ? p.nama.replace(/\s*\(OSM:.*\)$/, "") : `Gedung ${p.id}`);

function useTemaGelap() {
  const { tema } = usePreferensi();
  const [sistemGelap, setSG] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const f = () => setSG(mq.matches);
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  return tema === "gelap" || (tema === "sistem" && sistemGelap);
}

interface Statistik {
  mean: Record<"B24" | "V" | "LST_med" | "J", number>;
  sd: Record<"B24" | "V" | "LST_med" | "J", number>;
  batas: number[];
}

function hitungStatistik(fs: GedungProps[]): Statistik {
  const keys = ["B24", "V", "LST_med", "J"] as const;
  const mean = {} as Statistik["mean"];
  const sd = {} as Statistik["sd"];
  for (const k of keys) {
    const v = fs.map((f) => Number(f[k] ?? 0));
    const m = v.reduce((a, b) => a + b, 0) / v.length;
    mean[k] = m;
    sd[k] = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1)) || 1;
  }
  const ip = fs.map((f) => f.IP).sort((a, b) => a - b);
  const batas = [0.2, 0.4, 0.6, 0.8].map((q) => ip[Math.floor(q * (ip.length - 1))]);
  return { mean, sd, batas };
}

/** Batas peta dari persentil 10–90 pusat gedung ditambah titik PLTS, agar gedung terpencil tidak membuat peta terlalu jauh. */
function batasInti(gj: L.GeoJSON) {
  const lat: number[] = [];
  const lon: number[] = [];
  gj.eachLayer((l) => {
    const c = (l as L.Polygon).getBounds().getCenter();
    lat.push(c.lat);
    lon.push(c.lng);
  });
  lat.sort((a, b) => a - b);
  lon.sort((a, b) => a - b);
  const q = (a: number[], p: number) => a[Math.floor(p * (a.length - 1))];
  return L.latLngBounds([q(lat, 0.1), q(lon, 0.1)], [q(lat, 0.9), q(lon, 0.9)]).extend([LOKASI_PLTS.lat, LOKASI_PLTS.lon]);
}

function warnaIP(ip: number, batas: number[]) {
  let i = 0;
  while (i < batas.length && ip > batas[i]) i++;
  return RAMP[i];
}

function Detail({ g, s }: { g: GedungProps; s: Statistik }) {
  // bobot dasar notebook 0,25 untuk setiap komponen
  const z = (k: keyof Statistik["mean"]) => (0.25 * (Number(g[k] ?? 0) - s.mean[k])) / s.sd[k];
  const komponen = [
    { label: "Beban 24 jam (B24)", v: z("B24"), info: g.B24 ? "beroperasi 24 jam" : "jam kerja", status: "asumsi" as const },
    { label: "Volume bangunan (V)", v: z("V"), info: g.V ? `${angka(g.V, 0)} m³` : "–", status: "model" as const },
    { label: "Suhu permukaan atap (LST)", v: z("LST_med"), info: g.LST_med ? `${angka(g.LST_med, 1)} °C` : "–", status: "data" as const },
    { label: "Jarak ke PLTS (dikurangkan)", v: -z("J"), info: `${angka(g.J, 0)} m`, status: "model" as const },
  ];
  const maks = Math.max(0.5, ...komponen.map((c) => Math.abs(c.v)));
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[12px] text-ink-3">Peringkat</p>
          <p className="num text-[30px] leading-none text-ink">
            {g.peringkat}
            <span className="text-[13px] text-ink-3"> / 226</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-[12px] text-ink-3">Indeks prioritas</p>
          <p className="num text-[20px] text-accent">{angka(g.IP, 2)}</p>
        </div>
      </div>
      <p className="mt-4 mb-2 text-[12px] font-medium text-ink-2">Sumbangan tiap komponen (0,25 × skor z)</p>
      <ul className="space-y-2.5">
        {komponen.map((c) => (
          <li key={c.label}>
            <div className="flex items-baseline justify-between gap-2 text-[12px]">
              <span className="text-ink-2">{c.label}</span>
              <span className="num text-ink">{angka(c.v, 2)}</span>
            </div>
            <div className="relative mt-1 h-1.5 rounded-full bg-sunken">
              <span className="absolute top-[-2px] left-1/2 h-[10px] w-px bg-line-strong" />
              <span
                className="absolute top-0 h-full rounded-full"
                style={{
                  left: c.v >= 0 ? "50%" : `${50 - (Math.abs(c.v) / maks) * 50}%`,
                  width: `${(Math.abs(c.v) / maks) * 50}%`,
                  background: c.v >= 0 ? "var(--c-accent)" : "var(--c-load)",
                }}
              />
            </div>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="text-[10.5px] text-ink-3">{c.info}</span>
              <StatusBadge status={c.status} />
            </div>
          </li>
        ))}
      </ul>
      <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl bg-sunken p-3 text-[12px]">
        <dt className="text-ink-3">Luas atap</dt>
        <dd className="num text-right text-ink">{angka(g.luas_m2, 0)} m²</dd>
        <dt className="text-ink-3">Tinggi</dt>
        <dd className="num text-right text-ink">{g.tinggi ? `${angka(g.tinggi, 1)} m` : "–"}</dd>
        <dt className="text-ink-3">NDVI atap</dt>
        <dd className="num text-right text-ink">{g.NDVI_atap == null ? "–" : angka(g.NDVI_atap, 2)}</dd>
        <dt className="text-ink-3">Klaster Gi*</dt>
        <dd className="text-right text-ink">
          {g.Gi_kelas} <span className="num text-ink-3">(z {angka(g.Gi_z, 2)})</span>
        </dd>
      </dl>
      <p className="mt-3 text-[11px] leading-relaxed text-ink-3">
        IP = 0,25 × [z(B24) + z(V) + z(LST) − z(J)], dijumlahkan dari keempat batang di atas. B24 adalah aturan penulis dari tag OpenStreetMap (rumah sakit, TIK, server), bukan data operasional. Uji kepekaan bobot: Spearman 0,94–1,00 terhadap urutan dasar.
      </p>
    </div>
  );
}

export default function MapPage() {
  const [ulang, setUlang] = useState(0);
  const data = useGedung(ulang);
  const [lapisan, setLapisan] = useState<Lapisan>("ip");
  const [pilih, setPilih] = useState<GedungProps | null>(null);
  const [dasar, setDasar] = useState<Dasar>("peta");
  const gelap = useTemaGelap();
  const elRef = useRef<HTMLDivElement>(null);
  const petaRef = useRef<L.Map | null>(null);
  const lapRef = useRef<L.GeoJSON | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);

  const fitur = useMemo(() => (data.status === "siap" ? data.data.features.map((f) => f.properties) : []), [data]);
  const stat = useMemo(() => (fitur.length ? hitungStatistik(fitur) : null), [fitur]);
  const top = useMemo(() => [...fitur].sort((a, b) => a.peringkat - b.peringkat).slice(0, 10), [fitur]);

  // inisialisasi peta sekali
  useEffect(() => {
    if (!elRef.current || petaRef.current) return;
    const m = L.map(elRef.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, preferCanvas: false }).setView([LOKASI_PLTS.lat + 0.0035, LOKASI_PLTS.lon + 0.0005], 16);
    m.zoomControl.setPosition("topright");
    m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    m.createPane("plts").style.zIndex = "650";
    L.circleMarker([LOKASI_PLTS.lat, LOKASI_PLTS.lon], { pane: "plts", radius: 9, color: "#ffffff", weight: 2.5, fillColor: "#1d1f23", fillOpacity: 1 })
      .bindTooltip("PLTS ground-mounted 1,51 MWp", { className: "plafon-tip", direction: "top", offset: [0, -8], permanent: false })
      .addTo(m);
    petaRef.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(elRef.current);
    return () => {
      ro.disconnect();
      m.remove();
      petaRef.current = null;
    };
  }, []);

  // ubin dasar: OpenStreetMap (peta) atau Esri World Imagery (satelit); keduanya tanpa API key
  useEffect(() => {
    const m = petaRef.current;
    if (!m) return;
    tileRef.current?.remove();
    tileRef.current =
      dasar === "satelit"
        ? L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
            maxZoom: 19,
            attribution: "Tiles &copy; Esri, Maxar, Earthstar Geographics",
          })
        : L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            className: gelap ? "tile-gelap" : "",
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          });
    tileRef.current.addTo(m).bringToBack();
  }, [gelap, dasar]);

  // poligon gedung
  useEffect(() => {
    const m = petaRef.current;
    if (!m || data.status !== "siap" || !stat) return;
    lapRef.current?.remove();
    const gj = L.geoJSON(data.data as unknown as GeoJSON.FeatureCollection, {
      style: (f) => {
        const p = f?.properties as GedungProps;
        const fill = lapisan === "ip" ? warnaIP(p.IP, stat.batas) : (GI[p.Gi_kelas]?.warna ?? "#a19f97");
        return { color: gelap && dasar === "peta" ? "#0f1012" : "#ffffff", weight: 1, fillColor: fill, fillOpacity: lapisan === "gi" && p.Gi_kelas === "tidak bermakna" ? 0.45 : 0.9 };
      },
      onEachFeature: (f, layer) => {
        const p = f.properties as GedungProps;
        layer.bindTooltip(`${namaGedung(p)} · peringkat ${p.peringkat}`, { className: "plafon-tip", sticky: true, direction: "top" });
        layer.on({
          click: () => setPilih(p),
          mouseover: (e) => (e.target as L.Path).setStyle({ weight: 2.5, color: gelap ? "#efeee9" : "#17181b" }),
          mouseout: (e) => gj.resetStyle(e.target as L.Path),
        });
      },
    }).addTo(m);
    if (!lapRef.current) m.fitBounds(batasInti(gj), { padding: [12, 12] });
    lapRef.current = gj;
  }, [data, lapisan, stat, gelap, dasar]);

  const terbangKe = (p: GedungProps) => {
    const m = petaRef.current;
    const lyr = lapRef.current?.getLayers().find((l) => ((l as L.Polygon).feature as GeoJSON.Feature | undefined)?.properties?.id === p.id) as L.Polygon | undefined;
    if (m && lyr) m.flyToBounds(lyr.getBounds(), { maxZoom: 18, duration: 0.6 });
    setPilih(p);
  };

  return (
    <>
      <TopBar title="Peta prioritas" subtitle="226 gedung ≥ 200 m² di kampus UNTAN" />
      <Page wide>
        <div className="grid gap-5 @4xl:grid-cols-[1fr_340px]">
          <Reveal>
            <div className="mb-3 flex items-center justify-between gap-2">
              <Segmented
                label="Lapisan peta"
                value={lapisan}
                onChange={setLapisan}
                options={[
                  { value: "ip", label: "Indeks prioritas" },
                  { value: "gi", label: "Klaster Gi*" },
                ]}
              />
              <button
                type="button"
                aria-label="Tampilkan seluruh kampus"
                onClick={() => {
                  const m = petaRef.current;
                  const gj = lapRef.current;
                  if (m && gj) m.flyToBounds(batasInti(gj), { padding: [12, 12], duration: 0.6 });
                }}
                className="grid size-9 place-items-center rounded-xl border border-line bg-raised text-ink-2 hover:text-ink"
              >
                <Crosshair className="size-4" />
              </button>
            </div>
            <Card className="relative isolate overflow-hidden">
              <div ref={elRef} className="h-[400px] w-full @4xl:h-[560px]" role="application" aria-label="Peta gedung kampus UNTAN dan lokasi PLTS" />
              <div className="absolute top-3 left-3 z-[500]">
                <Segmented size="sm" label="Peta dasar" value={dasar} onChange={setDasar} className="bg-raised/95 backdrop-blur-sm" options={[{ value: "peta", label: "Peta" }, { value: "satelit", label: "Satelit" }]} />
              </div>
              {data.status === "memuat" && (
                <div className="absolute inset-0 z-[500] grid place-items-center bg-surface/60">
                  <Skeleton className="h-10 w-40" />
                </div>
              )}
              {data.status === "galat" && (
                <div className="absolute inset-x-3 top-3 z-[500]">
                  <ErrorState detail={data.pesan} onRetry={() => setUlang((x) => x + 1)} />
                </div>
              )}
              <div className="absolute bottom-3 left-3 z-[500] rounded-xl border border-line bg-raised/95 px-3 py-2 text-[10.5px] text-ink-2 backdrop-blur-sm">
                {lapisan === "ip" ? (
                  <>
                    <p className="mb-1 font-medium text-ink">Indeks prioritas (kuintil)</p>
                    <div className="flex items-center gap-1.5">
                      <span>rendah</span>
                      {RAMP.map((c) => (
                        <span key={c} className="h-2.5 w-4 rounded-[3px]" style={{ background: c }} />
                      ))}
                      <span>tinggi</span>
                    </div>
                  </>
                ) : (
                  <ul className="space-y-0.5">
                    {Object.values(GI).map((g) => (
                      <li key={g.label} className="flex items-center gap-1.5">
                        <span className="size-2.5 rounded-[3px]" style={{ background: g.warna }} />
                        {g.label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>
            <Source>
              Peta dasar: OpenStreetMap atau citra satelit Esri (keduanya tanpa API key). Jejak gedung: Google Open Buildings v3 dan OpenStreetMap. LST median Landsat 8/9 2023–2025, NDVI Sentinel-2, tinggi dari Open Buildings 2.5D. Moran&apos;s I indeks prioritas 0,456 (p = 0,001): gedung prioritas mengelompok. Ketuk gedung untuk rinciannya.
            </Source>
          </Reveal>

          <Reveal delay={0.05}>
            <SectionTitle eyebrow="Calon lokasi Micro-BESS dan beban fleksibel" title="10 gedung teratas" />
            <Card className="divide-y divide-line">
              {top.length === 0
                ? Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="m-3 h-9" />)
                : top.map((g) => (
                    <button key={g.id} type="button" onClick={() => terbangKe(g)} className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-sunken/70">
                      <span className="num w-5 text-[12px] text-ink-3">{g.peringkat}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] text-ink">{namaGedung(g)}</span>
                        <span className="block text-[11px] text-ink-3">
                          {angka(g.luas_m2, 0)} m² · {g.B24 ? "24 jam" : "jam kerja"} · {angka(g.J, 0)} m dari PLTS
                        </span>
                      </span>
                      <span className="num text-[12.5px] text-accent">{angka(g.IP, 2)}</span>
                      <ChevronRight className="size-4 text-ink-3" />
                    </button>
                  ))}
            </Card>
            <p className="mt-2 text-[11px] leading-relaxed text-ink-3">
              Peringkat 1 (RS UNTAN) dipengaruhi aturan B24 yang ditetapkan penulis. Keputusan lapangan tetap memerlukan survei struktur atap dan panel listrik.
            </p>
          </Reveal>
        </div>
      </Page>
      <Sheet open={!!pilih} onClose={() => setPilih(null)} title={pilih ? namaGedung(pilih) : ""}>
        {pilih && stat && <Detail g={pilih} s={stat} />}
      </Sheet>
    </>
  );
}
