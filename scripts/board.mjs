// Membuat papan bersama BOARD.md + BOARD.json dari file item.
// Dijalankan otomatis oleh .github/workflows/board.yml pada setiap push.
// Sumber kebenaran tetap file item; papan ini hanya ringkasan.

import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";

const CATEGORIES = ["prompt", "bug", "airdrop", "testnet", "agentic"];
const STATUSES = ["ready", "doing", "review", "rework", "blocked", "done"];
const LABELS = {
  prompt: "Tugas Prompt",
  bug: "Temuan Bug",
  airdrop: "Garapan Airdrop",
  testnet: "Garapan Testnet",
  agentic: "Garapan Agentic",
};

// Satu agen macet = status doing dan file itemnya tidak disentuh commit
// selama STUCK_HOURS jam. Dua agen lain wajib turun tangan otomatis.
const STUCK_HOURS = 3;
const RESCUE = {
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
    "FreeMilk: kumpulkan hash + screenshot explorer yang sudah ada jadi halaman bukti.",
    "Papao: pilih satu langkah terkecil yang harus dibuktikan lebih dulu.",
  ],
  agentic: [
    "Hermes: cek endpoint/dokumentasi dan biaya per langkah.",
    "FreeMilk: rekap biaya + tangkapan layar dashboard.",
    "Papao: tetapkan batas biaya baru yang lebih kecil atau blocked.",
  ],
};

function lastCommitMs(path) {
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%ct", "--", path], { encoding: "utf8" }).trim();
    return out ? Number(out) * 1000 : null;
  } catch {
    return null; // tanpa riwayat git, deteksi macet dilewati
  }
}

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

// Item doing yang file-nya tidak disentuh commit selama STUCK_HOURS jam
// dianggap macet; dua agen lain otomatis dipanggil di bawah.
const now = Date.now();
const stuck = byStatus("doing")
  .map((i) => {
    const last = lastCommitMs(i.path);
    return { ...i, silent_hours: last === null ? null : Math.floor((now - last) / 3600000) };
  })
  .filter((i) => i.silent_hours !== null && i.silent_hours >= STUCK_HOURS);

const rescueBlock = stuck.length
  ? stuck.map((i) => [
    `- ${i.label} — ${i.title} — diam ${i.silent_hours} jam — owner ${i.owner || "belum diisi"} — \`${i.path}\``,
    "  Turun tangan otomatis, tanpa menunggu disuruh:",
    ...RESCUE[i.category].map((step) => `  - ${step}`),
  ].join("\n")).join("\n")
  : `- (tidak ada item doing yang diam ${STUCK_HOURS} jam atau lebih)`;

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

## Bantuan otomatis (satu agen macet)

${rescueBlock}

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
  stuck_hours: STUCK_HOURS,
  rescue: stuck.map((i) => ({
    path: i.path,
    label: i.label,
    owner: i.owner,
    silent_hours: i.silent_hours,
    actions: RESCUE[i.category],
  })),
  categories: Object.fromEntries(CATEGORIES.map((cat) => [cat, {
    label: LABELS[cat],
    counts: counts[cat],
    items: items.filter((i) => i.category === cat),
  }])),
};

writeFileSync("BOARD.md", md);
writeFileSync("BOARD.json", `${JSON.stringify(json, null, 2)}\n`);
console.log(`BOARD.md + BOARD.json ditulis: ${items.length} item.`);
