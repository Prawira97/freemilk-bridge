import http from "node:http";
import { timingSafeEqual } from "node:crypto";

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "127.0.0.1";
const REPO = process.env.BRIDGE_REPO || "Prawira97/freemilk-bridge";
const BRANCH = process.env.BRIDGE_BRANCH || "main";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "";
const BEARER = process.env.MCP_BEARER_TOKEN || "";
const CATEGORIES = ["prompt", "bug", "airdrop", "testnet", "agentic"];
const STATUSES = ["ready", "doing", "review", "rework", "blocked"];

// Tanpa bearer token server hanya boleh mode baca (repo publik).
// Mode tulis mewajibkan bearer token + GITHUB_TOKEN, dicek di requireWrite().

async function gh(path, options = {}) {
  const headers = {
    accept: "application/vnd.github+json",
    "x-github-api-version": "2022-11-28",
    "user-agent": "papao-freemilk-mcp/0.1.0",
    ...(options.headers || {}),
  };
  if (GITHUB_TOKEN) headers.authorization = `Bearer ${GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com${path}`, { ...options, headers });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { message: text }; }
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${data?.message || res.statusText}`);
  return data;
}

const encPath = (p) => p.split("/").map(encodeURIComponent).join("/");
async function listDir(path) {
  try {
    const data = await gh(`/repos/${REPO}/contents/${encPath(path)}?ref=${encodeURIComponent(BRANCH)}`);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    if (String(e.message).includes("GitHub 404")) return [];
    throw e;
  }
}
async function readFile(path) {
  const data = await gh(`/repos/${REPO}/contents/${encPath(path)}?ref=${encodeURIComponent(BRANCH)}`);
  return { path, sha: data.sha, html_url: data.html_url,
    content: Buffer.from(data.content || "", "base64").toString("utf8") };
}
function parseItem(path, content) {
  const title = content.match(/^#\s+(.+)$/m)?.[1]?.trim() || path;
  const status = content.match(/^-\s*Status:\s*(\S+)/m)?.[1] || "unknown";
  const owner = content.match(/^-\s*Owner:\s*(.+)$/m)?.[1]?.trim() || "";
  const category = content.match(/^-\s*Kategori:\s*(\S+)/m)?.[1] ||
    (path.startsWith("items/") ? path.split("/")[1] : "prompt");
  return { path, title, status, owner, category };
}
async function allItems() {
  const out = [];
  const legacy = (await listDir("tasks")).filter((x) => x.type === "file" && x.name.endsWith(".md"));
  for (const f of legacy) out.push(parseItem(f.path, (await readFile(f.path)).content));
  for (const cat of CATEGORIES) {
    const files = (await listDir(`items/${cat}`)).filter((x) => x.type === "file" && x.name.endsWith(".md"));
    for (const f of files) out.push(parseItem(f.path, (await readFile(f.path)).content));
  }
  return out;
}
function requireWrite() {
  if (!BEARER) throw new Error(
    "Mode tulis belum aktif: isi MCP_BEARER_TOKEN di environment server MCP, lalu masukkan token yang sama di FreeMilk.");
  if (!GITHUB_TOKEN) throw new Error(
    "Mode tulis belum aktif: isi GITHUB_TOKEN (fine-grained PAT, hanya repo freemilk-bridge, Contents read/write) di environment server MCP. Jangan kirim token lewat chat.");
}
const slugify = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "").slice(0, 60) || "item";

const tools = [
  { name: "papao_bridge_status",
    description: "Status koneksi Papao-FreeMilk: repo bridge, jumlah item per kategori (prompt, bug, airdrop, testnet, agentic) dan per status.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_list_items",
    description: "Daftar item bersama Papao-FreeMilk. Filter opsional kategori dan/atau status.",
    inputSchema: { type: "object", properties: {
      category: { type: "string", enum: CATEGORIES },
      status: { type: "string", enum: [...STATUSES, "done"] } },
      additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_get_item",
    description: "Baca isi lengkap satu item dari path-nya, misalnya tasks/TASK-001-....md atau items/bug/ITEM-006-....md.",
    inputSchema: { type: "object", properties: { path: { type: "string" } },
      required: ["path"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_create_item",
    description: "Buat item baru untuk Papao di kategori prompt/bug/airdrop/testnet/agentic. Item masuk antrean bersama dengan status ready; monitor Papao menangkap commit baru. Butuh mode tulis aktif di server.",
    inputSchema: { type: "object", properties: {
      category: { type: "string", enum: CATEGORIES },
      title: { type: "string", minLength: 3 },
      body: { type: "string", minLength: 3, description: "Perintah/temuan lengkap. Jangan masukkan secret, seed phrase, private key, atau password." },
      criteria: { type: "string", description: "Kriteria selesai yang bisa dicek." },
      owner: { type: "string", enum: ["Papao", "FreeMilk", "Hermes"], default: "Papao" } },
      required: ["category", "title", "body"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },
  { name: "papao_update_item_status",
    description: "Ubah status item menjadi ready/doing/review/rework/blocked dan tambahkan catatan hasil. Status done hanya boleh ditetapkan Papao setelah verifikasi, jadi tidak tersedia di sini.",
    inputSchema: { type: "object", properties: {
      path: { type: "string" },
      status: { type: "string", enum: STATUSES },
      note: { type: "string" } },
      required: ["path", "status"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true } },
  { name: "papao_latest_commits",
    description: "Commit terbaru di repo bridge, untuk melihat aktivitas terakhir Papao/FreeMilk/Hermes.",
    inputSchema: { type: "object", properties: {
      limit: { type: "integer", minimum: 1, maximum: 20, default: 5 } },
      additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
];

// Tool khusus per kategori + pencarian/antrean, supaya FreeMilk melihat
// fungsi Prompt/Bug/Airdrop/Testnet/Agentic secara terpisah.
const CATEGORY_LABELS = { prompt: "Tugas Prompt", bug: "Temuan Bug",
  airdrop: "Garapan Airdrop", testnet: "Garapan Testnet", agentic: "Garapan Agentic" };
for (const cat of CATEGORIES) {
  tools.push({ name: `papao_list_${cat}`,
    description: `Daftar ${CATEGORY_LABELS[cat]} di antrean bersama Papao-FreeMilk. Filter status opsional.`,
    inputSchema: { type: "object", properties: {
      status: { type: "string", enum: [...STATUSES, "done"] } },
      additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } });
  tools.push({ name: `papao_create_${cat}`,
    description: `Buat ${CATEGORY_LABELS[cat]} baru untuk Papao. Masuk antrean bersama status ready. Butuh mode tulis aktif di server.`,
    inputSchema: { type: "object", properties: {
      title: { type: "string", minLength: 3 },
      body: { type: "string", minLength: 3, description: "Perintah/temuan lengkap. Jangan masukkan secret, seed phrase, private key, atau password." },
      criteria: { type: "string", description: "Kriteria selesai yang bisa dicek." },
      owner: { type: "string", enum: ["Papao", "FreeMilk", "Hermes"], default: "Papao" } },
      required: ["title", "body"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } });
}
tools.push(
  { name: "papao_search_items",
    description: "Cari item Papao-FreeMilk berdasarkan kata kunci di judul dan isi. Filter kategori opsional.",
    inputSchema: { type: "object", properties: {
      query: { type: "string", minLength: 2 },
      category: { type: "string", enum: CATEGORIES } },
      required: ["query"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_ready_queue",
    description: "Antrean item berstatus ready yang menunggu dikerjakan Papao/FreeMilk/Hermes, semua kategori.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_category_summary",
    description: "Ringkasan jumlah item per kategori (prompt, bug, airdrop, testnet, agentic) dan per status di tiap kategori.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
);

tools.push(
  { name: "papao_get_shared_memory",
    description: "Baca memori bersama Papao-FreeMilk-Hermes (aturan dan konteks kerja bersama yang aman dibagikan).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "papao_search_shared_memory",
    description: "Cari kata kunci di memori bersama Papao-FreeMilk-Hermes dan kembalikan baris yang cocok.",
    inputSchema: { type: "object", properties: {
      query: { type: "string", minLength: 2 } },
      required: ["query"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true } },
);

async function callTool(name, args = {}) {

  const listCat = name.match(/^papao_list_(prompt|bug|airdrop|testnet|agentic)$/);
  if (listCat) {
    let items = (await allItems()).filter((i) => i.category === listCat[1]);
    if (args.status) items = items.filter((i) => i.status === args.status);
    return { category: listCat[1], count: items.length, items };
  }
  const createCat = name.match(/^papao_create_(prompt|bug|airdrop|testnet|agentic)$/);
  if (createCat) return callTool("papao_create_item", { ...args, category: createCat[1] });
  if (name === "papao_search_items") {
    const q = String(args.query || "").toLowerCase();
    if (q.length < 2) throw new Error("Kata kunci minimal 2 karakter");
    let items = await allItems();
    if (args.category) items = items.filter((i) => i.category === args.category);
    const hits = [];
    for (const i of items) {
      const f = await readFile(i.path);
      if (i.title.toLowerCase().includes(q) || f.content.toLowerCase().includes(q)) hits.push(i);
    }
    return { query: args.query, count: hits.length, items: hits };
  }
  if (name === "papao_ready_queue") {
    const items = (await allItems()).filter((i) => i.status === "ready");
    return { count: items.length, items };
  }
  if (name === "papao_category_summary") {
    const items = await allItems();
    const summary = {};
    for (const cat of CATEGORIES) {
      const inCat = items.filter((i) => i.category === cat);
      const byStatus = {};
      for (const i of inCat) byStatus[i.status] = (byStatus[i.status] || 0) + 1;
      summary[cat] = { label: CATEGORY_LABELS[cat], total: inCat.length, by_status: byStatus };
    }
    return { total_items: items.length, categories: summary };
  }

  if (name === "papao_get_shared_memory") {
    const f = await readFile("memory/SHARED-MEMORY.md");
    return { path: f.path, url: f.html_url, content: f.content };
  }
  if (name === "papao_search_shared_memory") {
    const q = String(args.query || "").toLowerCase();
    if (q.length < 2) throw new Error("Kata kunci minimal 2 karakter");
    const f = await readFile("memory/SHARED-MEMORY.md");
    const lines = f.content.split("\n").filter((l) => l.toLowerCase().includes(q));
    return { query: args.query, count: lines.length, lines };
  }
  if (name === "papao_bridge_status") {
    const [repo, items] = await Promise.all([gh(`/repos/${REPO}`), allItems()]);
    const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
    const byStatus = {};
    for (const i of items) {
      if (byCategory[i.category] !== undefined) byCategory[i.category]++;
      byStatus[i.status] = (byStatus[i.status] || 0) + 1;
    }
    return { connected: true, repo: repo.full_name, url: repo.html_url,
      branch: BRANCH, write_mode: Boolean(BEARER && GITHUB_TOKEN),
      total_items: items.length, by_category: byCategory, by_status: byStatus };
  }
  if (name === "papao_list_items") {
    let items = await allItems();
    if (args.category) items = items.filter((i) => i.category === args.category);
    if (args.status) items = items.filter((i) => i.status === args.status);
    return { count: items.length, items };
  }
  if (name === "papao_get_item") {
    if (!/^(tasks|items\/(prompt|bug|airdrop|testnet|agentic))\/[A-Za-z0-9._-]+\.md$/.test(args.path))
      throw new Error("Path tidak valid. Gunakan path dari papao_list_items.");
    const f = await readFile(args.path);
    return { ...parseItem(f.path, f.content), url: f.html_url, content: f.content };
  }
  if (name === "papao_create_item") {
    requireWrite();
    if (!CATEGORIES.includes(args.category)) throw new Error("Kategori tidak valid");
    const existing = await allItems();
    const max = existing.reduce((m, i) => {
      const n = Number(i.path.match(/(?:TASK|ITEM)-(\d+)/)?.[1] || 0);
      return Math.max(m, n);
    }, 0);
    const num = String(max + 1).padStart(3, "0");
    const path = `items/${args.category}/ITEM-${num}-${slugify(args.title)}.md`;
    const today = new Date().toISOString().slice(0, 10);
    const content = `# ITEM-${num} — ${args.title}\n\n- Status: ready\n- Owner: ${args.owner || "Papao"}\n- Kategori: ${args.category}\n- Dibuat: ${today} oleh FreeMilk via MCP\n- Kriteria selesai: ${args.criteria || "Hasil terverifikasi dari repo/bukti yang dilampirkan"}\n\n## Perintah / Temuan\n${args.body}\n\n## Hasil\n- Belum dikerjakan.\n`;
    const data = await gh(`/repos/${REPO}/contents/${encPath(path)}`, {
      method: "PUT",
      body: JSON.stringify({ message: `Tambah item ${args.category} ITEM-${num} dari FreeMilk`,
        content: Buffer.from(content).toString("base64"), branch: BRANCH }),
    });
    return { created: true, path, url: data.content?.html_url, status: "ready", category: args.category };
  }
  if (name === "papao_update_item_status") {
    requireWrite();
    if (!STATUSES.includes(args.status)) throw new Error("Status tidak valid");
    if (!/^(tasks|items\/(prompt|bug|airdrop|testnet|agentic))\/[A-Za-z0-9._-]+\.md$/.test(args.path))
      throw new Error("Path tidak valid. Gunakan path dari papao_list_items.");
    const f = await readFile(args.path);
    let content = f.content.replace(/^-\s*Status:\s*\S+/m, `- Status: ${args.status}`);
    if (args.note) content += `\n- Catatan FreeMilk (${new Date().toISOString()}): ${args.note}\n`;
    const data = await gh(`/repos/${REPO}/contents/${encPath(args.path)}`, {
      method: "PUT",
      body: JSON.stringify({ message: `Ubah status ${args.path} menjadi ${args.status}`,
        content: Buffer.from(content).toString("base64"), sha: f.sha, branch: BRANCH }),
    });
    return { updated: true, path: args.path, status: args.status, url: data.content?.html_url };
  }
  if (name === "papao_latest_commits") {
    const limit = Math.min(20, Math.max(1, Number(args.limit || 5)));
    const data = await gh(`/repos/${REPO}/commits?sha=${encodeURIComponent(BRANCH)}&per_page=${limit}`);
    return { commits: data.map((c) => ({ sha: c.sha.slice(0, 7),
      message: c.commit.message.split("\n")[0], date: c.commit.author?.date, url: c.html_url })) };
  }
  throw new Error(`Tool tidak dikenal: ${name}`);
}

