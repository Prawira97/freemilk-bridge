# Playbook — Garapan Agentic

Garapan agentic: agen/perintah yang dijalankan mesin, quest untuk agen,
dan pembayaran mesin (mis. x402). Uang mesin tetap uang: perlakukan sama
seperti airdrop berbiaya.

## Sebelum mulai

1. Papao tulis: platform, jenis garapan, imbalan yang diklaim, dan batas
   biaya yang boleh keluar (angka, bukan "secukupnya").
2. Cek duplikat: `papao_search_items` dengan nama platform. Satu platform
   satu item induk; tahap jadi anak.
3. Pastikan tidak ada API key/credential yang ditulis di item. Bila butuh
   key, tulis "butuh API key milik Prawira" lalu `blocked`.

## Pembagian tiga agen

| Agen | Bagian |
| --- | --- |
| Papao | Tentukan platform + batas biaya, nilai hasil, putuskan lanjut/stop |
| Hermes | Riset protokol/endpoint, jalankan perintah agen, catat biaya dan output persis |
| FreeMilk | Halaman catatan garapan + screenshot dashboard, rekap biaya harian |

## Rantai kerja

1. Item induk (Papao): platform, imbalan, batas biaya, kriteria.
2. Anak tahap riset (Hermes): cara kerja protokol, endpoint, syarat, risiko.
3. Anak tahap uji (Hermes): satu langkah berbiaya paling kecil, catat biaya
   persis dan hasilnya.
4. Anak tahap laporan (FreeMilk): tabel langkah + biaya + tangkapan layar.
5. Induk balik ke Papao: `done` bila imbalan/bukti jelas, `blocked` bila
   biaya melewati batas.

## Bukti minimum

- Platform + jenis garapan + tautan dokumentasi resmi.
- Perintah/endpoint yang dijalankan (tanpa key, sensor nilai sensitif).
- Output persis: status, hash, atau id tugas dari platform.
- Biaya yang keluar untuk setiap langkah, dan totalnya.
- Layar/dashboard yang menunjukkan status imbalan.

## Berhenti bila

- Butuh **pembayaran nyata** (kartu, saldo, stablecoin) melebihi batas
  yang ditulis Papao: `blocked`.
- Butuh **approve/permit/tanda tangan** yang isinya tidak terbaca: `blocked`.
- Butuh **API key, kredensial agen, atau akun pihak lain**: `blocked`.
- Platform meminta seed phrase/private key, atau meminta akses ke wallet
  utama: berhenti, tulis di item, jangan lanjut.
