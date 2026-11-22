"""
Perbarui data aplikasi PLAFON dari hasil notebook.

Jalankan SETELAH notebook SPATIO-BESS_Analisis_Lengkap.ipynb selesai dijalankan:

    python scripts/ekspor_data.py "D:\\LKTI ECO VIBES\\Fase2"

Skrip membaca folder hasil/ (tabel CSV, ringkasan_aplikasi.json, prioritas_gedung.geojson)
lalu menulis public/data/ringkasan.json dan public/data/gedung.geojson.
public/data/deret_jam.json (cuaca per jam 2023–2025 dan tipe hari) tidak diubah.

Dua angka di bawah (validasi NASA POWER dan Open-Meteo) diambil dari keluaran teks notebook,
karena notebook belum menyimpannya ke tabel. Perbarui bila Anda menjalankan ulang dengan data baru.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

VALIDASI_NASA = dict(r=0.687, MBE=-0.332, RMSE=0.938, nasa=5.10, era5=4.77, hari=1096)
OPEN_METEO = dict(korelasi=0.942, kelengkapan=100.0, pusatMassa=11.33, tengahHari=11.43)

base = Path(sys.argv[1] if len(sys.argv) > 1 else r"D:\LKTI ECO VIBES\Fase2")
H = base / "hasil"
T = H / "tabel"
OUT = Path(__file__).resolve().parent.parent / "public" / "data"


def rec(nama):
    df = pd.read_csv(T / f"{nama}.csv", encoding="utf-8-sig")
    return json.loads(df.to_json(orient="records", force_ascii=False))


A = json.load(open(H / "ringkasan_aplikasi.json", encoding="utf-8"))
ganti = {"Tanpa SPATIO-BESS": "Tanpa pengelolaan"}
batas = [{**r, "Strategi": ganti.get(r["Strategi"], r["Strategi"])} for r in rec("T19_batas_kapasitas_PLTS")]
milp = [{**r, "Strategi": r["Strategi"].replace("tanpa SPATIO-BESS", "tanpa pengelolaan")} for r in rec("T15_hasil_MILP")]

t13 = pd.read_csv(T / "T13_kinerja_peramalan_2025.csv", encoding="utf-8-sig")
t13 = t13[t13.model != "Persistensi cerdas"]
t13["model"] = t13.model.str.replace("XGBoost +ramalan Open-Meteo", "XGBoost + Open-Meteo", regex=False)
ramalan = [dict(H=int(r.H), model=r.model, RMSE=float(r.RMSE), MAE=float(r.MAE), MBE=float(r.MBE), SS=float(r.SS_vs_persistensi)) for r in t13.itertuples()]
shap = pd.read_csv(T / "T14_SHAP_kepentingan_fitur.csv", encoding="utf-8-sig").head(8)

out = dict(
    dibuat=pd.Timestamp.now().strftime("%Y-%m-%d"),
    catatanRun="Diekspor dari hasil notebook lokal.",
    parameter=A["parameter"],
    profil=A["profil_harian"],
    monteCarlo=A["monte_carlo"],
    mcTabel=rec("T08_monte_carlo_P50_P90"),
    batas=batas,
    milp=milp,
    radiasi=rec("T01_radiasi_tahunan"),
    tipeHari=rec("T02_tipe_hari"),
    produksi=rec("T04_produksi_PLTS_tahunan"),
    tabel440=rec("T05_tabel_4_40_bersih"),
    neraca=rec("T06_neraca_dasar"),
    surplusTipe=rec("T07_surplus_per_tipe_hari"),
    dinding=rec("T07b_dinding_akhir_pekan"),
    skalaBeban=rec("T07c_kepekaan_tingkat_beban"),
    spearman=rec("T09_sensitivitas_spearman"),
    bobotIP=rec("T10_sensitivitas_bobot_IP"),
    ekonomi=rec("T17_ekonomi_BESS"),
    kurvaBess=rec("T16_kurva_ukuran_BESS"),
    emisi=rec("T18_emisi_CO2"),
    tornado=rec("T20_tornado_NPV_BESS_1MWh"),
    ramalan=ramalan,
    shap=[[r.fitur, round(float(r.mean_abs_SHAP), 1)] for r in shap.itertuples()],
    validasiNasa=VALIDASI_NASA,
    openMeteo=OPEN_METEO,
)
OUT.mkdir(parents=True, exist_ok=True)
teks = json.dumps(out, ensure_ascii=False, separators=(",", ":")).replace("NaN", "null")
(OUT / "ringkasan.json").write_text(teks, encoding="utf-8")

# Gedung: geometri dari prioritas_gedung.geojson, atribut dari T12
g = json.load(open(H / "prioritas_gedung.geojson", encoding="utf-8"))
t12 = pd.read_csv(T / "T12_prioritas_semua_kandidat.csv", encoding="utf-8-sig").set_index("id_gedung")
kolom = ["nama", "tipe", "luas_m2", "tinggi", "LST_med", "NDVI_atap", "J", "B24", "V", "IP", "peringkat", "Gi_z", "Gi_kelas"]


def bulat(c):
    if isinstance(c[0], (int, float)):
        return [round(c[0], 6), round(c[1], 6)]
    return [bulat(x) for x in c]


fitur = []
for f in g["features"]:
    i = f["properties"]["id_gedung"]
    r = t12.loc[i]
    p = {"id": i}
    for k in kolom:
        v = r[k]
        if isinstance(v, (float, np.floating)):
            v = None if v != v else round(float(v), 3)
        elif isinstance(v, np.integer):
            v = int(v)
        if k == "nama" and v is None:
            v = ""
        p[k] = v
    fitur.append({"type": "Feature", "properties": p, "geometry": {"type": f["geometry"]["type"], "coordinates": bulat(f["geometry"]["coordinates"])}})
teks = json.dumps({"type": "FeatureCollection", "features": fitur}, ensure_ascii=False, separators=(",", ":")).replace("NaN", "null")
(OUT / "gedung.geojson").write_text(teks, encoding="utf-8")
print("Selesai:", OUT / "ringkasan.json", "dan", OUT / "gedung.geojson")
