# TASK-005 — Segarkan daftar tugas + rapikan baris agen di layar lebar

- Status: ready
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

- (diisi agen yang mengerjakan)
