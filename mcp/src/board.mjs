// Penyusun papan bersama. Dipakai dua tempat supaya isinya selalu sama:
// - scripts/board.mjs (file di disk, dijalankan GitHub Actions)
// - tool papao_board (server MCP, membaca lewat API GitHub)

import { CATEGORIES, CATEGORY_LABELS, RESCUE, STUCK_HOURS, STATUSES } from "./core.mjs";

export function buildBoard({ items, silentByPath = {}, now = Date.now(), stuckHours = STUCK_HOURS }) {
  const stamp = new Date(now + 8 * 3600 * 1000).toISOString().replace("T", " ").slice(0, 16);

  const stuck = items
    .filter((item) => item.status === "doing")
    .map((item) => {
      const last = silentByPath[item.path];
      return { ...item, silent_hours: last == null ? null : Math.floor((now - last) / 3600000) };
    })
    .filter((item) => item.silent_hours !== null && item.silent_hours >= stuckHours);

  const byStatus = (status) => items.filter((item) => item.status === status);
  const line = (item) => `- ${[
    item.label,
    item.title,
    item.owner && `owner ${item.owner}`,
    item.stage && `tahap ${item.stage}`,
    item.handoff && `serah ${item.handoff}`,
    `\`${item.path}\``,
  ].filter(Boolean).join(" — ")}`;
  const block = (list, empty) => (list.length ? list.map(line).join("\n") : `- (${empty})`);

  const counts = Object.fromEntries(CATEGORIES.map((cat) => {
    const inCat = items.filter((item) => item.category === cat);
    return [cat, Object.fromEntries(
      [...STATUSES, "done"].map((s) => [s, inCat.filter((item) => item.status === s).length]),
    )];
  }));

  const rows = CATEGORIES.map((cat) => {
    const c = counts[cat];
    const total = Object.values(c).reduce((a, b) => a + b, 0);
    return `| ${CATEGORY_LABELS[cat]} | ${c.ready} | ${c.doing} | ${c.review} | ${c.rework} | ${c.blocked} | ${c.done} | ${total} |`;
  });

  const rescueBlock = stuck.length
    ? stuck.map((item) => [
      `- ${item.label} — ${item.title} — diam ${item.silent_hours} jam — owner ${item.owner || "belum diisi"} — \`${item.path}\``,
      "  Turun tangan otomatis, tanpa menunggu disuruh:",
      ...(RESCUE[item.category] || []).map((step) => `  - ${step}`),
    ].join("\n")).join("\n")
    : `- (tidak ada item doing yang diam ${stuckHours} jam atau lebih)`;

  const perCategory = CATEGORIES.map((cat) => {
    const inCat = items.filter((item) => item.category === cat);
    const body = inCat.length
      ? ["| Item | Status | Owner | Tahap | Judul |", "| --- | --- | --- | --- | --- |",
        ...inCat.map((item) =>
          `| ${item.label} | ${item.status} | ${item.owner || "-"} | ${item.stage || "-"} | ${item.title} |`)].join("\n")
      : "_Belum ada item._";
    return `### ${CATEGORY_LABELS[cat]} (\`${cat}\`)\n\n${body}`;
  });

  const markdown = `# Papan bersama Papao + Hermes + FreeMilk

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
    generated_at: new Date(now).toISOString(),
    total_items: items.length,
    stuck_hours: stuckHours,
    rescue: stuck.map((item) => ({
      path: item.path,
      label: item.label,
      owner: item.owner,
      silent_hours: item.silent_hours,
      actions: RESCUE[item.category] || [],
    })),
    categories: Object.fromEntries(CATEGORIES.map((cat) => [cat, {
      label: CATEGORY_LABELS[cat],
      counts: counts[cat],
      items: items.filter((item) => item.category === cat),
    }])),
  };

  return { markdown, json, stuck };
}
