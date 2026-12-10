// Daftar tool + penanganannya. Semua logika di sini menerima klien GitHub
// dari luar, jadi bisa diuji tanpa jaringan (lihat test/smoke.mjs).

import {
  AGENTS, ALL_STATUSES, CATEGORIES, CATEGORY_LABELS, MEMORY_PATH, READ_PATH,
  RESCUE, STATUSES, STUCK_HOURS, WRITE_PATH, appendToSection, itemFile,
  lintItems, nextItemNumber, parseItem, setField, slugify,
} from "./core.mjs";
import { buildBoard } from "./board.mjs";
import { commitTime } from "./github.mjs";

const s = (description, extra = {}) => ({ type: "string", description, ...extra });
const agentParam = s("Agen yang bertindak.", { enum: AGENTS });
const statusParam = s("Status item.", { enum: STATUSES });

export const tools = [
  { name: "papao_bridge_status",
    description: "Status sambungan Papao-FreeMilk: repo, mode tulis, jumlah item per kategori dan status.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_list_items",
    description: "Daftar semua item bersama. Filter opsional kategori dan/atau status.",
    inputSchema: { type: "object", properties: {
      category: s("Kategori item.", { enum: CATEGORIES }),
      status: s("Status item.", { enum: ALL_STATUSES }) }, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_get_item",
    description: "Baca isi lengkap satu item dari path-nya, misalnya items/bug/ITEM-006-....md.",
    inputSchema: { type: "object", properties: { path: s("Path item.") }, required: ["path"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_ready_queue",
    description: "Antrean item berstatus ready dari semua kategori, urut nomor, siap diambil agen.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_search_items",
    description: "Cari item berdasarkan kata kunci di judul dan isi. Filter kategori opsional.",
    inputSchema: { type: "object", properties: {
      query: s("Kata kunci, minimal 2 karakter.", { minLength: 2 }),
      category: s("Kategori item.", { enum: CATEGORIES }) }, required: ["query"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_category_summary",
    description: "Ringkasan item per kategori dan per status, plus jumlah item yang dipegang tiap agen.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },

  { name: "papao_create_item",
    description: "Buat item baru di kategori prompt/bug/airdrop/testnet/agentic dengan status ready. Butuh mode tulis aktif.",
    inputSchema: { type: "object", properties: {
      category: s("Kategori item.", { enum: CATEGORIES }),
      title: s("Judul singkat.", { minLength: 3 }),
      body: s("Perintah/temuan lengkap. Jangan masukkan secret, seed phrase, private key, atau password."),
      criteria: s("Kriteria selesai yang bisa dicek."),
      owner: { ...agentParam, default: "Papao" },
      induk: s("Label item induk bila ini tahap dari tugas berat, misalnya ITEM-012."),
      tahap: s("Tahap pekerjaan: riset, bangun, uji, atau verifikasi."),
      serah: s("Agen yang menerima setelah tahap ini.", { enum: AGENTS }),
      sumber: s("Agen/saluran pembuat item, untuk catatan.") },
      required: ["category", "title", "body"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },
  { name: "papao_update_item",
    description: "Ubah field item: status (ready/doing/review/rework/blocked), owner, tahap, serah ke, induk, dan catatan. Status done hanya lewat papao_verify_item.",
    inputSchema: { type: "object", properties: {
      path: s("Path item."),
      status: statusParam,
      owner: agentParam,
      tahap: s("Tahap pekerjaan: riset, bangun, uji, verifikasi."),
      serah_ke: s("Agen penerima berikutnya.", { enum: AGENTS }),
      induk: s("Label item induk."),
      note: s("Catatan hasil/handoff yang ditambahkan ke item.") },
      required: ["path"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },
  { name: "papao_update_item_status",
    description: "Cara lama: ubah status item ditambah catatan. Sama dengan papao_update_item.",
    inputSchema: { type: "object", properties: {
      path: s("Path item."), status: statusParam,
      note: s("Catatan hasil yang ditambahkan ke item.") },
      required: ["path", "status"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },

  { name: "papao_claim_item",
    description: "Ambil satu item: status jadi doing dan Owner jadi agen pemanggil. Ambil alih item macet wajib force=true (minimal 3 jam tanpa commit).",
    inputSchema: { type: "object", properties: {
      path: s("Path item."), agent: agentParam,
      force: { type: "boolean", description: "Ambil alih paksa bila item sedang doing dan macet.", default: false } },
      required: ["path", "agent"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },
  { name: "papao_claim_next",
    description: "Ambil item ready paling awal dari antrean (satu kategori atau semua) dalam satu panggilan.",
    inputSchema: { type: "object", properties: {
      agent: agentParam, category: s("Batasi ke satu kategori.", { enum: CATEGORIES }) },
      required: ["agent"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },
  { name: "papao_handoff_item",
    description: "Serahkan item ke agen lain: ganti Owner, Serah ke, opsional Tahap dan Status, lalu tulis catatan serah di ## Hasil.",
    inputSchema: { type: "object", properties: {
      path: s("Path item."), agent: agentParam,
      to: s("Agen yang menerima.", { enum: AGENTS }),
      stage: s("Tahap berikutnya: riset, bangun, uji, verifikasi."),
      note: s("Apa yang sudah selesai dan apa yang belum."),
      evidence: s("Bukti yang ditambahkan ke ## Bukti."),
      status: s("Status setelah serah, biasanya ready atau review.", { enum: ALL_STATUSES }) },
      required: ["path", "agent", "to"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },
  { name: "papao_add_note",
    description: "Tambah catatan ke bagian ## Bukti, ## Hasil, atau ## Catatan tanpa mengubah status.",
    inputSchema: { type: "object", properties: {
      path: s("Path item."), agent: agentParam,
      section: s("Bagian tujuan.", { enum: ["bukti", "hasil", "catatan"] }),
      text: s("Isi catatan.") },
      required: ["path", "text"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },
  { name: "papao_verify_item",
    description: "Verifikasi Papao: tetapkan done, rework, atau blocked beserta catatan dan penanda waktu.",
    inputSchema: { type: "object", properties: {
      path: s("Path item."),
      verdict: s("Keputusan verifikasi.", { enum: ["done", "rework", "blocked"] }),
      note: s("Apa yang diperiksa dan apa yang kurang."),
      agent: { ...agentParam, default: "Papao" } },
      required: ["path", "verdict"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },

  { name: "papao_create_stage",
    description: "Buat item tahap anak untuk satu tugas berat: otomatis mengisi Induk, Tahap, kategori sama, dan mencatat tahap di item induk.",
    inputSchema: { type: "object", properties: {
      parent: s("Path item induk."),
      title: s("Judul tahap.", { minLength: 3 }),
      body: s("Apa yang harus dikerjakan di tahap ini."),
      stage: s("Nama tahap: riset, bangun, uji, verifikasi."),
      owner: agentParam,
      criteria: s("Kriteria selesai tahap ini.") },
      required: ["parent", "title", "body"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },
  { name: "papao_list_children",
    description: "Daftar item tahap anak dari satu item induk.",
    inputSchema: { type: "object", properties: { parent: s("Label atau path item induk.") },
      required: ["parent"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },

  { name: "papao_stuck_items",
    description: "Item doing yang file-nya tidak disentuh commit minimal N jam, plus rencana bantuan otomatis untuk dua agen lain.",
    inputSchema: { type: "object", properties: {
      hours: { type: "integer", description: `Batas jam diam, bawaan ${STUCK_HOURS}.`, minimum: 1, maximum: 72 } },
      additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_board",
    description: "Papan bersama semua kategori dalam bentuk markdown, sama isinya dengan BOARD.md, termasuk bagian bantuan otomatis.",
    inputSchema: { type: "object", properties: {
      hours: { type: "integer", description: `Batas jam diam, bawaan ${STUCK_HOURS}.`, minimum: 1, maximum: 72 } },
      additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_activity",
    description: "Aktivitas terakhir: commit dalam N jam terakhir plus item yang sedang doing, review, blocked.",
    inputSchema: { type: "object", properties: {
      hours: { type: "integer", description: "Rentang jam, bawaan 24.", minimum: 1, maximum: 720 },
      limit: { type: "integer", description: "Maksimal commit, bawaan 20.", minimum: 1, maximum: 50 } },
      additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_item_history",
    description: "Riwayat commit satu item, untuk memeriksa bukti dan siapa mengerjakan apa.",
    inputSchema: { type: "object", properties: {
      path: s("Path item."),
      limit: { type: "integer", description: "Maksimal commit, bawaan 5.", minimum: 1, maximum: 20 } },
      required: ["path"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_lint",
    description: "Periksa kesehatan antrean: status asing, doing tanpa owner, review tanpa bukti, nomor dobel, kriteria kosong.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_archive_item",
    description: "Pindahkan item ke arsip/<kategori>/ dengan catatan alasan, keluar dari antrean tapi riwayatnya tetap ada.",
    inputSchema: { type: "object", properties: {
      path: s("Path item."),
      reason: s("Alasan diarsipkan."),
      agent: agentParam,
      force: { type: "boolean", description: "Arsipkan walau masih dipegang agen lain.", default: false } },
      required: ["path"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true } },

  { name: "papao_latest_commits",
    description: "Commit terbaru di repo bridge, untuk melihat aktivitas terakhir ketiga agen.",
    inputSchema: { type: "object", properties: {
      limit: { type: "integer", description: "Jumlah commit, bawaan 5.", minimum: 1, maximum: 20 } },
      additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_get_shared_memory",
    description: "Baca memori bersama Papao-FreeMilk-Hermes.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_search_shared_memory",
    description: "Cari baris yang cocok di memori bersama.",
    inputSchema: { type: "object", properties: {
      query: s("Kata kunci, minimal 2 karakter.", { minLength: 2 }) },
      required: ["query"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_append_shared_memory",
    description: "Tambah satu baris ringkasan aman ke memori bersama. Dilarang menulis secret, seed, private key, password, atau token.",
    inputSchema: { type: "object", properties: {
      text: s("Ringkasan aman, maksimal 800 karakter."),
      agent: agentParam,
      section: s("Judul bagian, bawaan Catatan kerja bersama.") },
      required: ["text"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },
];

for (const cat of CATEGORIES) {
  tools.push({ name: `papao_list_${cat}`,
    description: `Daftar ${CATEGORY_LABELS[cat]} di antrean bersama. Filter status opsional.`,
    inputSchema: { type: "object", properties: { status: s("Status item.", { enum: ALL_STATUSES }) },
      additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } });
  tools.push({ name: `papao_create_${cat}`,
    description: `Buat ${CATEGORY_LABELS[cat]} baru dengan status ready. Butuh mode tulis aktif.`,
    inputSchema: { type: "object", properties: {
      title: s("Judul singkat.", { minLength: 3 }),
      body: s("Perintah/temuan lengkap. Jangan masukkan secret, seed phrase, private key, atau password."),
      criteria: s("Kriteria selesai yang bisa dicek."),
      owner: { ...agentParam, default: "Papao" },
      induk: s("Label item induk bila ini tahap dari tugas berat."),
      tahap: s("Tahap: riset, bangun, uji, verifikasi."),
      serah: s("Agen penerima berikutnya.", { enum: AGENTS }),
      sumber: s("Agen/saluran pembuat item.") },
      required: ["title", "body"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } });
}

export function createTools({ client, branch = "main", writeMode = false, now = () => Date.now() }) {
  const stamp = () => `${new Date(now()).toISOString().replace("T", " ").slice(0, 16)} UTC`;
  const dateOnly = () => new Date(now()).toISOString().slice(0, 10);
  const isMd = (entry) => entry.type === "file" && entry.name.endsWith(".md");

  function requireWrite() {
    if (!writeMode) {
      throw new Error("Mode tulis belum aktif: isi MCP_BEARER_TOKEN dan GITHUB_TOKEN di environment server MCP, lalu masukkan bearer token yang sama di FreeMilk.");
    }
  }
  function checkAgent(agent) {
    if (agent && !AGENTS.includes(agent)) throw new Error(`Agen harus salah satu dari: ${AGENTS.join(", ")}`);
    return agent || "Papao";
  }
  function checkPath(path, write = false) {
    if (!(write ? WRITE_PATH : READ_PATH).test(String(path || ""))) {
      throw new Error("Path tidak valid. Gunakan path dari papao_list_items.");
    }
    return path;
  }
  const sortItems = (items) => [...items].sort((a, b) =>
    CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || a.number - b.number);

  async function loadAll() {
    const items = [];
    const contents = {};
    for (const dir of ["tasks", ...CATEGORIES.map((cat) => `items/${cat}`)]) {
      for (const entry of (await client.listDir(dir)).filter(isMd)) {
        const file = await client.readFile(entry.path);
        contents[entry.path] = file.content;
        const item = parseItem(entry.path, file.content);
        if (item) items.push(item);
      }
    }
    return { items, contents };
  }

  async function silentHours(path) {
    const [latest] = await client.commitsForPath(path, 1);
    const ms = commitTime(latest);
    return ms === null ? null : Math.floor((now() - ms) / 3600000);
  }

  async function editFile(path, mutate, message) {
    const file = await client.readFile(path);
    const saved = await client.writeFile(path, mutate(file.content), message, file.sha);
    return { path, url: saved.url, commit: saved.commit };
  }

  const handlers = {
    papao_bridge_status: async () => {
      const [info, { items }] = await Promise.all([client.repoInfo(), loadAll()]);
      const byCategory = Object.fromEntries(CATEGORIES.map((cat) => [cat, 0]));
      const byStatus = {};
      for (const item of items) {
        if (byCategory[item.category] !== undefined) byCategory[item.category]++;
        byStatus[item.status] = (byStatus[item.status] || 0) + 1;
      }
      return {
        connected: true, repo: info.full_name, url: info.html_url, branch,
        write_mode: Boolean(writeMode), total_items: items.length,
        by_category: byCategory, by_status: byStatus,
        tools_total: tools.length, stuck_hours: STUCK_HOURS,
      };
    },

    papao_list_items: async ({ category, status } = {}) => {
      let { items } = await loadAll();
      if (category) items = items.filter((item) => item.category === category);
      if (status) items = items.filter((item) => item.status === status);
      return { count: items.length, items: sortItems(items) };
    },

    papao_get_item: async ({ path }) => {
      checkPath(path);
      const file = await client.readFile(path);
      return { ...(parseItem(path, file.content) || { path }), url: file.url, content: file.content };
    },

    papao_ready_queue: async () => {
      const { items } = await loadAll();
      const ready = sortItems(items.filter((item) => item.status === "ready"));
      return { count: ready.length, items: ready };
    },

    papao_search_items: async ({ query, category } = {}) => {
      const q = String(query || "").toLowerCase();
      if (q.length < 2) throw new Error("Kata kunci minimal 2 karakter.");
      const { items, contents } = await loadAll();
      const hits = items.filter((item) => (!category || item.category === category) &&
        (item.title.toLowerCase().includes(q) || (contents[item.path] || "").toLowerCase().includes(q)));
      return { query, count: hits.length, items: sortItems(hits) };
    },

    papao_category_summary: async () => {
      const { items } = await loadAll();
      const categories = {};
      for (const cat of CATEGORIES) {
        const inCat = items.filter((item) => item.category === cat);
        const byStatus = {};
        for (const item of inCat) byStatus[item.status] = (byStatus[item.status] || 0) + 1;
        categories[cat] = { label: CATEGORY_LABELS[cat], total: inCat.length, by_status: byStatus };
      }
      const byAgent = {};
      for (const agent of AGENTS) {
        const mine = items.filter((item) => item.owner === agent);
        byAgent[agent] = {
          total: mine.length,
          doing: mine.filter((item) => item.status === "doing").length,
          review: mine.filter((item) => item.status === "review").length,
          done: mine.filter((item) => item.status === "done").length,
        };
      }
      return { total_items: items.length, categories, by_agent: byAgent };
    },

    papao_create_item: async (args = {}) => {
      requireWrite();
      if (!CATEGORIES.includes(args.category)) throw new Error(`Kategori harus salah satu dari: ${CATEGORIES.join(", ")}`);
      const owner = checkAgent(args.owner);
      const { items } = await loadAll();
      const num = nextItemNumber(items);
      const label = `ITEM-${num}`;
      const path = `items/${args.category}/${label}-${slugify(args.title)}.md`;
      const content = itemFile({
        label, title: args.title, category: args.category, owner,
        body: args.body, criteria: args.criteria, induk: args.induk,
        tahap: args.tahap, serah: args.serah, date: dateOnly(), sumber: args.sumber,
      });
      const saved = await client.writeFile(path, content,
        `Tambah item ${args.category} ${label} dari ${args.sumber || "MCP"}`);
      return { created: true, path, url: saved.url, commit: saved.commit,
        label, status: "ready", category: args.category, owner };
    },

    papao_update_item: async (args = {}) => {
      requireWrite();
      checkPath(args.path, true);
      if (args.status && !STATUSES.includes(args.status)) {
        throw new Error("Status done hanya lewat papao_verify_item.");
      }
      const owner = args.owner ? checkAgent(args.owner) : null;
      const serah = args.serah_ke ? checkAgent(args.serah_ke) : null;
      if (!args.status && !owner && !args.tahap && !serah && !args.induk && !args.note) {
        throw new Error("Isi minimal satu: status, owner, tahap, serah_ke, induk, atau note.");
      }
      const saved = await editFile(args.path, (content) => {
        let next = content;
        if (args.status) next = setField(next, "Status", args.status);
        if (owner) next = setField(next, "Owner", owner);
        if (args.tahap) next = setField(next, "Tahap", args.tahap);
        if (serah) next = setField(next, "Serah ke", serah);
        if (args.induk) next = setField(next, "Induk", args.induk);
        if (args.note) next = appendToSection(next, "Catatan", [`- ${owner || "MCP"} (${stamp()}): ${args.note}`]);
        return next;
      }, `Perbarui ${args.path.split("/").pop()}${args.status ? ` menjadi ${args.status}` : ""}`);
      return { updated: true, ...saved, status: args.status || null, owner, serah_ke: serah };
    },

    papao_update_item_status: async (args = {}) => handlers.papao_update_item(args),

    papao_claim_item: async ({ path, agent, force = false } = {}) => {
      requireWrite();
      checkPath(path, true);
      const who = checkAgent(agent);
      const file = await client.readFile(path);
      const item = parseItem(path, file.content);
      if (!item) throw new Error("File bukan item bertanda TASK/ITEM.");
      if (item.status === "done") throw new Error("Item sudah done dan diverifikasi Papao.");
      if (item.status === "review" && !force) {
        throw new Error("Item menunggu verifikasi Papao. Pakai force=true hanya bila Papao meminta.");
      }
      let takeover = false;
      if (item.status === "doing" && item.owner && item.owner !== who) {
        const silent = await silentHours(path);
        if (!force) {
          throw new Error(`Item dipegang ${item.owner}${silent === null ? "" : ` (${silent} jam tanpa commit)`}. Bila macet ${STUCK_HOURS} jam atau lebih, ambil alih dengan force=true.`);
        }
        if (silent !== null && silent < STUCK_HOURS) {
          throw new Error(`Item baru diam ${silent} jam, belum ${STUCK_HOURS} jam. Tunggu atau tanya ${item.owner}.`);
        }
        takeover = true;
      }
      const saved = await editFile(path, (content) => {
        let next = setField(content, "Status", "doing");
        next = setField(next, "Owner", who);
        return appendToSection(next, "Catatan", [takeover
          ? `- ${who} mengambil alih (${stamp()}) dari ${item.owner}: item macet`
          : `- ${who} mulai mengerjakan (${stamp()})`]);
      }, `${who} mengambil ${item.label}`);
      return { claimed: true, ...saved, label: item.label, owner: who,
        status: "doing", takeover, previous_owner: item.owner || null };
    },

    papao_claim_next: async ({ agent, category } = {}) => {
      requireWrite();
      const who = checkAgent(agent);
      const { items } = await loadAll();
      const pool = sortItems(items.filter((item) => item.status === "ready" &&
        (!category || item.category === category)));
      if (!pool.length) return { claimed: false, message: "Antrean ready kosong.", queue: [] };
      const next = pool[0];
      const claimed = await handlers.papao_claim_item({ path: next.path, agent: who });
      return { ...claimed, queue: pool.slice(1, 6).map((item) => ({ label: item.label, title: item.title, path: item.path })) };
    },

    papao_handoff_item: async (args = {}) => {
      requireWrite();
      checkPath(args.path, true);
      const from = checkAgent(args.agent);
      const to = checkAgent(args.to);
      const nextStatus = args.status || "ready";
      if (!ALL_STATUSES.includes(nextStatus)) throw new Error(`Status harus salah satu dari: ${ALL_STATUSES.join(", ")}`);
      const saved = await editFile(args.path, (content) => {
        let next = setField(content, "Owner", to);
        next = setField(next, "Serah ke", to);
        if (args.stage) next = setField(next, "Tahap", args.stage);
        next = setField(next, "Status", nextStatus);
        next = appendToSection(next, "Hasil", [
          `- Serah ${from} ke ${to} (${stamp()})${args.stage ? ` tahap ${args.stage}` : ""}: ${args.note || "dilanjutkan agen berikutnya"}`,
        ]);
        if (args.evidence) next = appendToSection(next, "Bukti", [`- ${from} (${stamp()}): ${args.evidence}`]);
        return next;
      }, `Serah ${args.path.split("/").pop()} dari ${from} ke ${to}`);
      return { handed_off: true, ...saved, from, to, status: nextStatus, stage: args.stage || null };
    },

    papao_add_note: async ({ path, agent, section, text } = {}) => {
      requireWrite();
      checkPath(path, true);
      const who = checkAgent(agent);
      if (!text || String(text).trim().length < 3) throw new Error("Isi catatan minimal 3 karakter.");
      const want = String(section || "hasil").toLowerCase();
      const heading = want === "bukti" ? "Bukti" : want === "catatan" ? "Catatan" : "Hasil";
      const saved = await editFile(path,
        (content) => appendToSection(content, heading, [`- ${who} (${stamp()}): ${text}`]),
        `${who} menambah ${heading} di ${path.split("/").pop()}`);
      return { added: true, ...saved, section: heading };
    },

    papao_verify_item: async ({ path, verdict, note, agent } = {}) => {
      requireWrite();
      checkPath(path, true);
      if (!["done", "rework", "blocked"].includes(verdict)) {
        throw new Error("Verdict harus done, rework, atau blocked.");
      }
      const who = checkAgent(agent || "Papao");
      const saved = await editFile(path, (content) => {
        let next = setField(content, "Status", verdict);
        next = setField(next, "Diverifikasi", `${who} ${stamp()}`);
        return appendToSection(next, "Hasil", [
          `- Verifikasi ${who} (${stamp()}): ${verdict} — ${note || "bukti diperiksa di repo"}`,
        ]);
      }, `Verifikasi ${path.split("/").pop()}: ${verdict}`);
      return { verified: true, ...saved, verdict, agent: who };
    },

    papao_create_stage: async (args = {}) => {
      requireWrite();
      checkPath(args.parent, true);
      const owner = checkAgent(args.owner);
      const parentFile = await client.readFile(args.parent);
      const parent = parseItem(args.parent, parentFile.content);
      if (!parent) throw new Error("Induk bukan item bertanda TASK/ITEM.");
      const { items } = await loadAll();
      const num = nextItemNumber(items);
      const label = `ITEM-${num}`;
      const stage = args.stage || "riset";
      const path = `items/${parent.category}/${label}-${slugify(args.title)}.md`;
      const content = itemFile({
        label, title: args.title, category: parent.category, owner,
        body: args.body, criteria: args.criteria, induk: parent.label,
        tahap: stage, serah: owner, date: dateOnly(), sumber: "MCP",
      });
      const saved = await client.writeFile(path, content,
        `Tambah tahap ${stage} ${label} untuk ${parent.label}`);
      await client.writeFile(args.parent,
        appendToSection(parentFile.content, "Tahap", [`- ${label} — ${stage} — ${owner} — \`${path}\``]),
        `Catat tahap ${label} di ${parent.label}`, parentFile.sha);
      return { created: true, path, url: saved.url, label, parent: parent.label,
        category: parent.category, stage, owner };
    },

    papao_list_children: async ({ parent } = {}) => {
      const key = String(parent || "").trim();
      if (!key) throw new Error("Sebut label atau path item induk.");
      const { items } = await loadAll();
      const children = sortItems(items.filter((item) => item.parent === key || item.parent === key.split("/").pop()));
      return { parent: key, count: children.length, children };
    },

    papao_stuck_items: async ({ hours } = {}) => {
      const limit = Number(hours ?? STUCK_HOURS);
      const { items } = await loadAll();
      const doing = items.filter((item) => item.status === "doing");
      const stuck = [];
      for (const item of doing) {
        const silent = await silentHours(item.path);
        if (silent !== null && silent >= limit) {
          stuck.push({ ...item, silent_hours: silent, rescue: RESCUE[item.category] || [] });
        }
      }
      return { hours: limit, checked: doing.length, count: stuck.length, stuck };
    },

    papao_board: async ({ hours } = {}) => {
      const limit = Number(hours ?? STUCK_HOURS);
      const { items } = await loadAll();
      const silentByPath = {};
      for (const item of items.filter((one) => one.status === "doing")) {
        const [latest] = await client.commitsForPath(item.path, 1);
        const ms = commitTime(latest);
        if (ms !== null) silentByPath[item.path] = ms;
      }
      const board = buildBoard({ items, silentByPath, now: now(), stuckHours: limit });
      return { generated_at: board.json.generated_at, total_items: items.length,
        stuck: board.json.rescue, markdown: board.markdown };
    },

    papao_activity: async ({ hours, limit } = {}) => {
      const span = Number(hours ?? 24);
      const count = Math.min(50, Math.max(1, Number(limit ?? 20)));
      const since = now() - span * 3600000;
      const commits = (await client.recentCommits(count))
        .map((commit) => ({
          sha: commit.sha?.slice(0, 7),
          message: commit.commit?.message?.split("\n")[0],
          date: commit.commit?.committer?.date,
          author: commit.commit?.author?.name,
          url: commit.html_url,
        }))
        .filter((commit) => (Date.parse(commit.date || "") || 0) >= since);
      const { items } = await loadAll();
      return {
        hours: span, commits,
        ready_count: items.filter((item) => item.status === "ready").length,
        doing: items.filter((item) => item.status === "doing"),
        review: items.filter((item) => item.status === "review"),
        blocked: items.filter((item) => item.status === "blocked"),
      };
    },

    papao_item_history: async ({ path, limit } = {}) => {
      checkPath(path);
      const count = Math.min(20, Math.max(1, Number(limit ?? 5)));
      const commits = (await client.commitsForPath(path, count)).map((commit) => ({
        sha: commit.sha?.slice(0, 7),
        message: commit.commit?.message?.split("\n")[0],
        date: commit.commit?.committer?.date,
        author: commit.commit?.author?.name,
        url: commit.html_url,
      }));
      return { path, count: commits.length, commits };
    },

    papao_lint: async () => {
      const { items, contents } = await loadAll();
      const problems = lintItems(items, contents);
      return { items: items.length, ok: problems.length === 0, issues: problems.length, problems };
    },

    papao_archive_item: async ({ path, reason, agent, force = false } = {}) => {
      requireWrite();
      checkPath(path, true);
      const who = checkAgent(agent);
      const file = await client.readFile(path);
      const item = parseItem(path, file.content);
      if (!item) throw new Error("File bukan item bertanda TASK/ITEM.");
      if (item.status === "doing" && item.owner && item.owner !== who && !force) {
        throw new Error(`Item masih dipegang ${item.owner}. Pakai force=true bila memang macet.`);
      }
      const dest = `arsip/${item.category}/${path.split("/").pop()}`;
      let content = setField(file.content, "Status", "arsip");
      content = appendToSection(content, "Catatan", [
        `- ${who} mengarsipkan (${stamp()}): ${reason || "tidak dikerjakan"} — dari \`${path}\``,
      ]);
      const saved = await client.writeFile(dest, content, `Arsip ${item.label} dari ${path}`);
      await client.removeFile(path, `Pindahkan ${item.label} ke arsip`, file.sha);
      return { archived: true, from: path, to: dest, url: saved.url, label: item.label };
    },

    papao_latest_commits: async ({ limit } = {}) => {
      const count = Math.min(20, Math.max(1, Number(limit ?? 5)));
      const commits = (await client.recentCommits(count)).map((commit) => ({
        sha: commit.sha?.slice(0, 7),
        message: commit.commit?.message?.split("\n")[0],
        date: commit.commit?.committer?.date,
        url: commit.html_url,
      }));
      return { commits };
    },

    papao_get_shared_memory: async () => {
      const file = await client.readFile(MEMORY_PATH);
      return { path: file.path, url: file.url, content: file.content };
    },

    papao_search_shared_memory: async ({ query } = {}) => {
      const q = String(query || "").toLowerCase();
      if (q.length < 2) throw new Error("Kata kunci minimal 2 karakter.");
      const file = await client.readFile(MEMORY_PATH);
      const lines = file.content.split("\n").filter((line) => line.toLowerCase().includes(q));
      return { query, count: lines.length, lines };
    },

    papao_append_shared_memory: async ({ text, agent, section } = {}) => {
      requireWrite();
      const who = checkAgent(agent);
      const body = String(text || "").trim();
      if (body.length < 3) throw new Error("Catatan minimal 3 karakter.");
      if (body.length > 800) throw new Error("Catatan terlalu panjang, maksimal 800 karakter.");
      const heading = section || "Catatan kerja bersama";
      const file = await client.readFile(MEMORY_PATH);
      const content = appendToSection(file.content, heading, [`- ${who} (${stamp()}): ${body}`]);
      const saved = await client.writeFile(MEMORY_PATH, content,
        `Memori bersama: catatan ${who}`, file.sha);
      return { appended: true, ...saved, section: heading };
    },
  };

  async function callTool(name, args = {}) {
    const listCat = String(name).match(/^papao_list_(prompt|bug|airdrop|testnet|agentic)$/);
    if (listCat) {
      const { items } = await loadAll();
      const pool = sortItems(items.filter((item) => item.category === listCat[1] &&
        (!args.status || item.status === args.status)));
      return { category: listCat[1], count: pool.length, items: pool };
    }
    const createCat = String(name).match(/^papao_create_(prompt|bug|airdrop|testnet|agentic)$/);
    if (createCat) return handlers.papao_create_item({ ...args, category: createCat[1] });
    const handler = handlers[name];
    if (!handler) throw new Error(`Tool tidak dikenal: ${name}`);
    return handler(args);
  }

  return { tools, callTool };
}
