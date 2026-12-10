# Papao ↔ FreeMilk MCP

MCP server remote (Streamable HTTP) yang menghubungkan FreeMilk dengan Papao
lewat repo bersama `Prawira97/freemilk-bridge`.

Semua kategori saling terkoneksi dalam satu antrean bersama:

- `prompt` — tugas prompt
- `bug` — temuan bug bounty
- `airdrop` — garapan airdrop
- `testnet` — garapan testnet
- `agentic` — garapan agentic

## Tools

- `papao_bridge_status` — status koneksi + jumlah item per kategori/status
- `papao_list_items` — daftar item, bisa filter kategori/status
- `papao_get_item` — baca isi lengkap item
- `papao_create_item` — buat item baru untuk Papao/FreeMilk/Hermes (status `ready`)
- `papao_update_item_status` — ubah status `ready/doing/review/rework/blocked`
  (`done` hanya Papao setelah verifikasi)
- `papao_latest_commits` — aktivitas commit terakhir

Item lama di `tasks/` tetap terbaca sebagai kategori `prompt`.
Item baru tersimpan di `items/<kategori>/ITEM-NNN-<slug>.md`.
Monitor Papao menangkap commit baru di repo bridge.

## Jalankan lokal

```bash
npm test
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

## Tambahkan ke FreeMilk

1. Deploy server ini ke hosting HTTPS (mis. Manufact atau VPS Prawira).
2. Di FreeMilk: Integrations → Add MCP Server.
3. Transport: Streamable HTTP.
4. URL: `https://<host>/mcp`
5. Authentication: Bearer token = nilai `MCP_BEARER_TOKEN`.
6. Uji dengan meminta FreeMilk memanggil `papao_bridge_status`.
