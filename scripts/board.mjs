// Membuat papan bersama BOARD.md + BOARD.json dari file item.
// Dijalankan otomatis oleh .github/workflows/board.yml pada setiap push.
// Sumber kebenaran tetap file item; papan ini hanya ringkasan.

import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";

const CATEGORIES = ["prompt", "bug", "airdrop", "testnet", "agentic"];
const STATUSES = ["ready", "doing", "review", "rework", "blocked", "done"];
const LABELS = {
  prompt: "Tugas Prompt",
  bug: "Temuan Bug",
  airdrop: "Garapan Airdrop",
  testnet: "Garapan Testnet",
  agentic: "Garapan Agentic",
};

function listFiles(dir) {
  try {
    return readdirSync(dir)
      .filter((name) => name.endsWith(".md"))
      .filter((name) => statSync(`${dir}/${name}`).isFile())
      .map((name) => `${dir}/${name}`);
  } catch {
    return [];
  }
}

function field(content, name) {
  const match = content.match(new RegExp(`^-\\s*${name}:\\s*(.+)$`, "m"));
  return match ? match[1].trim() : "";
}

function parseItem(path) {
  // README, catatan, dan file tanpa nomor TASK/ITEM bukan item.
  if (!/(?:TASK|ITEM)-\d+/.test(path)) return null;
  const content = readFileSync(path, "utf8");
  const name = path.split("/").pop();
  const id = path.match(/(?:TASK|ITEM)-(\d+)/)[1];
  const kind = path.startsWith("tasks/") ? "TASK" : "ITEM";
  const category = field(content, "Kategori") ||
    (path.startsWith("items/") ? path.split("/")[1] : "prompt");
  return {
    path,
    label: `${kind}-${id}`,
    number: Number(id),
    title: (content.match(/^#\s+(.+)$/m)?.[1] || name).replace(/^(?:TASK|ITEM)-\d+\s*[—-]\s*/, "").trim(),
    status: field(content, "Status") || "unknown",
    owner: field(content, "Owner"),
    category: CATEGORIES.includes(category) ? category : "prompt",
    parent: field(content, "Induk"),
    stage: field(content, "Tahap"),
    handoff: field(content, "Serah ke"),
  };
}

function collect() {
  const paths = [...listFiles("tasks")];
  for (const cat of CATEGORIES) paths.push(...listFiles(`items/${cat}`));
  return paths.map(parseItem).filter(Boolean)
    .sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || a.number - b.number);
}

const items = collect();
const stamp = new Date(Date.now() + 8 * 3600 * 1000).toISOString().replace("T", " ").slice(0, 16);

const byStatus = (status) => items.filter((i) => i.status === status);
const line = (i) => {
  const bits = [i.label, i.title, i.owner && `owner ${i.owner}`,
    i.stage && `tahap ${i.stage}`, i.handoff && `serah ${i.handoff}`, `\`${i.path}\``];
  return `- ${bits.filter(Boolean).join(" — ")}`;
};
const block = (list, empty) => (list.length ? list.map(line).join("\n") : `- (${empty})`);

const counts = Object.fromEntries(CATEGORIES.map((cat) => {
  const inCat = items.filter((i) => i.category === cat);
  return [cat, Object.fromEntries(STATUSES.map((s) => [s, inCat.filter((i) => i.status === s).length]))];
}));

const rows = CATEGORIES.map((cat) => {
  const c = counts[cat];
  const total = Object.values(c).reduce((a, b) => a + b, 0);
  return `| ${LABELS[cat]} | ${c.ready} | ${c.doing} | ${c.review} | ${c.rework} | ${c.blocked} | ${c.done} | ${total} |`;
});

const perCategory = CATEGORIES.map((cat) => {
  const inCat = items.filter((i) => i.category === cat);
  const body = inCat.length
    ? ["| Item | Status | Owner | Tahap | Judul |", "| --- | --- | --- | --- | --- |",
      ...inCat.map((i) => `| ${i.label} | ${i.status} | ${i.owner || "-"} | ${i.stage || "-"} | ${i.title} |`)].join("\n")
    : "_Belum ada item._";
  return `### ${LABELS[cat]} (\`${cat}\`)\n\n${body}`;
});

const md = `# Papan bersama Papao + Hermes + FreeMilk

Dibuat otomatis oleh \`scripts/board.mjs\` — jangan diedit tangan.
Sumber kebenaran tetap file item di \`tasks/\` dan \`items/<kategori>/\`.

Diperbarui: ${stamp} WITA — ${items.length} item.

## Ringkasan

| Kategori | ready | doing | review | rework | blocked | done | jumlah |
| --- | --- | --- | --- | --- | --- | --- | --- |
${rows.join("\n")}

## Sedang dikerjakan

${block(byStatus("doing"), "tidak ada")}

## Antrean siap

${block(byStatus("ready"), "kosong")}

## Menunggu Papao verifikasi

${block(byStatus("review"), "kosong")}

## Butuh keputusan Prawira

${block(byStatus("blocked"), "tidak ada")}

## Perlu dikerjakan ulang

${block(byStatus("rework"), "tidak ada")}

## Item per kategori

${perCategory.join("\n\n")}
`;

const json = {
  generated_at: new Date().toISOString(),
  total_items: items.length,
  categories: Object.fromEntries(CATEGORIES.map((cat) => [cat, {
    label: LABELS[cat],
    counts: counts[cat],
    items: items.filter((i) => i.category === cat),
  }])),
};

writeFileSync("BOARD.md", md);
writeFileSync("BOARD.json", `${JSON.stringify(json, null, 2)}\n`);
console.log(`BOARD.md + BOARD.json ditulis: ${items.length} item.`);
