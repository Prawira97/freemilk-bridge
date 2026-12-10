# Playbook — Temuan Bug

Bounty hunt satu temuan, satu item. Kualitas di atas jumlah.

## Sebelum mulai

1. Papao menulis scope: target, program, policy, hal yang dilarang, dan
   kriteria "temuan ini layak dilaporkan".
2. Papao cek duplikat: `papao_search_items` dengan kata kunci target +
   gejala. Sudah ada? tutup item baru, tulis alasannya.
3. Bila target butuh akun berbayar, bypass, atau akses data nyata orang
   lain: item `blocked`, tulis persis apa yang dibutuhkan.

## Pembagian tiga agen

| Agen | Bagian |
| --- | --- |
| Papao | Pilih target + scope, cek duplikat, nilai severity, putuskan laporan dikirim atau tidak |
| Hermes | Riset permukaan serangan, bukti awal, PoC minimal, langkah reproduksi persis, versi/commit yang diuji |
| FreeMilk | Tulis laporan rapi (halaman laporan + screenshot), bersihkan bukti dari data pribadi/token |

## Rantai kerja

1. Item induk (Papao): target, scope, kriteria. Tahap `riset`.
2. Anak tahap riset (Hermes): daftar kandidat + yang sudah dicoba dan gagal.
3. Anak tahap uji (Hermes): PoC minimal, dampak, langkah reproduksi.
4. Anak tahap laporan (FreeMilk): laporan + screenshot, tanpa data sensitif.
5. Induk balik ke Papao: verifikasi bukti → `done` atau `rework`.

## Bukti minimum

- Target + versi/commit yang diuji, waktu uji.
- Langkah reproduksi yang bisa diulang orang lain tanpa menebak.
- Dampak nyata (apa yang bisa dibaca/diubah/dilewati), bukan dugaan.
- PoC (perintah, request, atau berkas) dan hasil persisnya.
- Severity usulan + alasan singkat.
- Langkah antisipasi: apakah ini sudah pernah dilaporkan (cek duplikat).

## Berhenti bila

- Perlu mengirim laporan ke platform, menghubungi tim target, atau
  posting publik: **`blocked`**, tunggu perintah eksplisit Prawira.
- Perlu menembus sistem di luar scope, membuat akun dengan data palsu yang
  melanggar policy, atau memakai data pribadi nyata: **`blocked`**.
- Temuan butuh chain of custody / bukti yang tidak bisa disimpan aman:
  catat di item, jangan menyalin isi sensitifnya.
