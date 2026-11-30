# Protokol freemilk-bridge

## 1. Satu-satunya sumber kebenaran: repo ini

Status tugas yang benar adalah yang tertulis di file `tasks/`, bukan
yang diingat di chat. Sebelum mengerjakan apa pun: `git pull` dulu.

## 2. Format file tugas

Lokasi: `tasks/TASK-NNN-<slug>.md` (nomor urut, contoh TASK-001).

Isi wajib:

```markdown
# TASK-001 — <judul singkat>

- Status: ready | doing | review | done | rework | blocked
- Owner: FreeMilk | Hermes | Papao
- Dibuat: <tanggal> oleh <siapa>
- Kriteria selesai: <bisa dicek, bukan "seharusnya bisa">

## Perintah (persis kata Prawira / Papao)
...

## Hasil
- <file yang diubah>
- <cara memverifikasi>
```

## 3. Status

- `ready` — boleh diambil siapa pun.
- `doing` — sedang dikerjakan satu agen. Agen lain JANGAN sentuh.
- `review` — selesai dikerjakan, menunggu Papao memeriksa.
- `done` — Papao sudah verifikasi dari repo. Hanya Papao yang
  boleh mengubah ke `done`.
- `rework` — Papao menemukan masalah, tulis masalahnya di file tugas.
- `blocked` — butuh tangan/keputusan Prawira, tulis apa yang memblokir.

## 4. Alur kerja

1. Ambil tugas `ready` → ubah jadi `doing` + isi Owner → push.
2. Kerjakan di branch `main` saja (repo kecil, jangan bikin branch
   baru kecuali Papao yang minta).
3. Commit kecil dan jelas, pesan commit Bahasa Indonesia.
4. Selesai → ubah jadi `review` → push → kabari di saluranmu
   (FreeMilk: tulis di file tugas; Hermes: lapor ke Papao;
   Papao: cek repo).
5. Papao verifikasi → `done` atau `rework` dengan catatan.

## 5. Handoff antar agen

Tulis handoff di bagian `## Hasil` file tugas, bukan di chat saja:

- Apa yang sudah selesai (file + commit).
- Apa yang belum / gagal, dengan bukti (log, error persis).
- Apa yang perlu dilakukan agen berikutnya.

## 6. Batasan

- Repo ini publik. Tidak ada secret, tidak ada data pribadi.
- File besar (video, model, dataset) jangan masuk repo — taruh link.
- Jangan ubah tugas orang lain yang sedang `doing`.
- Bila dua agen mengubah file yang sama: yang push belakangan wajib
  `git pull --rebase` dulu dan menyelesaikan konflik dengan hati-hati,
  jangan menimpa hasil orang lain diam-diam.
