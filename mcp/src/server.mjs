import http from "node:http";
import { timingSafeEqual } from "node:crypto";
import { createGithub } from "./github.mjs";
import { createTools } from "./tools.mjs";
import { STUCK_HOURS } from "./core.mjs";

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "127.0.0.1";
const REPO = process.env.BRIDGE_REPO || "Prawira97/freemilk-bridge";
const BRANCH = process.env.BRIDGE_BRANCH || "main";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "";
const BEARER = process.env.MCP_BEARER_TOKEN || "";
const VERSION = "0.3.0";

// Tanpa bearer token server hanya boleh mode baca (repo publik).
// Mode tulis mewajibkan bearer token + GITHUB_TOKEN, dicek di requireWrite().
const WRITE_MODE = Boolean(BEARER && GITHUB_TOKEN);

const client = createGithub({ repo: REPO, branch: BRANCH, token: GITHUB_TOKEN });
const { tools, callTool } = createTools({ client, branch: BRANCH, writeMode: WRITE_MODE });

function authorized(req) {
  if (!BEARER) return true;
  const got = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(got);
  const b = Buffer.from(BEARER);
  return a.length === b.length && timingSafeEqual(a, b);
}

const sendJson = (res, code, obj) => {
  res.writeHead(code, { "content-type": "application/json" });
  res.end(JSON.stringify(obj));
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (url.pathname === "/health") {
    return sendJson(res, 200, {
      ok: true, service: "papao-freemilk-mcp", version: VERSION,
      repo: REPO, write_mode: WRITE_MODE, tools_total: tools.length, stuck_hours: STUCK_HOURS,
    });
  }
  if (url.pathname !== "/mcp") return sendJson(res, 404, { error: "not found" });
  if (!authorized(req)) return sendJson(res, 401, { error: "unauthorized" });
  if (req.method === "GET") return sendJson(res, 405, { error: "Gunakan POST Streamable HTTP ke /mcp" });
  if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });

  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 1_000_000) return sendJson(res, 413, { error: "too large" });
  }
  let msg;
  try {
    msg = JSON.parse(raw);
  } catch {
    return sendJson(res, 400, { error: "invalid json" });
  }
  if (!msg.id && String(msg.method || "").startsWith("notifications/")) {
    res.writeHead(202);
    return res.end();
  }

  const reply = (result) => sendJson(res, 200, { jsonrpc: "2.0", id: msg.id ?? null, result });
  const fail = (code, message) =>
    sendJson(res, 200, { jsonrpc: "2.0", id: msg.id ?? null, error: { code, message } });

  try {
    if (msg.method === "initialize") {
      return reply({
        protocolVersion: msg.params?.protocolVersion || "2025-03-26",
        capabilities: { tools: {} },
        serverInfo: { name: "papao-freemilk-bridge", version: VERSION },
        instructions: [
          "Jembatan bersama Papao-FreeMilk-Hermes. Kategori: prompt, bug, airdrop, testnet, agentic.",
          "Alur: papao_ready_queue -> papao_claim_item atau papao_claim_next -> kerja -> papao_add_note lalu",
          "papao_handoff_item -> papao_verify_item oleh Papao. Item macet: papao_stuck_items, bantuan otomatis di papao_board.",
          "Jangan pernah mengirim secret, seed phrase, private key, password, token, atau API key ke tool mana pun.",
        ].join(" "),
      });
    }
    if (msg.method === "ping") return reply({});
    if (msg.method === "tools/list") return reply({ tools });
    if (msg.method === "tools/call") {
      const result = await callTool(msg.params?.name, msg.params?.arguments || {});
      return reply({
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result,
        isError: false,
      });
    }
    return fail(-32601, `Method tidak didukung: ${msg.method}`);
  } catch (error) {
    if (msg.method === "tools/call") {
      return reply({
        content: [{ type: "text", text: String(error.message || error) }],
        isError: true,
      });
    }
    return fail(-32603, String(error.message || error));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`papao-freemilk-mcp ${VERSION} http://${HOST}:${PORT}/mcp repo=${REPO} tools=${tools.length} write=${WRITE_MODE}`);
});
