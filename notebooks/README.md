# Notebook Colab · Modul Seismologi TDMRC

Notebook Python berbahasa Indonesia yang bisa dijalankan di Google Colab tanpa memasang apa pun.

| Notebook | Isi | Modul |
|---|---|---|
| 01_obspy_membaca_memfilter_seismogram.ipynb | Membaca, membersihkan, memfilter seismogram; data gempa Pidie Jaya 2016 di GE.LHMI; waktu tiba P/S dan selisih S−P | 3, 6 |
| 02_peta_seismisitas_aceh_sumatra.ipynb | Katalog USGS M5+, peta Cartopy, batas lempeng PB2002, penampang melintang | 4 |
| 03_seisbench_api_model_phasenet.ipynb | API model SeisBench: PhaseNet dan EQTransformer | 6, 8 |
| 04_seisbench_dasar_dataset.ipynb | Dataset SeisBench | 8 |
| 05_seisbench_picking_rekaman_panjang.ipynb | Picking pada rekaman panjang dengan tiga model, plus data Aceh | 8 |

## Lisensi

- Notebook 03, 04, dan 05 adalah adaptasi (terjemahan dan perluasan) dari contoh resmi SeisBench
  (https://github.com/seisbench/seisbench/tree/main/examples, commit 135c3d1897), karya para kontributor SeisBench,
  berlisensi GNU GPL v3.0. Sebagai karya turunan, ketiganya juga berlisensi GPL-3.0; teks lisensi ada di `LICENSE-GPL-3.0.txt`.
  Setiap notebook mencantumkan sumber aslinya dan perubahan yang dibuat.
- Notebook 01 dan 02 ditulis oleh Laboratorium Geohazard TDMRC.
- Data diambil langsung dari layanan aslinya saat notebook dijalankan (USGS, GFZ/GEOFON, INGV, fraxen/tectonicplates); lihat keterangan sumber di tiap notebook.
