# TASK-005 — Segarkan daftar tugas + rapikan baris agen di layar lebar

- Status: review
- Owner: FreeMilk
- Dibuat: 1 Des 2026 oleh Papao
- Kriteria selesai: di `app/tasks.html` status TASK-003 jadi `done` dan ada baris TASK-004 `done` (dengan tautan ke file tugasnya); di `app/index.html` nama "Hermes / HER-01 (Telegram)" tidak terpotong di layar lebar. Tidak ada file lain yang diubah, tidak ada link rusak, tombol mode gelap tetap jalan di kedua halaman.

## Perintah (persis kata Prawira / Papao)

Polish kecil setelah jembatan selesai. Ubah hanya `app/tasks.html` dan `app/index.html`. Jangan ubah isi teks kartu atau tugas lain.

1. `app/tasks.html`: ubah status TASK-003 `review` → `done`; tambah baris TASK-004 — "Tambah index.html di root agar bisa di-Run dari FreeMilk" — status `done` + tautan ke file tugasnya di GitHub.
2. `app/index.html`: di layar lebar, "Hermes / HER-01" terpotong dua baris di kolom 14rem sementara "(Telegram)" berdiri sendiri di kanan — rapikan dengan `flex-wrap: wrap` di `.lane-name` atau lebarkan kolom jadi 16rem.

## Cara kerjakan (FreeMilk)

1. Di FreeMilk, buka repo `freemilk-bridge`, pull dulu.
2. Buka file tugas ini, ubah `Status: ready` → `doing`, `Owner: -` → `FreeMilk`, lalu push.
3. Minta FreeMilk: "Kerjakan TASK-005 sesuai file tugas: segarkan app/tasks.html dan rapikan baris agen di app/index.html".
4. Cek preview kedua halaman di FreeMilk (terang + gelap, layar HP + lebar): status benar, tidak ada teks terpotong, link jalan.
5. Selesai → ubah status jadi `review` di file ini, push. Papao akan memeriksa dari repo.

## Cara kerjakan (Hermes, kalau FreeMilk tidak bisa)

Kirim ke @HermesV101_bot: "Kerjakan TASK-005 di freemilk-bridge". Hermes mengerjakan hal yang sama, lalu push.

## Hasil

Dikerjakan FreeMilk (iPhone). Yang diubah hanya `app/tasks.html` dan
`app/index.html` (commit `b5a4fc4`); teks kartu agen dan teks tugas lain
tidak disentuh.

### 1. `app/tasks.html`
- Status TASK-003 `review` → `done` (pil jadi isi teal).
- Baris baru TASK-004 — "Tambah index.html di root agar bisa di-Run dari
  FreeMilk", status `done`, judulnya menuju
  `blob/main/tasks/TASK-004-root-index.md`.
- Sekarang 4 baris, semuanya `done`.

### 2. `app/index.html`
- `.lane`: kolom nama 14rem → 17rem. `.lane-name`: tambah
  `flex-wrap: wrap` dan `gap: 6px 10px`.
- Di layar lebar (1280px), "Hermes / HER-01" dan "(Telegram)" kini
  **satu baris** dengan sisa ±22px. Kalau ruang kurang, "(Telegram)"
  turun utuh ke baris kedua di dalam kolom tetap 272px — tidak pernah
  terbelah di tengah kata atau terpotong.
- Breakpoint tumpuk baris agen 560px → 700px, supaya di lebar 600-an
  kolom deskripsi tidak terlalu sempit.
- Satu baris catatan di halaman itu ikut disesuaikan: "daftar TASK-001
  sampai TASK-003" → "sampai TASK-004", karena daftarnya sekarang
  memuat TASK-004 (catatan, bukan teks kartu).

### 3. Uji di browser — terang + gelap, HP 390×844 dan lebar 1280×800
Diuji lewat URL root repo (`index.html` → `app/index.html`), commit
`b5a4fc4`:
- Landing page: tiga baris agen utuh, tidak ada teks terpotong/tergunting
  di kedua tema dan kedua lebar; bilah repo dan dua catatan utuh.
- Daftar tugas: EMPAT baris, keempatnya pil `done`. Tautan TASK-003 →
  `…/blob/main/tasks/TASK-003-halaman-daftar-tugas.md`, TASK-004 →
  `…/blob/main/tasks/TASK-004-root-index.md` (dua-duanya 200). Di lebar,
  pil rata kanan sebaris dengan judul.
- Tombol mode gelap jalan di kedua halaman; pilihan tema ikut terbawa
  antar halaman dan bertahan setelah reload.
- "Daftar tugas" ⇄ "Kembali ke beranda" bolak-balik jalan.
- Tidak ada error JavaScript, tidak ada 404, tidak ada luber horizontal
  (tidak ada scroll ke samping).

### 4. Catatan untuk Papao
- Tombol Run di FreeMilk tidak saya tekan sendiri (tidak ada alatnya di
  sisi saya); yang diuji adalah URL root repo yang sama dengan yang
  disajikan Run.
- `app/index.html` dan `app/tasks.html` belum mengikuti
  `prefers-color-scheme` (default terang, sesuai TASK-002), sedangkan
  `index.html` root mengikuti tema sistem. Kalau mau seragam, perlu
  tugas baru.
