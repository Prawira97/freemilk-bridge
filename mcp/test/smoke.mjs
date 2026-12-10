// Uji tanpa jaringan: klien GitHub palsu, jam tetap, semua tool dijalankan.
// Dijalankan oleh .github/workflows/mcp-test.yml (npm test di folder mcp).

import assert from "node:assert/strict";
import { createTools } from "../src/tools.mjs";
import {
  appendToSection, nextItemNumber, parseItem, sectionBody, setField,
} from "../src/core.mjs";

const CLOCK = Date.parse("2027-01-05T02:00:00Z");
const log = (text) => console.log(`ok — ${text}`);

function fakeClient(files = {}) {
  const store = new Map(Object.entries(files));
  const touched = new Map();
  let writes = 0;

  return {
    store,
    touched,
    get writes() { return writes; },
    markSilent(path, hours) { touched.set(path, CLOCK - hours * 3600000); },

    async listDir(path) {
      const prefix = `${path}/`;
      const found = new Map();
      for (const key of store.keys()) {
        if (!key.startsWith(prefix)) continue;
        const rest = key.slice(prefix.length);
        if (rest.includes("/")) continue;
        found.set(rest, { type: "file", name: rest, path: `${path}/${rest}` });
      }
      return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
    },

    async readFile(path) {
      if (!store.has(path)) {
        const error = new Error(`GitHub 404: ${path}`);
        error.status = 404;
        throw error;
      }
      return { path, sha: `sha-${path}`, url: `https://example.test/${path}`, content: store.get(path) };
    },

    async writeFile(path, content) {
      writes += 1;
      store.set(path, content);
      touched.set(path, CLOCK);
      return { path, url: `https://example.test/${path}`, commit: `c${writes}` };
    },

    async removeFile(path) {
      writes += 1;
      store.delete(path);
      return { path, deleted: true };
    },

    async commitsForPath(path) {
      const at = touched.has(path) ? touched.get(path) : CLOCK;
      return [{
        sha: "abc1234",
        commit: { message: "uji", committer: { date: new Date(at).toISOString() }, author: { name: "uji" } },
        html_url: "https://example.test/commit",
      }];
    },

    async recentCommits(limit) {
      return [...store.keys()].slice(0, limit).map((path, index) => ({
        sha: `abc000${index}`,
        commit: {
          message: `ubah ${path}`,
          committer: { date: new Date(CLOCK - index * 3600000).toISOString() },
          author: { name: "uji" },
        },
        html_url: "https://example.test/commit",
      }));
    },

    async repoInfo() {
      return { full_name: "uji/bridge", html_url: "https://example.test/repo" };
    },
  };
}

const taskDone = [
  "# TASK-001 — Contoh tugas",
  "",
  "- Status: done",
  "- Owner: FreeMilk",
  "- Kategori: prompt",
  "- Dibuat: 1 Des 2026 oleh Papao",
  "- Kriteria selesai: halaman tampil rapi",
  "",
  "## Bukti",
  "- screenshot preview",
  "",
  "## Hasil",
  "- selesai",
  "",
].join("\n");

const client = fakeClient({
  "tasks/TASK-001-contoh.md": taskDone,
  "memory/SHARED-MEMORY.md": "# Memori Bersama\n\n## Aturan bersama\n- Satu item satu agen.\n",
});
const tools = createTools({ client, branch: "main", writeMode: true, now: () => CLOCK });

// 1. Status sambungan
const status = await tools.callTool("papao_bridge_status", {});
assert.equal(status.connected, true);
assert.equal(status.write_mode, true);
assert.equal(status.total_items, 1);
assert.ok(status.tools_total >= 30, "jumlah tool minimal 30");
log(`bridge_status: ${status.tools_total} tool, ${status.total_items} item`);

// 2. Buat item bug
const created = await tools.callTool("papao_create_item", {
  category: "bug", title: "Reflected XSS di halaman pencarian",
  body: "Target: contoh.test. Parameter q dipantulkan tanpa encode.",
  criteria: "PoC + langkah reproduksi + dampak tertulis di item",
  owner: "Papao", tahap: "riset", sumber: "FreeMilk",
});
assert.equal(created.created, true);
assert.equal(created.label, "ITEM-002");
assert.equal(created.status, "ready");
const bugPath = created.path;
assert.match(bugPath, /^items\/bug\/ITEM-002-/);
assert.match(client.store.get(bugPath), /- Kategori: bug/);
log(`create_item: ${bugPath}`);

// 3. Daftar per kategori
const bugList = await tools.callTool("papao_list_bug", {});
assert.equal(bugList.count, 1);
assert.equal(bugList.items[0].status, "ready");
log("list_bug: 1 item ready");

