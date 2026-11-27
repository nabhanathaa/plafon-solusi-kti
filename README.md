# PLAFON

**Sistem Pendukung Keputusan Batas Ekspansi PLTS Kampus Berbasis Penyerapan Surplus Energi, Ramalan Radiasi Surya, Optimasi MILP, dan Prioritas Spasial Gedung.** Studi kasus PLTS ground-mounted 1,51 MWp Universitas Tanjungpura.

Aplikasi web (React + Vite + TypeScript + Tailwind CSS + Framer Motion + React Router), dideploy otomatis ke GitHub Pages lewat GitHub Actions.

## Fitur

| Halaman | Isi | Sumber angka |
|---|---|---|
| Beranda | Ramalan PLTS hari ini (Open-Meteo langsung), angka kunci, putar ulang 1.096 hari arsip 2023–2025 | Open-Meteo, ERA5-Land, model notebook |
| Ramalan | Ramalan 48 jam, rencana penjadwalan beban fleksibel (L2/L4), kinerja model XGBoost/LSTM | Open-Meteo, T13 |
| Plafon (tombol tengah) | Simulator batas kapasitas: geser MWp, skala beban, ρ libur, beban fleksibel, BESS, θ. Dihitung ulang per jam untuk 26.304 jam di peramban. Protokol tiga gerbang (kelola, ukur, tambah) dan unggah CSV meter per jam untuk mengkalibrasi skala beban dan rasio libur, lalu menghitung batas aman (P90, interpolasi Tabel 4.11) dan batas tengah | Porting sel 10.1 notebook, diuji terhadap notebook; kalibrasi diuji dengan `npm run test:kal` |
| Peta | 226 gedung, indeks prioritas dan klaster Gi*, rincian komponen tiap gedung, 10 besar | T12, prioritas_gedung.geojson |
| Analitik | Surplus, ekonomi BESS (MILP, LCOS, tornado), karbon dua rezim, data dan validasi | T01–T20 |
| Metode | Label kejujuran, delapan tahap, keterbatasan, pustaka | Naskah |

Setiap angka diberi label: **Data resmi**, **Hasil model**, **Asumsi**, **Simulasi**, atau **Ramalan langsung**.

## Struktur folder

```
plafon-solusi-kti/
├─ .github/workflows/deploy.yml   CI/CD: cek tipe, uji simulasi, build, deploy Pages
├─ public/
│  ├─ data/                       deret_jam.json, ringkasan.json, gedung.geojson
│  └─ favicon.svg
├─ scripts/
│  ├─ cek-simulasi.ts             uji regresi simulator vs angka notebook
│  └─ ekspor_data.py              perbarui public/data dari folder hasil/ notebook
├─ src/
│  ├─ app/                        App, router, error boundary
│  ├─ components/
│  │  ├─ charts/                  grafik SVG buatan sendiri (garis, batang, kurva, batang horizontal)
│  │  ├─ layout/                  Shell (bingkai ponsel / dasbor penuh), navigasi, TopBar
│  │  └─ ui/                      Card, StatusBadge, Slider, Segmented, Sheet, Tabs, state
│  ├─ data/                       pustaka.ts, tim.ts
│  ├─ features/                   home, forecast, simulator, map, analytics, method, account, onboarding
│  ├─ lib/                        model.ts (model PLTS, beban, simulasi), openmeteo.ts, format, preferensi
│  └─ styles/index.css            token warna terang/gelap, font, gaya dasar
├─ index.html
├─ package.json / package-lock.json
├─ tsconfig*.json
└─ vite.config.ts
```

## Menjalankan di komputer

Perlu Node.js 20.19 atau lebih baru (disarankan 22).

```bash
npm ci            # pasang dependensi persis sesuai package-lock.json
npm run dev       # buka http://localhost:5173/plafon-solusi-kti/
npm run test:sim  # uji simulator terhadap angka notebook
npm run build     # build produksi ke folder dist/
npm run preview   # coba hasil build
```

## Deploy ke GitHub Pages

1. Di folder proyek:
   ```bash
   git init
   git add .
   git commit -m "PLAFON: aplikasi pertama"
   git branch -M main
   git remote add origin https://github.com/nabhanathaa/plafon-solusi-kti.git
   git push -u origin main
   ```
2. Di GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Buka tab **Actions**. Workflow "Build dan deploy ke GitHub Pages" berjalan sekitar 1–2 menit. Bila hijau, aplikasi ada di `https://nabhanathaa.github.io/plafon-solusi-kti/`.
4. Setiap `git push` ke `main` akan membangun dan mendeploy ulang secara otomatis.

Base path diambil otomatis dari nama repositori, jadi bila repositori diganti nama, tidak ada kode yang perlu diubah.

## Memperbarui data dari notebook

Setelah menjalankan ulang notebook:

```bash
python scripts/ekspor_data.py "D:\LKTI ECO VIBES\Fase2"
npm run test:sim
git add public/data && git commit -m "Perbarui data dari notebook" && git push
```

## Catatan jujur

- Beban per jam adalah skenario dari Tabel 4.40 (Nasrullah dkk., 2020) dengan pertumbuhan 1,21, bukan meteran. Total konsumsi UNTAN per tahun belum tersedia di sumber publik.
- Format CSV meter: kolom `waktu` (YYYY-MM-DD HH:MM, WIB) dan `kW`; pemisah koma, titik koma, atau tab; data 15 menit dirata-ratakan per jam. Berkas dibaca di peramban dan tidak dikirim ke server. Tombol "Uji dengan data sintetis" memakai data buatan, bukan data UNTAN.
- Simulator menghitung satu skenario deterministik; batas di notebook memakai P90 dari 300 kombinasi parameter, sehingga lebih ketat.
- Ramalan langsung memakai Open-Meteo (gratis untuk penggunaan nonkomersial). Tanpa internet, aplikasi menampilkan keadaan galat dan tetap memakai data model.
- Ubin peta: © OpenStreetMap, © CARTO.
