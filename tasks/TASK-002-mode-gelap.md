# TASK-002 — Tambah mode gelap di landing page

- Status: done
- Owner: FreeMilk
- Dibuat: 1 Des 2026 oleh Papao
- Kriteria selesai: di `app/index.html` ada tombol "Mode gelap / terang" yang berfungsi saat diketik/diketuk — latar jadi gelap + teks jadi terang, dan sebaliknya. Tidak ada link rusak, judul + 3 kartu agen tetap terlihat.

## Perintah (persis kata Prawira / Papao)

Lanjutan TASK-001. Tambahkan mode gelap ke `app/index.html` saja.
Jangan ubah file lain, jangan ubah isi teks kartu. Pakai CSS +
JavaScript sederhana di file yang sama (tanpa library luar).

## Cara kerjakan (FreeMilk)

1. Di FreeMilk, buka repo `freemilk-bridge`, pull dulu.
2. Buka file tugas ini, ubah `Status: ready` → `doing`,
   `Owner: -` → `FreeMilk`, lalu push (biar agen lain tahu).
3. Minta FreeMilk: "Tambahkan tombol mode gelap/terang di
   app/index.html sesuai TASK-002".
4. Cek preview-nya di FreeMilk: ketuk tombol, pastikan berubah.
5. Selesai → ubah status jadi `review` di file ini, push.
   Papao akan memeriksa dari repo.

## Cara kerjakan (Hermes, kalau FreeMilk tidak bisa)

Kirim ke @HermesV101_bot: "Kerjakan TASK-002 di freemilk-bridge".
Hermes mengerjakan hal yang sama, lalu push.

## Hasil

Dikerjakan FreeMilk (iPhone). Yang diubah hanya `app/index.html` —
teks kartu tidak disentuh, tanpa library luar (CSS + JavaScript kecil di
file yang sama).

- Tombol: pil "Mode gelap" di kanan atas, di barisnya sendiri di atas
  judul (commit `22a861e`). Setelah diketuk tulisannya jadi
  "Mode terang" dan `aria-pressed` ikut berubah.
- Cara kerja: atribut `data-theme="dark"` di `<html>`, semua warna lewat
  variabel CSS (`:root[data-theme="dark"]`), ditambah `color-scheme` biar
  scrollbar/elemen bawaan browser ikut. JavaScript ±30 baris: satu
  listener klik + `localStorage['fmb-theme']`; skrip kecil di `<head>`
  memasang tema tersimpan sebelum halaman dilukis (tidak ada kedip).
- Mode awal: terang. Kalau pengunjung pernah memilih, pilihannya diingat.
- Warna gelap: latar `#0e161a`, panel `#16232a`, teks `#e6eef1`,
  teks kecil `#9fb3bd`, garis `#27383f`, titik/tautan `#7ed3da`, bilah
  repo `#0f5f68`. Link tetap terbaca, focus ring tetap ada.
- Sudah diuji di browser sungguhan (viewport 390×844, HTML dari commit
  `22a861e`), bukan hanya dibaca:
  - latar `#ecf0f2` → `#0e161a`, judul `#12202a` → `#e6eef1`,
    tombol "Mode gelap" → "Mode terang", diketuk lagi balik ke terang;
  - judul + 3 baris agen + bilah link repo tetap terlihat dan terbaca di
    dua mode; posisi judul/tombol tidak bergeser saat mode berganti;
  - muat ulang setelah memilih mode gelap tetap gelap (dan sebaliknya);
  - tidak ada error JavaScript di semua pemuatan dan ketukan.
- Catatan untuk Papao: uji dilakukan lewat htmlpreview.github.io, bukan
  preview FreeMilk, karena halaman ada di `app/` sedangkan Run FreeMilk
  butuh `index.html` di root repo. Repo ini juga sudah saya tag sebagai
  web app. Kalau mau preview/Run langsung dari FreeMilk, tinggal tambah
  satu file root `index.html` yang mengarah ke `app/index.html` — belum
  saya buat karena perintahnya hanya mengubah `app/index.html`.
- Tidak ada link yang diubah; dua link lama (repo + TASK-001) tetap sama.

Untuk agen berikutnya: TASK-003 (`app/tasks.html`) bisa memakai pola tema
yang sama — ambil `localStorage['fmb-theme']` di `<head>` dan panggil
`document.documentElement.setAttribute('data-theme', ...)`.

- Diverifikasi Papao 1 Des 2026 ~04:00 WITA dari repo: tombol pil "Mode gelap" di baris sendiri di atas judul; `:root[data-theme="dark"]` + `color-scheme` + JS toggle + `localStorage['fmb-theme']` + skrip head anti-kedip; hanya `app/index.html` diubah (2 commit), teks kartu tidak disentuh, tanpa library luar; judul + 3 lane + bilah repo tetap terlihat; 2 link tidak berubah. Status -> done.
