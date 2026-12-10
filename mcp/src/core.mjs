// Bagian murni MCP Papao-FreeMilk: parsing item, penulisan field,
// penomoran, dan pemeriksaan format. Tanpa jaringan, jadi bisa diuji.

export const CATEGORIES = ["prompt", "bug", "airdrop", "testnet", "agentic"];
export const STATUSES = ["ready", "doing", "review", "rework", "blocked"];
export const ALL_STATUSES = [...STATUSES, "done"];
export const AGENTS = ["Papao", "FreeMilk", "Hermes"];
export const CATEGORY_LABELS = {
  prompt: "Tugas Prompt",
  bug: "Temuan Bug",
  airdrop: "Garapan Airdrop",
  testnet: "Garapan Testnet",
  agentic: "Garapan Agentic",
};

// Satu agen macet = status doing dan file itemnya tidak disentuh commit
// selama STUCK_HOURS jam. Dua agen lain turun tangan otomatis.
export const STUCK_HOURS = 3;
export const RESCUE = {
  prompt: [
    "Hermes: tulis langkah teknis yang kurang, jalankan sampai bisa dibuktikan.",
    "FreeMilk: kerjakan versi paling kecil dulu supaya ada hasil yang bisa dicek.",
    "Papao: pecah kriteria selesai jadi dua bagian yang lebih kecil.",
  ],
  bug: [
    "Hermes: reproduksi ulang dengan PoC minimal, catat di langkah mana macet.",
    "FreeMilk: susun laporan + screenshot dari bukti yang sudah ada.",
    "Papao: kecilkan scope ke satu titik uji dan tetapkan bukti minimumnya.",
  ],
  airdrop: [
    "Hermes: cek tautan resmi + syarat, tulis persis syarat mana yang gagal.",
    "FreeMilk: buat tabel status tugas garapan dari bukti yang sudah terkumpul.",
    "Papao: putuskan lanjut, ganti kampanye, atau blocked.",
  ],
  testnet: [
    "Hermes: jalankan ulang langkah dari nol, catat error persis + hash terakhir.",
    "FreeMilk: kumpulkan hash + screenshot explorer jadi halaman bukti.",
    "Papao: pilih satu langkah terkecil yang harus dibuktikan lebih dulu.",
  ],
  agentic: [
    "Hermes: cek endpoint/dokumentasi dan biaya per langkah.",
    "FreeMilk: rekap biaya + tangkapan layar dashboard.",
    "Papao: tetapkan batas biaya baru yang lebih kecil atau blocked.",
  ],
};

export const MEMORY_PATH = "memory/SHARED-MEMORY.md";
export const READ_PATH =
  /^(?:tasks|items\/(?:prompt|bug|airdrop|testnet|agentic)|arsip\/(?:prompt|bug|airdrop|testnet|agentic))\/[A-Za-z0-9._-]+\.md$/;
export const WRITE_PATH =
  /^(?:tasks|items\/(?:prompt|bug|airdrop|testnet|agentic))\/[A-Za-z0-9._-]+\.md$/;

export function slugify(text) {
  return String(text).toLowerCase().normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "item";
}

export function field(content, name) {
  const match = content.match(new RegExp(`^-\\s*${name}:\\s*(.+)$`, "m"));
  return match ? match[1].trim() : "";
}

export function setField(content, name, value) {
  const line = `- ${name}: ${value}`;
  const existing = new RegExp(`^-\\s*${name}:.*$`, "m");
  if (existing.test(content)) return content.replace(existing, line);
  const rows = content.split("\n");
  let insertAt = -1;
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].trim() === "" && insertAt >= 0) break;
    if (/^-+\s*\S+:/.test(rows[i])) insertAt = i;
  }
  if (insertAt === -1) return content;
  rows.splice(insertAt + 1, 0, line);
  return rows.join("\n");
}

