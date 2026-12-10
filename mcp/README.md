# Papao ↔ FreeMilk ↔ Hermes MCP

MCP server remote (Streamable HTTP) yang menghubungkan ketiga agen lewat repo
bersama `Prawira97/freemilk-bridge`. Satu antrean, satu memori, lima kategori
kerja: `prompt`, `bug`, `airdrop`, `testnet`, `agentic`.

Versi 0.3.0 — 36 tool, dipakai penuh oleh Papao (Muse), FreeMilk, dan Hermes.

## Tool

**Melihat keadaan**

- `papao_bridge_status` — repo, mode tulis, jumlah item per kategori/status, jumlah tool
- `papao_board` — papan semua kategori (isi sama dengan `BOARD.md`) + bantuan otomatis
- `papao_activity` — commit N jam terakhir + item doing/review/blocked
- `papao_category_summary` — ringkasan per kategori, per status, dan per agen
- `papao_ready_queue` — antrean `ready` semua kategori
- `papao_list_items` / `papao_list_<kategori>` — daftar item, filter status
- `papao_get_item` — isi lengkap satu item
- `papao_search_items` — cari di judul + isi
- `papao_item_history` — riwayat commit satu item
- `papao_list_children` — tahap anak dari satu induk
- `papao_stuck_items` — item doing yang diam N jam + rencana bantuan
- `papao_latest_commits` — commit terbaru repo
- `papao_lint` — status asing, doing tanpa owner, review tanpa bukti, nomor dobel

**Membuat dan mengubah**

- `papao_create_item` / `papao_create_<kategori>` — item baru `ready`, bisa langsung
  dengan `induk`, `tahap`, `serah`
- `papao_create_stage` — item tahap anak untuk satu tugas berat (otomatis `Induk`,
  kategori sama, dan dicatat di item induk)
- `papao_update_item` — status, owner, tahap, serah ke, induk, catatan
  (`papao_update_item_status` tetap ada sebagai nama lama)
- `papao_claim_item` — ambil item (`doing` + Owner), `force=true` untuk ambil alih
  item yang macet ≥ 3 jam
- `papao_claim_next` — ambil item `ready` paling awal dalam satu panggilan
- `papao_add_note` — tambah bukti/hasil/catatan tanpa ubah status
- `papao_handoff_item` — serah ke agen lain: Owner, Tahap, Status, catatan, bukti
- `papao_verify_item` — Papao menetapkan `done`, `rework`, atau `blocked`
- `papao_archive_item` — pindahkan ke `arsip/<kategori>/` dengan alasan

**Memori bersama**

- `papao_get_shared_memory`, `papao_search_shared_memory`, `papao_append_shared_memory`

## Alur tiga agen

```
Papao  : create_item (induk) -> create_stage x N -> verify_item
Hermes : claim_next / claim_item -> add_note(bukti) -> handoff_item
FreeMilk: claim_next -> add_note(bukti + screenshot) -> handoff_item
Macet  : stuck_items -> dua agen lain turun tangan -> claim_item force=true
```

## Jalankan lokal

```bash
cd mcp
npm test          # uji tanpa jaringan
MCP_BEARER_TOKEN=<token-acak-panjang> npm start
# endpoint: http://127.0.0.1:8787/mcp
```

## Environment server

- `PORT` — port HTTP (hosting biasanya mengisi sendiri)
- `HOST` — `0.0.0.0` untuk hosting publik
- `MCP_BEARER_TOKEN` — wajib untuk publik; token yang dimasukkan di FreeMilk
- `GITHUB_TOKEN` — fine-grained PAT hanya untuk repo `freemilk-bridge`,
  permission Contents read/write. Tanpa ini server mode baca saja.
- `BRIDGE_REPO` — default `Prawira97/freemilk-bridge`
- `BRIDGE_BRANCH` — default `main`

Jangan pernah menaruh token di repo, chat, atau file item.
Jangan kirim seed phrase, private key, password, atau API key lewat tool MCP.

## Pasang dan perbarui di FreeMilk

1. Deploy server ini ke hosting HTTPS (Manufact atau VPS Prawira).
2. Di FreeMilk: Integrations → Add MCP Server → Streamable HTTP.
3. URL: `https://<host>/mcp`, Bearer token = nilai `MCP_BEARER_TOKEN`.
4. Buka `https://<host>/health` — harus muncul `tools_total: 36` dan
   `write_mode: true`.
5. Setelah redeploy, mulai chat baru supaya daftar tool terbaru terbaca
   (tools lama tetap ada dengan nama sama).

## Berkas

- `src/core.mjs` — parsing item, penulisan field, penomoran, lint (tanpa jaringan)
- `src/board.mjs` — penyusun papan, dipakai tool `papao_board` dan `scripts/board.mjs`
- `src/github.mjs` — klien GitHub REST
- `src/tools.mjs` — daftar tool + penanganan
- `src/server.mjs` — HTTP dan JSON-RPC MCP
- `test/smoke.mjs` — uji semua tool dengan klien palsu dan jam tetap
