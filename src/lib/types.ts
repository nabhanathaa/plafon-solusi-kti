export type Rec = Record<string, string | number | null>;

export interface Ringkasan {
  dibuat: string;
  catatanRun: string;
  parameter: Record<string, number | string>;
  profil: { jam: number[]; pv_kW: number[]; beban_kuliah_kW: number[]; beban_libur_kW: number[] };
  monteCarlo: Record<string, { P90: number; P50: number; P10: number }>;
  mcTabel: Rec[];
  batas: { Strategi: string; "1%": number | null; "5%": number | null; "10%": number | null }[];
  milp: {
    Skenario: string;
    Strategi: string;
    Surplus_awal_MWh_th: number;
    Surplus_terserap_MWh_th: number;
    Masih_terbuang_MWh_th: number;
    "Penyerapan_%": number;
    Hemat_biaya_listrik_juta_Rp_th: number;
    Kapasitas_BESS_kWh: number;
  }[];
  radiasi: { tahun: number; H_rerata: number; H_sd: number; hujan_mm: number; suhu: number }[];
  tipeHari: { tipe_hari: string; jumlah_hari: number; persen: number }[];
  produksi: { tahun: number; Energi_MWh: number; Hasil_spesifik_kWh_kWp: number; Daya_maks_kW: number }[];
  tabel440: { gedung: string; puncak_kW: number; rerata_kW: number; FB: number; anomali: boolean; rerata_kW_bersih: number; fungsi: string }[];
  neraca: { indikator: string; nilai: number }[];
  surplusTipe: { tipe: string; surplus_MWh: number; pv_MWh: number; hari: number; surplus_per_hari_kWh: number; "porsi_surplus_%": number }[];
  dinding: Rec[];
  skalaBeban: {
    Faktor_skala_beban: number;
    Beban_rata2_kW: number;
    "CF_%": number;
    Surplus_MWh_th: number;
    Surplus_per_hari_libur_kWh: number;
    "Surplus_libur_%_dari_PV_harian": number;
  }[];
  spearman: { parameter: string; surplus_MWh_th: number }[];
  bobotIP: { variasi_bobot: string; spearman_vs_dasar: number; irisan_10_besar: number }[];
  ekonomi: { Skenario: string; E_kWh: number; I0_juta: number; NPV_juta: number; IRR_pct: number | null; LCOS_Rp_kWh: number; nilai_ketahanan_impas_juta_th: number }[];
  kurvaBess: Rec[];
  emisi: Rec[];
  tornado: { Parameter: string; NPV_bawah_juta: number; NPV_atas_juta: number; rentang: number }[];
  ramalan: { H: number; model: string; RMSE: number; MAE: number; MBE: number; SS: number }[];
  shap: [string, number][];
  validasiNasa: { r: number; MBE: number; RMSE: number; nasa: number; era5: number; hari: number };
  openMeteo: { korelasi: number; kelengkapan: number; pusatMassa: number; tengahHari: number };
}

export interface GedungProps {
  id: string;
  nama: string;
  tipe: string;
  luas_m2: number;
  tinggi: number | null;
  LST_med: number | null;
  NDVI_atap: number | null;
  J: number;
  B24: number;
  V: number | null;
  IP: number;
  peringkat: number;
  Gi_z: number;
  Gi_kelas: string;
}

export interface GedungGeoJSON {
  type: "FeatureCollection";
  features: { type: "Feature"; properties: GedungProps; geometry: { type: "Polygon" | "MultiPolygon"; coordinates: unknown } }[];
}

/** Status kejujuran setiap angka di aplikasi. */
export type Status = "data" | "model" | "asumsi" | "simulasi" | "langsung";
