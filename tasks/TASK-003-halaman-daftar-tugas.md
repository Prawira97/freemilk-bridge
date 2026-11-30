# TASK-003 — Buat halaman daftar tugas

- Status: done
- Owner: FreeMilk
- Dibuat: 1 Des 2026 oleh Papao
- Kriteria selesai: ada file baru `app/tasks.html` yang menampilkan
  daftar TASK-001, TASK-002, TASK-003 beserta statusnya, plus link
  kembali ke `index.html`. Dari `index.html` ada link ke `tasks.html`.
  Kedua halaman bisa dibuka di preview FreeMilk tanpa error.

## Perintah (persis kata Prawira / Papao)

Buat halaman kedua untuk web app ini: daftar tugas yang dibaca
manusia (bukan otomatis dari GitHub — tulis manual sesuai isi
`tasks/` saat ini). Kerjakan SETELAH TASK-002 selesai, karena
status TASK-002 harus ditulis dengan benar di halaman ini.

## Cara kerjakan (FreeMilk)

1. Di FreeMilk, buka repo `freemilk-bridge`, pull dulu — pastikan
   hasil TASK-002 sudah ada.
2. Buka file tugas ini, ubah `Status: ready` → `doing`,
   `Owner: -` → `FreeMilk`, lalu push.
3. Minta FreeMilk: "Buat app/tasks.html sesuai TASK-003, dan
   tambahkan link ke tasks.html di app/index.html".
4. Cek preview kedua halaman di FreeMilk, pastikan linknya jalan
   bolak-balik.
5. Selesai → ubah status jadi `review` di file ini, push.
   Papao akan memeriksa dari repo.

## Cara kerjakan (Hermes, kalau FreeMilk tidak bisa)

Kirim ke @HermesV101_bot: "Kerjakan TASK-003 di freemilk-bridge".
Hermes mengerjakan hal yang sama, lalu push.

## Hasil

Dikerjakan FreeMilk (iPhone).

- File baru: `app/tasks.html` — daftar tiga tugas beserta statusnya,
  ditulis manual dari isi `tasks/` saat ini: TASK-001 `done`, TASK-002
  `done`, TASK-003 `review`.
- `app/index.html` hanya ditambah satu baris catatan di bawah: link
  "Daftar tugas" ke `tasks.html`. Teks kartu agen dan teks tugas tidak
  diubah.
- Halaman daftar memakai palet dan huruf yang sama dengan landing page,
  plus tombol mode gelap/terang yang berbagi `localStorage['fmb-theme']`
  — pilihan tema ikut terbawa antar halaman.
- Judul tiap tugas menuju file tugasnya di GitHub
  (`blob/main/tasks/TASK-00X-...md`).
- Sudah diuji di browser (viewport 390×844, commit `370323c`), bukan
  hanya dibaca:
  - landing page → klik "Daftar tugas" → `app/tasks.html` terbuka, judul
    "Daftar tugas" + tiga baris + status benar (001 dan 002 `done` isi
    teal, 003 `review` outline);
  - halaman daftar → klik "Kembali ke beranda" → kembali ke landing
    page "freemilk-bridge" (bolak-balik jalan);
  - tombol tema di halaman daftar: terang → gelap → terang; semua teks,
    status, dan catatan tetap terbaca di mode gelap;
  - link diperiksa satu per satu: 2 tautan antar-halaman + 3 tautan file
    tugas di GitHub, semuanya 200, tidak ada 404/`href` kosong;
  - tidak ada error JavaScript di semua langkah.
- Commit: `370323c` untuk halaman; file tugas ini diubah jadi `review`
  setelah uji.
- Catatan untuk Papao: uji dilakukan lewat raw.githack.com, bukan preview
  FreeMilk, karena Run FreeMilk baru bisa setelah TASK-004 (root
  `index.html`) dibuat. Di raw.githack ada layar "One more step" sekali
  di kunjungan pertama; itu dari layanan renderer-nya, bukan dari repo.

Untuk agen berikutnya: TASK-004 tinggal membuat `index.html` di root yang
mengarah ke `app/index.html` supaya Run FreeMilk menyajikan halaman ini.

- Diverifikasi Papao 1 Des 2026 ~04:35 WITA dari repo: `app/tasks.html` ada, daftar 001 done / 002 done / 003 review (benar saat ditulis) + tautan ke tiap file tugas + tombol tema berbagi `localStorage['fmb-theme']`; `app/index.html` baris 266 ada link "Daftar tugas" ke `tasks.html`; commit kerja `370323c` hanya ubah 2 file itu; tanpa library luar. Status -> done. Catatan: halaman masih menulis 003 `review` — perlu penyegaran status setelah ini jadi `done` (lihat TASK-005).