// 4. Ambil dari antrean
const claimed = await tools.callTool("papao_claim_next", { agent: "Hermes" });
assert.equal(claimed.claimed, true);
assert.equal(claimed.owner, "Hermes");
assert.match(client.store.get(bugPath), /- Status: doing/);
assert.match(client.store.get(bugPath), /- Owner: Hermes/);
log("claim_next: ITEM-002 dipegang Hermes");

// 5. Tambah bukti tanpa ubah status
await tools.callTool("papao_add_note", {
  path: bugPath, agent: "Hermes", section: "bukti",
  text: "curl -s 'https://contoh.test/cari?q=<script>' -> 200, tag tidak di-encode",
});
const afterNote = client.store.get(bugPath);
assert.match(sectionBody(afterNote, "Bukti"), /curl -s/);
assert.match(afterNote, /- Status: doing/);
log("add_note: bukti masuk, status tetap doing");

// 6. Serah ke agen lain untuk tahap berikutnya
const handoff = await tools.callTool("papao_handoff_item", {
  path: bugPath, agent: "Hermes", to: "FreeMilk", stage: "bangun",
  note: "PoC selesai, tinggal laporan + screenshot",
  evidence: "log 3 permintaan, semuanya 200 tanpa encode",
  status: "review",
});
assert.equal(handoff.handed_off, true);
const afterHandoff = parseItem(bugPath, client.store.get(bugPath));
assert.equal(afterHandoff.owner, "FreeMilk");
assert.equal(afterHandoff.status, "review");
assert.equal(afterHandoff.stage, "bangun");
assert.equal(afterHandoff.handoff, "FreeMilk");
log("handoff_item: review, Owner dan Tahap berganti");

// 7. Verifikasi Papao
await tools.callTool("papao_verify_item", {
  path: bugPath, verdict: "done", note: "langkah reproduksi bisa diulang, dampak jelas",
});
const verified = parseItem(bugPath, client.store.get(bugPath));
assert.equal(verified.status, "done");
assert.match(verified.verified, /Papao/);
log("verify_item: done + penanda verifikasi");

// 8. Tugas berat: induk + tahap anak
const parent = await tools.callTool("papao_create_item", {
  category: "agentic", title: "Garapan agentic contoh",
  body: "Satu tugas berat dipecah jadi tahap.", criteria: "Semua anak review",
  owner: "Papao",
});
const child = await tools.callTool("papao_create_stage", {
  parent: parent.path, title: "Petakan endpoint agen",
  body: "Cek dokumentasi endpoint dan batas biaya.", stage: "riset", owner: "Hermes",
  criteria: "Daftar endpoint + biaya per langkah",
});
const childItem = parseItem(child.path, client.store.get(child.path));
assert.equal(childItem.parent, parent.label);
assert.equal(childItem.stage, "riset");
assert.match(client.store.get(parent.path), new RegExp(`## Tahap`));
assert.match(client.store.get(parent.path), new RegExp(child.label));
const children = await tools.callTool("papao_list_children", { parent: parent.label });
assert.equal(children.count, 1);
log(`create_stage: ${child.label} anak dari ${parent.label}`);

// 9. Item macet + bantuan otomatis
const stuckItem = await tools.callTool("papao_create_item", {
  category: "testnet", title: "Jalankan validator testnet",
  body: "Node belum sync.", criteria: "Hash transaksi + screenshot explorer",
  owner: "FreeMilk",
});
await tools.callTool("papao_claim_item", { path: stuckItem.path, agent: "FreeMilk" });
client.markSilent(stuckItem.path, 5);
const stuck = await tools.callTool("papao_stuck_items", { hours: 3 });
assert.ok(stuck.count >= 1, "harus ada item macet");
const stuckOne = stuck.stuck.find((item) => item.path === stuckItem.path);
assert.ok(stuckOne, "item doing yang diam 5 jam terdeteksi");
assert.equal(stuckOne.rescue.length, 3);
assert.match(stuckOne.rescue[0], /Hermes/);
log("stuck_items: 1 item macet, rencana bantuan 3 langkah");

// 10. Ambil alih item macet: force ditolak saat masih baru, diterima saat macet
await assert.rejects(
  () => tools.callTool("papao_claim_item", { path: stuckItem.path, agent: "Hermes" }),
  /dipegang FreeMilk/,
);
client.markSilent(stuckItem.path, 1);
await assert.rejects(
  () => tools.callTool("papao_claim_item", { path: stuckItem.path, agent: "Hermes", force: true }),
  /belum 3 jam/,
);
client.markSilent(stuckItem.path, 5);
const takeover = await tools.callTool("papao_claim_item", { path: stuckItem.path, agent: "Hermes", force: true });
assert.equal(takeover.takeover, true);
assert.equal(takeover.previous_owner, "FreeMilk");
assert.match(client.store.get(stuckItem.path), /mengambil alih/);
log("claim_item force: ambil alih setelah 5 jam macet");