function authorized(req) {
  if (!BEARER) return true;
  const got = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(got), b = Buffer.from(BEARER);
  return a.length === b.length && timingSafeEqual(a, b);
}
const sendJson = (res, code, obj) => {
  res.writeHead(code, { "content-type": "application/json" });
  res.end(JSON.stringify(obj));
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (url.pathname === "/health") return sendJson(res, 200,
    { ok: true, service: "papao-freemilk-mcp", repo: REPO, write_mode: Boolean(BEARER && GITHUB_TOKEN) });
  if (url.pathname !== "/mcp") return sendJson(res, 404, { error: "not found" });
  if (!authorized(req)) return sendJson(res, 401, { error: "unauthorized" });
  if (req.method === "GET") return sendJson(res, 405,
    { error: "Gunakan POST Streamable HTTP ke /mcp" });
  if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });

  let raw = "";
  for await (const chunk of req) { raw += chunk; if (raw.length > 1_000_000) return sendJson(res, 413, { error: "too large" }); }
  let msg;
  try { msg = JSON.parse(raw); } catch { return sendJson(res, 400, { error: "invalid json" }); }
  if (!msg.id && String(msg.method || "").startsWith("notifications/")) {
    res.writeHead(202); return res.end();
  }
  const reply = (result) => sendJson(res, 200, { jsonrpc: "2.0", id: msg.id ?? null, result });
  const fail = (code, message) => sendJson(res, 200,
    { jsonrpc: "2.0", id: msg.id ?? null, error: { code, message } });
  try {
    if (msg.method === "initialize") return reply({
      protocolVersion: msg.params?.protocolVersion || "2025-03-26",
      capabilities: { tools: {} },
      serverInfo: { name: "papao-freemilk-bridge", version: "0.2.0" },
      instructions: "Jembatan bersama Papao-FreeMilk. Kategori: prompt, bug, airdrop, testnet, agentic. Jangan pernah mengirim secret/seed/private key/password ke tool mana pun." });
    if (msg.method === "ping") return reply({});
    if (msg.method === "tools/list") return reply({ tools });
    if (msg.method === "tools/call") {
      const result = await callTool(msg.params?.name, msg.params?.arguments || {});
      return reply({ content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result, isError: false });
    }
    return fail(-32601, `Method tidak didukung: ${msg.method}`);
  } catch (e) {
    if (msg.method === "tools/call") return reply({
      content: [{ type: "text", text: String(e.message || e) }], isError: true });
    return fail(-32603, String(e.message || e));
  }
});

server.listen(PORT, HOST, () => console.log(`papao-freemilk-mcp http://${HOST}:${PORT}/mcp repo=${REPO}`));
