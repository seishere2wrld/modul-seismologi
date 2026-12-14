# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: static HTML/CSS + sedikit JS vanilla, tanpa build step, agar bisa di-hosting di mana saja (hosting belum diputuskan) dan mudah dikontribusi sebagai proyek open-source.

## Users

Semua orang yang ingin belajar seismologi dalam bahasa Indonesia, terutama mahasiswa S1 yang mulai tertarik (Lab Geohazard TDMRC, Universitas Syiah Kuala, sedang merekrut mereka), serta dosen dan guru yang memakainya untuk mengajar. Banyak yang belum pernah koding sama sekali; sebagian membuka situs di laptop lab, sebagian di ponsel atau proyektor kelas.

## Product Purpose

Situs belajar berbahasa Indonesia yang menuntun pemula dari nol sampai mampu mengolah data seismik: alat kerja, pemetaan, SeisComP, picking dan lokalisasi gempa, inversi waveform, dan machine learning. Berhasil bila mahasiswa tahu harus mulai dari mana dan bisa maju modul demi modul secara mandiri.

## Positioning

Kurikulum lab seismologi di Aceh dalam Bahasa Indonesia, disusun dari alur kerja nyata lab (SeisComP, SeisBench/PhaseNet, Grond/Pyrocko), bukan kursus seismologi generik.

## Operating Context

Dipakai berdampingan dengan terminal, editor/IDE (Antigravity), dan dokumentasi resmi alat yang dirujuk tiap modul (Ubuntu CLI tutorial, python.org, GMT 6, gempa SeisComP tutorials, SeisBench docs).

## Capabilities and Constraints

- 9 modul, Modul 0 sampai 8. ANT/tomografi travel-time dan HVSR sengaja tidak dimasukkan.
- Halaman modul belum ditulis; tiap modul punya halaman kerangka "segera hadir".
- Hosting belum diputuskan.

## Brand Commitments

- Nama: "Modul Seismologi TDMRC". Logo TDMRC tersedia di `/Users/radenyudi/Documents/Logo/Logo TDMRC.png`.
- Bahasa: Indonesia, nada ramah dan langsung untuk pemula.

## Evidence on Hand

Daftar topik dari `~/Downloads/Modul_seismology_2027.pdf` (draf internal, target akhir tahun). Tidak ada testimoni, statistik peserta, atau jadwal resmi: jangan dikarang.

## Product Principles

1. Pemula lebih dulu: setiap modul menyebut prasyarat dan apa yang akan bisa dilakukan sesudahnya.
2. Urutan jelas: alur modul adalah jalur belajar, bukan katalog acak.
3. Rujuk sumber resmi alat, jangan menggantikannya.
4. Terbuka: mudah dibaca, disalin, dan dikontribusi.

## Accessibility & Inclusion

Pembaca pemula; teks harus jelas dan kontras baik. Gerak harus menghormati `prefers-reduced-motion`.