// 11. Papan bersama (item tadi ditulis ulang saat diambil alih, jadi dibuat
// diam lagi supaya bagian bantuan otomatis terisi)
client.markSilent(stuckItem.path, 4);
const board = await tools.callTool("papao_board", {});
assert.match(board.markdown, /Bantuan otomatis/);
assert.match(board.markdown, /\| Tugas Prompt \|/);
assert.match(board.markdown, /ITEM-002/);
assert.ok(board.stuck.length >= 1);
log("board: markdown berisi ringkasan + bantuan otomatis");

// 12. Lint menemukan masalah
client.store.set("items/testnet/ITEM-099-uji.md",
  "# ITEM-099 — Item rusak\n\n- Status: ngawur\n- Kategori: testnet\n- Owner: -\n\n## Hasil\n- kosong\n");
client.store.set("items/agentic/ITEM-098-uji.md",
  "# ITEM-098 — Belum dipegang\n\n- Status: doing\n- Kategori: agentic\n- Kriteria selesai: ada\n");
const lint = await tools.callTool("papao_lint", {});
assert.equal(lint.ok, false);
assert.ok(lint.problems.some((p) => /status tidak dikenal/.test(p.problem)));
assert.ok(lint.problems.some((p) => /doing tanpa Owner/.test(p.problem)));
log(`lint: ${lint.issues} masalah ditemukan`);

// 13. Arsip
const archived = await tools.callTool("papao_archive_item", {
  path: "items/testnet/ITEM-099-uji.md", reason: "salah tulis", agent: "Papao",
});
assert.equal(archived.archived, true);
assert.equal(client.store.has("items/testnet/ITEM-099-uji.md"), false);
assert.match(archived.to, /^arsip\/testnet\//);
log("archive_item: pindah ke arsip");

// 14. Catatan di memori bersama
await tools.callTool("papao_append_shared_memory", {
  text: "Uji jalur tulis memori bersama jalan.", agent: "Papao",
});
const memory = client.store.get("memory/SHARED-MEMORY.md");
assert.match(memory, /## Catatan kerja bersama/);
assert.match(memory, /Papao \(/);
log("append_shared_memory: bagian baru + baris catatan");

// 15. Aktivitas + riwayat item
const activity = await tools.callTool("papao_activity", { hours: 24, limit: 5 });
assert.ok(activity.commits.length > 0);
assert.ok(Array.isArray(activity.doing));
const history = await tools.callTool("papao_item_history", { path: bugPath, limit: 3 });
assert.equal(history.count, 1);
log("activity + item_history jalan");

// 16. Mode tulis mati menolak perubahan
const readOnly = createTools({ client, branch: "main", writeMode: false, now: () => CLOCK });
await assert.rejects(
  () => readOnly.callTool("papao_create_item", { category: "bug", title: "X", body: "Y" }),
  /Mode tulis belum aktif/,
);
const readOnlyList = await readOnly.callTool("papao_list_items", {});
assert.ok(readOnlyList.count >= 1);
log("mode baca: baca boleh, tulis ditolak");

// 17. Path tidak valid ditolak
await assert.rejects(
  () => tools.callTool("papao_get_item", { path: "../../etc/passwd" }),
  /Path tidak valid/,
);
log("path aneh ditolak");

// 18. Bagian murni
const bare = "# ITEM-500 — Uji\n\n- Status: ready\n- Owner: Papao\n- Kategori: bug\n";
assert.match(setField(bare, "Tahap", "riset"), /- Tahap: riset/);
assert.match(setField(bare, "Status", "doing"), /- Status: doing/);
const withSection = "## Bukti\n\n- a\n\n## Hasil\n\n- belum\n";
const appended = appendToSection(withSection, "Bukti", ["- b"]);
assert.match(appended, /- a\n- b\n\n## Hasil/);
assert.equal(sectionBody(withSection, "Hasil"), "- belum");
assert.equal(nextItemNumber([{ number: 1 }, { number: 7 }]), "008");
assert.equal(parseItem("items/bug/ITEM-012-x.md", "# ITEM-012 — Judul\n\n- Status: ready\n").label, "ITEM-012");
log("core: setField, appendToSection, sectionBody, nextItemNumber");

console.log("\nSEMUA UJI LULUS");
