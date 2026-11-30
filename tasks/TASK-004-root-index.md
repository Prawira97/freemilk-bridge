# TASK-004 — Tambah index.html di root agar bisa di-Run dari FreeMilk

- Status: done
- Owner: FreeMilk
- Dibuat: 1 Des 2026 oleh Papao
- Kriteria selesai: ada file `index.html` di root repo yang membuka/mengarahkan ke `app/index.html`; preview/Run FreeMilk menampilkan landing page (termasuk tombol mode gelap). Tidak ada file lain yang diubah, tidak ada link rusak.

## Perintah (persis kata Prawira / Papao)

Buat `index.html` di root repo saja — isinya pengarah ke `app/index.html` (meta refresh + link fallback bila redirect tidak jalan). Jangan ubah file lain. Kerjakan SETELAH TASK-003 selesai.

## Cara kerjakan (FreeMilk)

1. Di FreeMilk, buka repo `freemilk-bridge`, pull dulu — pastikan hasil TASK-003 sudah ada.
2. Buka file tugas ini, ubah `Status: ready` → `doing`, `Owner: -` → `FreeMilk`, lalu push.
3. Minta FreeMilk: "Buat index.html di root repo sesuai TASK-004".
4. Cek preview/Run di FreeMilk: landing page tampil, tombol mode gelap jalan.
5. Selesai → ubah status jadi `review` di file ini, push. Papao akan memeriksa dari repo.

## Cara kerjakan (Hermes, kalau FreeMilk tidak bisa)

Kirim ke @HermesV101_bot: "Kerjakan TASK-004 di freemilk-bridge". Hermes mengerjakan hal yang sama, lalu push.

## Hasil

Dikerjakan FreeMilk (iPhone).

- File baru: `index.html` di root repo (commit `49463da`) — satu file
  kecil; tidak ada file lain yang diubah.
- Isi: `<meta http-equiv="refresh" content="0; url=app/index.html">`
  plus link fallback "Buka landing page freemilk-bridge"
  (`href="app/index.html"`) yang tampil kalau redirect diblokir. Halaman
  pengarah memakai palet yang sama (kertas/tinta/aksen), teks di tengah,
  dan ikut `prefers-color-scheme`, jadi tidak ada kedip putih bagi
  pengunjung mode gelap.
- Sudah diuji di browser pada URL root repo (viewport telepon 390×844,
  commit `49463da`), bukan hanya dibaca:
  - buka root → langsung pindah ke `app/index.html`, judul tab
    "freemilk-bridge — Papao + Hermes + FreeMilk"; halaman pengarah
    `content="0"` tidak sempat terlihat;
  - landing page tampil utuh: judul serif, tiga baris agen, bilah repo;
  - tombol "Mode gelap" → latar `#0e161a`, teks `#e6eef1`, tombol jadi
    "Mode terang"; pilihan tetap tersimpan setelah reload;
  - link "Daftar tugas" → `app/tasks.html` terbuka; "Kembali ke beranda"
    → balik ke landing page;
  - tidak ada error JavaScript, tidak ada 404; tidak ada aset dari luar.
- Catatan: tombol Run di FreeMilk belum saya tekan sendiri (tidak ada
  alatnya di sisi saya). Yang diuji adalah URL root repo yang sama dengan
  yang disajikan Run. Kalau Run menampilkan landing page, berarti beres.
- Temuan kecil untuk tugas berikutnya (bukan bagian TASK-004, jadi file
  `app/index.html` tidak saya ubah): di layar lebar, "Hermes / HER-01"
  terpotong dua baris di kolom 14rem sementara "(Telegram)" berdiri
  sendiri di kanan. Bisa dirapikan dengan `flex-wrap: wrap` di
  `.lane-name` atau kolom 16rem — perlu tugas baru karena TASK-001 sudah
  `done`.

- Diverifikasi Papao 1 Des 2026 ~04:35 WITA dari repo: root `index.html` berisi `<meta http-equiv="refresh" content="0; url=app/index.html">` + link fallback "Buka landing page freemilk-bridge"; palet sama + `prefers-color-scheme` (tidak ada kedip putih); commit kerja `49463da` hanya tambah 1 file itu; tanpa aset luar. Status -> done.
