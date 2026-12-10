# Playbook — Garapan Airdrop

Utamakan kampanye gratis dan testnet. Dana asli berhenti di `blocked`.

## Sebelum mulai

1. Papao tulis: nama kampanye, chain, tautan resmi tugas, syarat, tenggat,
   dan apakah ini gratis, testnet, atau berbiaya.
2. Cek duplikat: `papao_search_items` dengan nama kampanye. Sudah ada? pakai
   item yang lama, jangan bikin item kedua untuk kampanye yang sama.
3. Wallet: satu wallet khusus garapan per kampanye. Alamat publik boleh
   ditulis di item; seed phrase, private key, dan password tidak pernah.

## Pembagian tiga agen

| Agen | Bagian |
| --- | --- |
| Papao | Verifikasi kampanye resmi, cek syarat, putuskan ikut atau tidak, jaga catatan biaya |
| Hermes | Riset mekanik kampanye, cek kontrak/tautan resmi, siapkan langkah transaksi, catat hash |
| FreeMilk | Isi halaman catatan garapan + screenshot bukti, rekap status tugas per kampanye |

## Rantai kerja

1. Item induk (Papao): kampanye, syarat, kriteria selesai.
2. Anak tahap riset (Hermes): skema poin, syarat, risiko, batas biaya.
3. Anak tahap uji (Hermes/FreeMilk): satu langkah kecil dibuktikan dulu
   (connect wallet, tanda tangan baca-saja, faucet testnet).
4. Anak tahap laporan (FreeMilk): tabel status tugas + screenshot + tautan.
5. Induk balik ke Papao: `done` untuk yang selesai, `blocked` untuk yang
   butuh dana/keputusan.

## Bukti minimum

- Nama kampanye + chain + tautan resmi (bukan tautan dari pesan acak).
- Syarat yang harus dipenuhi dan mana yang sudah terpenuhi.
- Alamat publik wallet garapan + status biaya (gratis/testnet/berbayar).
- Hash transaksi atau tautan explorer untuk setiap langkah yang diklaim.
- Screenshot status tugas di halaman kampanye (tanpa data pribadi).

## Berhenti bila

- Butuh **mainnet dengan dana asli**, deposit, jembatan lintas chain
  berbayar, atau mint berbayar: `blocked`.
- Butuh **approve/permit/signature** yang isinya tidak terbaca jelas:
  `blocked`, tulis teks kontraknya di item.
- Butuh **KYC dengan dokumen asli**, nomor telepon pribadi, atau email
  utama: `blocked`, tunggu Prawira.
- Butuh **klaim token/penarikan** ke wallet utama: `blocked`. Klaim hanya
  atas perintah eksplisit Prawira.
- Kampanye meminta seed phrase / private key dalam bentuk apa pun: berhenti,
  tandai penipuan, tulis di item.
