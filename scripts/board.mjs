// Membuat papan bersama BOARD.md + BOARD.json dari file item di disk.
// Dijalankan otomatis oleh .github/workflows/board.yml pada setiap push.
// Sumber kebenaran tetap file item; papan ini hanya ringkasan.
// Penyusunnya sama dengan tool papao_board (mcp/src/board.mjs).

import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { CATEGORIES, parseItem } from "../mcp/src/core.mjs";
import { buildBoard } from "../mcp/src/board.mjs";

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

function lastCommitMs(path) {
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%ct", "--", path], { encoding: "utf8" }).trim();
    return out ? Number(out) * 1000 : null;
  } catch {
    return null; // tanpa riwayat git, deteksi macet dilewati
  }
}

const paths = [...listFiles("tasks")];
for (const category of CATEGORIES) paths.push(...listFiles(`items/${category}`));

const items = paths
  .map((path) => parseItem(path, readFileSync(path, "utf8")))
  .filter(Boolean)
  .sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || a.number - b.number);

const silentByPath = {};
for (const item of items.filter((one) => one.status === "doing")) {
  const ms = lastCommitMs(item.path);
  if (ms) silentByPath[item.path] = ms;
}

const { markdown, json, stuck } = buildBoard({ items, silentByPath });

writeFileSync("BOARD.md", markdown);
writeFileSync("BOARD.json", `${JSON.stringify(json, null, 2)}\n`);
console.log(`BOARD.md + BOARD.json ditulis: ${items.length} item, ${stuck.length} macet.`);
