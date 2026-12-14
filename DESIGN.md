# Design — Modul Seismologi TDMRC

Dunia visual: **buku catatan lapangan survei seismik**. Sampul kuning tahan air (= kuning logo TDMRC), halaman bergaris tempat seismogram terekam, dan pita survei berwarna sebagai penanda empat tahap belajar.

## Warna

| Token | Nilai | Peran |
|---|---|---|
| `--cover` | `#FFCD2B` | Sampul/masthead, penutup, bendera "terakhir dibuka" (diambil dari logo TDMRC) |
| `--paper` | `#F6F8F7` | Dasar halaman |
| `--sheet` | `#FFFFFF` | Halaman catatan, pita daftar modul |
| `--rule` | `#D3E0EA` | Garis buku dan pemisah baris |
| `--ink` / `--ink-soft` / `--ink-faint` | `#23272B` / `#4A535C` / `#5E6873` | Teks |
| `--t1` / `--t1-ink` | `#E8457A` / `#B0245A` | Tahap 1 · Fondasi (Modul 0–3) |
| `--t2` / `--t2-ink` | `#F26B1D` / `#A9470B` | Tahap 2 · Data dan peta (Modul 4–5) |
| `--t3` / `--t3-ink` | `#1F6FD1` / `#1556A8` | Tahap 3 · Analisis gempa (Modul 6–7) |
| `--t4` / `--t4-ink` | `#5FA21A` / `#3C6E0D` | Tahap 4 · Lanjutan (Modul 8) |

Warna `--tN` untuk isian (pita, chip, jejak), `--tN-ink` untuk teks di atas kertas. Warna tahap selalu berpasangan dengan nama tahap: jangan pernah jadi satu-satunya penanda.

## Huruf

- **Archivo** (lebar 75–88%, tebal 800–900): judul dan nomor modul.
- **Atkinson Hyperlegible**: teks badan. Dipilih karena keterbacaannya untuk pemula.
- **JetBrains Mono**: hanya untuk data, waktu, kode, dan nama alat.

## Komponen

- Tombol pill (`.btn-solid` hitam dengan teks kuning, `.btn-line` bergaris), menekan `scale(0.97)`.
- Chip tahap (`.chip--1..4`), pita (`.tape`), baris log modul (`.mod`), halaman catatan (`.sheet`).
- Halaman modul: sampul kuning dengan pita bawah 12px berwarna tahap.

## Gerak

- Easing `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`.
- Sampul masuk sekali saat dimuat; pita keluar dari balik halaman catatan.
- Seismogram canvas berjalan terus (ada tombol jeda), berhenti saat tab tersembunyi.
- Jejak di daftar modul tergores sekali saat terlihat.
- `prefers-reduced-motion`: seismogram diam, jejak langsung tergambar, hanya fade.
- Hover hanya di `(hover: hover) and (pointer: fine)`.

## Logo

Footer memuat pasangan logo TDMRC (`assets/img/logo-tdmrc.png`) dan Laboratory of Earthquake Geohazard (`assets/img/logo-geohazard.png`, dari `~/Documents/Logo/Logo Geohazard.png`), dipisah garis tipis `--rule`, di atas dasar putih. Logo selalu di dasar terang, tidak di atas kuning sampul.

## Peta seismisitas

- Edukatif, bukan "gempa terbaru": gempa M5+ wilayah Indonesia sejak 1976 (USGS), disimpan lokal di `assets/data/seismisitas.js`.
- Leaflet 1.9.4 (canvas), peta dasar Esri Ocean Basemap: topografi darat + batimetri, tanpa kunci API, ubin sampai zoom 10.
- Ukuran titik = magnitudo (`r = max(2,2, 3 × 1,6^(M−5))`), cincin putih 0,8px.
- Warna = kelas kedalaman, satu rona merah berurutan (lolos validator dataviz `--ordinal` di atas laut `#B4D2EC` dan darat `#D5DECA`): dangkal `#E4572E`, menengah `#A8201A`, dalam `#5C0A12`. Kelas kedalaman bisa dimatikan per kelas.
- Garis: zona subduksi PB2002 (tinta `#1B2A38` 2,5px, alas putih), Sesar Sumatra putus-putus (garis perkiraan).
- Penampang melintang Jawa (SVG): kedalaman terhadap jarak dari palung, bujur 106–114° BT.

## Bagian belajar

- Lembar kerja `.lab-sheet`: kartu putih bergaris tinta 1,5px, sama dengan lembar seismogram sampul.
- Tombol segmen `.seg` (radio) dan penggeser `.knob` (label tebal + nilai mono di kanan).
- Lab gelombang: penampang batuan dengan partikel; partikel yang bergerak diwarnai P `--t1-ink` / S `--t3-ink`; seismogram tergambar langsung; penggeser waktu agar tetap bisa dipakai saat gerak dikurangi (tanpa putar otomatis).
- Lab seismometer: massa kuning sampul, rangka tinta, tanah krem; grafik "gerak tanah" oranye transparan vs "rekaman" tinta.
- Tantangan lokasi: langkah 1–3 sebagai pil (`.steps`, kuning = sedang dikerjakan, nomor hitam = selesai); tanda P/S berwarna tahap 1/3, jawaban abu-abu putus-putus; stasiun A/B/C memakai `--t1..t3`; episenter bintang kuning.
- Foto lapangan: grid 4 kolom dengan satu foto utama 2×2, keterangan di pelat putih.