export function parseItem(path, content) {
  const match = path.match(/(?:^|\/)(ITEM|TASK)-(\d+)/);
  if (!match) return null; // README dan catatan bukan item
  const kind = match[1];
  const rawCategory = field(content, "Kategori") ||
    (path.startsWith("items/") ? path.split("/")[1] : "prompt");
  return {
    path,
    label: `${kind}-${match[2]}`,
    kind,
    number: Number(match[2]),
    title: (content.match(/^#\s+(.+)$/m)?.[1] || path.split("/").pop())
      .replace(/^(?:TASK|ITEM)-\d+\s*[—–-]\s*/, "").trim(),
    status: field(content, "Status") || "unknown",
    owner: field(content, "Owner"),
    category: CATEGORIES.includes(rawCategory) ? rawCategory : "prompt",
    parent: field(content, "Induk"),
    stage: field(content, "Tahap"),
    handoff: field(content, "Serah ke"),
    criteria: field(content, "Kriteria selesai"),
    created: field(content, "Dibuat"),
    verified: field(content, "Diverifikasi"),
  };
}

export function nextItemNumber(items) {
  const max = items.reduce((m, i) => Math.max(m, Number(i.number) || 0), 0);
  return String(max + 1).padStart(3, "0");
}

export function sectionBody(content, heading) {
  const rows = content.split("\n");
  const idx = rows.findIndex((l) => new RegExp(`^##\\s*${heading}\\s*$`, "i").test(l));
  if (idx === -1) return "";
  let end = rows.length;
  for (let i = idx + 1; i < rows.length; i++) {
    if (/^##\s/.test(rows[i])) { end = i; break; }
  }
  return rows.slice(idx + 1, end).join("\n").trim();
}

export function appendToSection(content, heading, lines) {
  const rows = content.split("\n");
  const idx = rows.findIndex((l) => new RegExp(`^##\\s*${heading}\\s*$`, "i").test(l));
  if (idx === -1) {
    while (rows.length && rows[rows.length - 1].trim() === "") rows.pop();
    return [...rows, "", `## ${heading}`, "", ...lines, ""].join("\n");
  }
  let end = rows.length;
  for (let i = idx + 1; i < rows.length; i++) {
    if (/^##\s/.test(rows[i])) { end = i; break; }
  }
  let insertAt = end;
  while (insertAt - 1 > idx && rows[insertAt - 1].trim() === "") insertAt--;
  return [...rows.slice(0, insertAt), ...lines, ...rows.slice(insertAt)].join("\n");
}

export function itemFile({ label, title, category, owner, body, criteria, induk, tahap, serah, date, sumber }) {
  const rows = [
    `# ${label} — ${title}`,
    "",
    "- Status: ready",
    `- Owner: ${owner || "Papao"}`,
    `- Kategori: ${category}`,
  ];
  if (induk) rows.push(`- Induk: ${induk}`);
  if (tahap) rows.push(`- Tahap: ${tahap}`);
  if (serah) rows.push(`- Serah ke: ${serah}`);
  rows.push(`- Dibuat: ${date} oleh ${sumber || "MCP"}`);
  rows.push(`- Kriteria selesai: ${criteria || "Hasil terverifikasi dari repo/bukti yang dilampirkan"}`);
  rows.push("", "## Perintah / Temuan", String(body || "").trim(), "",
    "## Bukti", "- Belum ada bukti.", "", "## Hasil", "- Belum dikerjakan.", "");
  return rows.join("\n");
}

export function lintItems(items, contentByPath = {}) {
  const issues = [];
  const seen = new Map();
  for (const item of items) {
    const content = contentByPath[item.path] || "";
    const problem = (text) => issues.push({ path: item.path, label: item.label, problem: text });
    if (!ALL_STATUSES.includes(item.status)) problem(`status tidak dikenal: ${item.status || "(kosong)"}`);
    if (item.status === "doing" && !item.owner) problem("doing tanpa Owner");
    if (item.status === "review" && !sectionBody(content, "Bukti")) problem("review tanpa isi ## Bukti");
    if (!item.criteria) problem("kriteria selesai kosong");
    if (/0x[0-9a-fA-F]{64}|BEGIN [A-Z ]*PRIVATE KEY/.test(content)) {
      problem("menyerupai kunci privat — hapus dari repo");
    }
    if (seen.has(item.label)) problem(`nomor dobel dengan ${seen.get(item.label)}`);
    else seen.set(item.label, item.path);
  }
  return issues;
}
