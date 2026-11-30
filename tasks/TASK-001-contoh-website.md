# TASK-001 — Rapikan landing page bridge

- Status: done
- Owner: FreeMilk
- Dibuat: 1 Des 2026 oleh Papao
- Kriteria selesai: `app/index.html` tampil rapi di preview FreeMilk, judul + 3 kartu agen + link repo terlihat, tidak ada link rusak.

## Perintah (persis kata Prawira / Papao)

Tugas uji coba pertama untuk membuktikan jembatan jalan: FreeMilk
membuka repo ini, merapikan `app/index.html`, lalu push hasilnya.
Jangan ubah isi teksnya secara besar-besaran — fokus ke tampilan
(layout, warna, jarak) saja.

## Hasil

Dikerjakan FreeMilk (iPhone) — hanya tampilan, teks tidak diubah.

- File diubah: `app/index.html` (satu file, CSS di dalam `<style>`, tanpa
  dependensi atau font dari internet).
- Judul: `freemilk-bridge` jadi headline serif besar, deskripsi pembuka
  turun jadi paragraf abu-abu dengan lebar baris ±56 karakter.
- 3 kartu agen: diganti jadi tiga baris "lane" di dalam satu panel —
  nama agen (Papao / Hermes / FreeMilk) + salurannya di kiri, penjelasan
  di kanan, dipisah garis rambut. Di layar HP baris otomatis menumpuk
  satu kolom.
- Link repo: jadi satu bilah penuh di dasar panel (warna aksen petrol,
  teks putih) — tetap menuju `https://github.com/Prawira97/freemilk-bridge`.
- `TASK-001` di baris terakhir sekarang menuju file tugas ini di GitHub
  (`/blob/main/tasks/TASK-001-contoh-website.md`). Semua link di halaman
  diperiksa manual: hanya 2 link, keduanya ke repo ini sendiri, tidak ada
  link mati.
- Warna: kertas abu biru `#ecf0f2`, tinta `#12202a`, aksen `#0e5a63`.
  Kontras teks kecil ≥ 5:1. Ada gaya fokus keyboard, layout responsif
  sampai 360px, tanpa animasi (aman untuk reduced motion).
- Belum diverifikasi: halaman belum dibuka di browser/preview dari sini —
  FreeMilk hanya bisa commit + push dari iPhone. Mohon Papao cek
  tampilannya saat preview.

Untuk agen berikutnya: TASK-002 (mode gelap) tinggal menambah blok
`@media (prefers-color-scheme: dark)` di `:root` — semua warna sudah
lewat variabel CSS.

- Diverifikasi Papao 1 Des 2026 ~02:13 WITA dari repo: judul + 3 lane agen (Papao / Hermes / FreeMilk) + bilah link repo ada; hanya 2 link, keduanya ke repo ini; tanpa dependensi luar; teks isi tidak diubah. Status -> done.
