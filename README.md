# Modul Seismologi TDMRC

Situs belajar berbahasa Indonesia dari Laboratorium Geohazard TDMRC (Tsunami and Disaster Mitigation Research Center), Universitas Syiah Kuala, untuk siapa saja yang ingin belajar atau mengajar seismologi. Berisi demo interaktif, peta seismisitas, dan 9 modul (Modul 0 sampai 8).

## Menjalankan

HTML statis tanpa proses build. Buka `index.html` di browser, atau jalankan:

```bash
python3 -m http.server 8000
```

lalu buka http://localhost:8000.

## Struktur

- `index.html`: halaman depan
- `modul/modul-0.html` … `modul-8.html`: halaman modul (tujuan, penjelasan, contoh kode, latihan, rujukan)
- `assets/css/style.css`: semua gaya
- `assets/js/seismo.js`: seismogram sintetis di halaman depan
- `assets/js/main.js`: jejak daftar modul dan penanda "terakhir dibuka"
- `assets/js/learn.js`: laboratorium gelombang P/S, simulasi seismometer massa-pegas, dan tantangan menentukan lokasi gempa (5 soal acak dengan skor)
- `assets/js/peta-seismisitas.js`: peta seismisitas dan penampang melintang Jawa
- `assets/data/seismisitas.js`: cuplikan katalog USGS M5+ sejak 1976 + garis zona subduksi (Bird 2003, PB2002) dan Sesar Sumatra (perkiraan)
- `tools/perbarui-data-peta.py`: unduh ulang katalog USGS untuk peta
- `assets/vendor/leaflet/`: pustaka peta Leaflet 1.9.4
- `assets/img/lapangan/`: foto kerja lapangan (bisa diganti; lihat komentar `FOTO LAPANGAN` di `index.html`)
- `assets/img/video/`: gambar sampul video IRIS
- `DESIGN.md`: warna, huruf, dan aturan gerak

## Kontribusi

Ubah berkas HTML modul yang bersangkutan dan kirim perbaikan ke pengelola modul. Jaga warna tahap sesuai `DESIGN.md`.

## Memperbarui data peta

Peta seismisitas memakai cuplikan katalog yang disimpan di situs (agar cepat dan bisa dipakai tanpa internet). Untuk memperbaruinya:

```bash
python3 tools/perbarui-data-peta.py
```

## Untuk orang awam

- Halaman depan dibuka dengan "Mulai dari sini" dan "Gempa itu apa?" (empat diagram sederhana). Istilah bergaris titik-titik bisa disentuh/diarahkan (`assets/js/istilah.js`); teksnya diambil dari "Kamus kecil" (`#istilah`) di bagian bawah halaman depan.

## Notebook Colab

Folder `notebooks/` berisi lima notebook Python berbahasa Indonesia (lihat `notebooks/README.md`). Modul 3, 4, 6 dan 8 punya kotak "Coba di Google Colab" dengan tautan unduh `.ipynb`.
Tombol "Buka di Colab" baru muncul setelah situs ini diunggah ke GitHub: isi `REPO` (contoh `nama-akun/modul-seismologi-tdmrc`) di `assets/js/colab.js`.
Notebook 03–05 adalah adaptasi contoh resmi SeisBench dan berlisensi GPL-3.0 (`notebooks/LICENSE-GPL-3.0.txt`).

## Foto

Foto tim di `assets/img/lapangan/strip/` (pita "Dari lapangan") dan `assets/img/hero-tim.jpg` (latar pembuka) sudah diperkecil untuk web (tinggi 640 px, JPEG ±75). Pelat nomor kendaraan sudah disamarkan.
