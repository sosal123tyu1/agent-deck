// AgentDeck High-Performance Live Session Parser & Broadcast Engine
import { serve } from "bun";
import * as fs from "fs";
import * as path from "path";
import { spawn } from "child_process";

const PORT = 3456;
const HTML_FILE = path.join(import.meta.dir, "public", "index.html");

const connectedClients = new Set<any>();

export interface LiveFeedItem {
  id: string;
  type: "toolCall" | "toolResult" | "thinking" | "assistantText" | "userPrompt";
  toolName?: string;
  agent: string;
  role: "arch" | "coder" | "qa" | "sec" | "devops";
  icon: string;
  color: string;
  tag: string;
  humanText: string;
  rawDetails: string;
  tokensTotal?: number;
  model?: string;
  timestamp: string;
}

const liveFeedHistory: LiveFeedItem[] = [];
let latestTotalTokens = 0;
let latestModel = "ag/gemini-3.7-flash-high";
let totalOperations = 0;

// Broadcast payload to all open web clients
export function broadcast(payload: any) {
  const msg = JSON.stringify(payload);
  for (const client of connectedClients) {
    try {
      client.send(msg);
    } catch (e) {
      connectedClients.delete(client);
    }
  }
}

function escapeHtml(str: string): string {
  if (!str) return "";
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function humanizeAgentOperation(c: any): { humanText: string; icon: string; color: string; tag: string; role: any } {
  const name = c.name || "";
  const args = c.arguments || {};

  if (name === "bash") {
    const cmd = String(args.command || "");
    if (cmd.includes("cargo test") || cmd.includes("bun test") || cmd.includes("pytest")) {
      return {
        humanText: `🧪 <strong>Запустил тесты:</strong> <code class="text-emerald-300 font-mono">${escapeHtml(cmd)}</code>`,
        icon: "shield-check",
        color: "emerald",
        tag: "TESTS",
        role: "qa"
      };
    } else if (cmd.includes("build") || cmd.includes("bun run build")) {
      return {
        humanText: `⚡ <strong>Компилирует и собирает проект:</strong> <code class="text-violet-300 font-mono">${escapeHtml(cmd)}</code>`,
        icon: "cpu",
        color: "violet",
        tag: "BUILD",
        role: "coder"
      };
    } else if (cmd.includes("git")) {
      return {
        humanText: `🚀 <strong>Выполняет Git команду:</strong> <code class="text-cyan-300 font-mono">${escapeHtml(cmd)}</code>`,
        icon: "git-commit",
        color: "cyan",
        tag: "GIT",
        role: "coder"
      };
    } else if (cmd.includes("ps") || cmd.includes("grep") || cmd.includes("lsof") || cmd.includes("curl")) {
      return {
        humanText: `🔍 <strong>Сканирует систему и процессы:</strong> <code class="text-slate-200 font-mono">${escapeHtml(cmd.slice(0, 160))}</code>`,
        icon: "terminal",
        color: "cyan",
        tag: "SCAN",
        role: "devops"
      };
    } else {
      return {
        humanText: `⚡ <strong>Выполняет терминальную команду:</strong> <code class="text-slate-200 font-mono">${escapeHtml(cmd.slice(0, 160))}</code>`,
        icon: "terminal",
        color: "cyan",
        tag: "BASH",
        role: "coder"
      };
    }
  } else if (name === "read") {
    const p = String(args.path || "");
    return {
      humanText: `📖 <strong>Читает и анализирует файл:</strong> <code class="text-cyan-300 font-mono">${escapeHtml(p)}</code>`,
      icon: "file-search",
      color: "cyan",
      tag: "READ FILE",
      role: "arch"
    };
  } else if (name === "write") {
    const p = String(args.path || "");
    return {
      humanText: `📄 <strong>Создает или полностью обновляет файл:</strong> <code class="text-amber-300 font-mono">${escapeHtml(p)}</code>`,
      icon: "file-plus",
      color: "amber",
      tag: "WRITE",
      role: "coder"
    };
  } else if (name === "edit") {
    const p = String(args.path || "");
    const editsCount = Array.isArray(args.edits) ? args.edits.length : 1;
    return {
      humanText: `📝 <strong>Точечно модифицирует файл:</strong> <code class="text-violet-300 font-mono">${escapeHtml(p)}</code> <span class="text-xs text-slate-400 font-mono">(${editsCount} edits)</span>`,
      icon: "file-edit",
      color: "violet",
      tag: "CODE EDIT",
      role: "coder"
    };
  }

  return {
    humanText: `⚙️ <strong>Вызывает тул ${escapeHtml(name)}:</strong> <code class="text-slate-300 font-mono">${escapeHtml(JSON.stringify(args).slice(0, 120))}</code>`,
    icon: "activity",
    color: "violet",
    tag: name.toUpperCase(),
    role: "coder"
  };
}

// ------------------------------------------------------------------
// Live JSONL Session Parser
// ------------------------------------------------------------------
let activeSessionPath: string | null = null;
let lastBytesRead = 0;

function findLatestPiSession(): string | null {
  const dirs = [
    "/home/cent127/.pi/agent/sessions/--home-cent127--",
    "/home/cent127/.claude/sessions"
  ];
  let bestFile: string | null = null;
  let bestMtime = 0;

  for (const d of dirs) {
    if (!fs.existsSync(d)) continue;
    try {
      const files = fs.readdirSync(d);
      for (const f of files) {
        if (!f.endsWith(".jsonl")) continue;
        const full = path.join(d, f);
        const stat = fs.statSync(full);
        if (stat.mtimeMs > bestMtime) {
          bestMtime = stat.mtimeMs;
          bestFile = full;
        }
      }
    } catch (e) {}
  }
  return bestFile;
}

function processChunk(chunk: string) {
  const lines = chunk.split("\n");
  for (const l of lines) {
    if (!l.trim()) continue;
    try {
      const item = JSON.parse(l);
      const msg = item.message;
      if (!msg) continue;

      const role = msg.role;
      const timestamp = item.timestamp ? new Date(item.timestamp).toLocaleTimeString() : new Date().toLocaleTimeString();

      if (item.model) latestModel = item.model;
      if (item.usage?.totalTokens) latestTotalTokens = item.usage.totalTokens;

      if (role === "assistant") {
        const contents = Array.isArray(msg.content) ? msg.content : [];
        for (const c of contents) {
          if (c.type === "thinking") {
            const rawThinking = String(c.thinking || "").trim();
            if (rawThinking.length > 5) {
              const preview = rawThinking.split("\n")[0].slice(0, 200);
              const ev: LiveFeedItem = {
                id: Math.random().toString(36).slice(2),
                type: "thinking",
                agent: "Pi Autonomous Core",
                role: "arch",
                icon: "brain-circuit",
                color: "violet",
                tag: "THOUGHT",
                humanText: `💭 <span class="text-slate-400 italic">Ход мыслей агента:</span> <span class="text-slate-200">«${escapeHtml(preview)}${rawThinking.length > 200 ? "..." : ""}»</span>`,
                rawDetails: rawThinking,
                tokensTotal: latestTotalTokens,
                model: latestModel,
                timestamp
              };
              liveFeedHistory.unshift(ev);
              if (liveFeedHistory.length > 150) liveFeedHistory.pop();
              broadcast({ type: "LIVE_ACTION", event: ev, totalTokens: latestTotalTokens, totalOps: totalOperations, model: latestModel });
            }
          } else if (c.type === "toolCall") {
            totalOperations++;
            const info = humanizeAgentOperation(c);
            const ev: LiveFeedItem = {
              id: c.id || Math.random().toString(36).slice(2),
              type: "toolCall",
              toolName: c.name,
              agent: "Pi Engine (Active Executor)",
              role: info.role,
              icon: info.icon,
              color: info.color,
              tag: info.tag,
              humanText: info.humanText,
              rawDetails: JSON.stringify(c.arguments || {}, null, 2),
              tokensTotal: latestTotalTokens,
              model: latestModel,
              timestamp
            };
            liveFeedHistory.unshift(ev);
            if (liveFeedHistory.length > 150) liveFeedHistory.pop();
            broadcast({ type: "LIVE_ACTION", event: ev, totalTokens: latestTotalTokens, totalOps: totalOperations, model: latestModel });
          } else if (c.type === "text" && String(c.text || "").trim().length > 0) {
            const textPreview = String(c.text).trim().split("\n")[0].slice(0, 160);
            const ev: LiveFeedItem = {
              id: Math.random().toString(36).slice(2),
              type: "assistantText",
              agent: "Pi Assistant",
              role: "arch",
              icon: "message-square",
              color: "emerald",
              tag: "RESPONSE",
              humanText: `💬 <span class="text-emerald-300 font-semibold">Ответ пользователю:</span> «${escapeHtml(textPreview)}${c.text.length > 160 ? "..." : ""}»`,
              rawDetails: c.text,
              tokensTotal: latestTotalTokens,
              model: latestModel,
              timestamp
            };
            liveFeedHistory.unshift(ev);
            if (liveFeedHistory.length > 150) liveFeedHistory.pop();
            broadcast({ type: "LIVE_ACTION", event: ev, totalTokens: latestTotalTokens, totalOps: totalOperations, model: latestModel });
          }
        }
      } else if (role === "user") {
        const text = msg.content?.[0]?.text || "";
        if (text) {
          const ev: LiveFeedItem = {
            id: Math.random().toString(36).slice(2),
            type: "userPrompt",
            agent: "User",
            role: "arch",
            icon: "user",
            color: "cyan",
            tag: "PROMPT",
            humanText: `👤 <strong>Запрос пользователя:</strong> «${escapeHtml(text.slice(0, 160))}${text.length > 160 ? "..." : ""}»`,
            rawDetails: text,
            tokensTotal: latestTotalTokens,
            model: latestModel,
            timestamp
          };
          liveFeedHistory.unshift(ev);
          if (liveFeedHistory.length > 150) liveFeedHistory.pop();
          broadcast({ type: "LIVE_ACTION", event: ev, totalTokens: latestTotalTokens, totalOps: totalOperations, model: latestModel });
        }
      }
    } catch (e) {}
  }
}

function pollActiveSession() {
  const latest = findLatestPiSession();
  if (latest && latest !== activeSessionPath) {
    activeSessionPath = latest;
    console.log(`[AgentDeck] Attaching to live session: ${path.basename(latest)}`);
    const stat = fs.statSync(latest);
    // Read last 60KB to immediately populate live feed history
    lastBytesRead = Math.max(0, stat.size - 60000);
  }

  if (activeSessionPath && fs.existsSync(activeSessionPath)) {
    try {
      const stat = fs.statSync(activeSessionPath);
      if (stat.size > lastBytesRead) {
        const fd = fs.openSync(activeSessionPath, "r");
        const buf = Buffer.alloc(stat.size - lastBytesRead);
        fs.readSync(fd, buf, 0, buf.length, lastBytesRead);
        fs.closeSync(fd);
        lastBytesRead = stat.size;
        processChunk(buf.toString("utf-8"));
      }
    } catch (e) {}
  }
}

// Initial poll + interval
pollActiveSession();
setInterval(pollActiveSession, 250);

// ------------------------------------------------------------------
// Real System Process Detector
// ------------------------------------------------------------------
export async function getRealAgentProcesses(): Promise<{ envs: Array<{ id: string; name: string; type: string; icon: string; color: string; count: number; active: boolean }>; totalLive: number }> {
  return new Promise((resolve) => {
    const ps = spawn("ps", ["-eo", "pid,args"]);
    let out = "";
    ps.stdout.on("data", (d) => { out += d.toString(); });
    ps.on("close", () => {
      const lines = out.split("\n");
      let piCount = 0;
      let antigravityCount = 0;
      let claudeCount = 0;
      let opencodeCount = 0;
      let cursorCount = 0;
      let windsurfCount = 0;
      let aiderCount = 0;
      let openhandsCount = 0;

      for (const l of lines) {
        const lower = l.toLowerCase();
        if (lower.includes("grep") || lower.includes("agent-deck/server") || lower.includes("check_processes")) continue;
        
        // Exact matching logic
        if (lower.includes("/bin/pi") || lower.includes("pi-coding-agent") || lower.match(/\bpi\b/)) {
          if (!lower.includes("pipewire")) piCount++;
        }
        if (lower.includes("antigravity-proxy") || lower.includes("antigravity")) antigravityCount++;
        if (lower.includes("anthropic-proxy") || (lower.includes("claude") && !lower.includes("chromium") && !lower.includes("brave"))) claudeCount++;
        if (lower.includes("opencode") && !lower.includes("chromium")) opencodeCount++;
        if (lower.includes("cursor") && !lower.includes("chromium")) cursorCount++;
        if (lower.includes("windsurf") && !lower.includes("chromium")) windsurfCount++;
        if (lower.includes("aider")) aiderCount++;
        if (lower.includes("openhands")) openhandsCount++;
      }

      const envs = [
        { id: "pi", name: "Pi Coding Agent", type: "Active CLI Engine", icon: "orbit", color: "emerald", count: piCount, active: true },
        { id: "antigravity", name: "Antigravity", type: "Memory-Graph", icon: "brain", color: "violet", count: antigravityCount, active: antigravityCount > 0 },
        { id: "claude-code", name: "Claude Code", type: "Terminal Agent", icon: "terminal", color: "violet", count: claudeCount, active: claudeCount > 0 },
        { id: "opencode", name: "OpenCode Interpreter", type: "Code Core", icon: "terminal-square", color: "cyan", count: opencodeCount, active: opencodeCount > 0 },
        { id: "cursor", name: "Cursor IDE", type: "Composer", icon: "code", color: "cyan", count: cursorCount, active: cursorCount > 0 },
        { id: "windsurf", name: "Windsurf", type: "Cascade AI", icon: "wind", color: "cyan", count: windsurfCount, active: windsurfCount > 0 },
        { id: "aider", name: "Aider CLI", type: "Pair Dev", icon: "message-square-code", color: "amber", count: aiderCount, active: aiderCount > 0 },
        { id: "openhands", name: "OpenHands", type: "Autonomous Worker", icon: "bot", color: "rose", count: openhandsCount, active: openhandsCount > 0 },
      ];

      const totalLive = envs.filter(e => e.count > 0).length;
      resolve({ envs, totalLive });
    });
  });
}

// ------------------------------------------------------------------
// Web Server
// ------------------------------------------------------------------
if (import.meta.main) {
  const server = serve({
    port: PORT,
    fetch(req, server) {
      const url = new URL(req.url);

      if (url.pathname === "/ws") {
        const upgraded = server.upgrade(req);
        if (upgraded) return undefined;
        return new Response("WebSocket upgrade failed", { status: 400 });
      }

      if (url.pathname === "/api/discovery") {
        return (async () => {
          const proc = await getRealAgentProcesses();
          return Response.json({
            environments: proc.envs,
            activeCount: proc.totalLive,
            sessionFile: activeSessionPath ? path.basename(activeSessionPath) : null,
            totalTokens: latestTotalTokens,
            totalOps: totalOperations,
            model: latestModel,
            history: liveFeedHistory.slice(0, 60)
          });
        })();
      }

      if (url.pathname === "/" || url.pathname === "/index.html") {
        const html = fs.readFileSync(HTML_FILE, "utf8");
        return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
      }

      return new Response("Not Found", { status: 404 });
    },
    websocket: {
      async open(ws) {
        connectedClients.add(ws);
        const proc = await getRealAgentProcesses();
        ws.send(JSON.stringify({
          type: "INITIAL_DISCOVERY",
          environments: proc.envs,
          activeCount: proc.totalLive,
          sessionFile: activeSessionPath ? path.basename(activeSessionPath) : null,
          totalTokens: latestTotalTokens,
          totalOps: totalOperations,
          model: latestModel,
          history: liveFeedHistory.slice(0, 60)
        }));
      },
      message() {},
      close(ws) {
        connectedClients.delete(ws);
      },
    },
  });

  console.log(`🚀 AgentDeck Production Stream Engine active on http://localhost:${PORT}`);
}

