# Memori Bersama Papao - FreeMilk - Hermes

File ini adalah ingatan bersama yang dibaca Papao (Muse), FreeMilk, dan Hermes lewat MCP Papao FreeMilk Bridge.
Isinya hanya ringkasan kerja yang aman dibagikan. Dilarang menulis secret, seed phrase, private key, password, token, atau data pribadi sensitif di sini.

## Aturan bersama
- Kategori kerja: Tugas Prompt, Temuan Bug, Garapan Airdrop, Garapan Testnet, Garapan Agentic.
- Semua perintah masuk antrean bersama; status: ready, doing, review, rework, blocked, done.
- Status done hanya ditetapkan Papao setelah verifikasi bukti.
- Temuan bug harus in scope, valid, dan tidak duplikat. Submit hanya atas perintah eksplisit Prawira per temuan.
- Garapan: kerjakan yang gratis/testnet dan aman; berhenti untuk mainnet/dana asli, approval/permit, deposit, pembayaran, mint berbayar, dan signature tidak terbaca.
- Jangan pernah meminta atau menyimpan seed phrase/private key/password lewat antrean ini.

## Rantai kerja bersama

- Protokol lengkap: `AGENTS.md`. Papan semua kategori: `BOARD.md` (otomatis).
- Tugas berat dipecah: satu item induk + item tahap anak (`- Induk: ITEM-NNN`,
  `- Tahap: riset | bangun | uji | verifikasi`, `- Serah ke: <agen>`).
- Satu item dipegang satu agen pada satu waktu; hanya pemegang `doing`.
- Serah-terima ditulis di file item: `## Bukti` + `## Hasil`, bukan di chat.
- Playbook per kategori: `playbooks/bug.md`, `airdrop.md`, `testnet.md`, `agentic.md`.
- Bukti minimum wajib sebelum `review`; Papao menetapkan `done` hanya dari
  bukti di repo.
- Satu agen macet (doing tanpa commit 3 jam, atau dua kali rework) → dua agen
  lain langsung turun tangan otomatis tanpa disuruh; papan menampilkannya di
  bagian "Bantuan otomatis".

## Status integrasi
- MCP Papao FreeMilk Bridge terdeploy di Manufact dan dipakai bersama Papao, FreeMilk, dan Hermes.
- Antrean dan memori bersama ini adalah konteks bersama; model tiap agent tetap terpisah.
