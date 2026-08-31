import { spawn } from "child_process";

export async function detectRunningAgents() {
  return new Promise<any[]>((resolve) => {
    const ps = spawn("ps", ["-eo", "pid,args"]);
    let output = "";
    ps.stdout.on("data", (d) => { output += d.toString(); });
    ps.on("close", () => {
      const lines = output.split("\n");
      const detected = [];
      for (const l of lines) {
        const lower = l.toLowerCase();
        if (lower.includes("grep") || lower.includes("check_processes") || lower.includes("agent-deck/server")) continue;
        if (lower.includes("pi-coding-agent") || lower.includes("pi ") || lower.includes("/bin/pi")) {
          detected.push({ type: "pi", name: "Pi Coding Agent", pid: l.trim().split(" ")[0] });
        }
        if (lower.includes("claude") && !lower.includes("chromium")) {
          detected.push({ type: "claude-code", name: "Claude Code", pid: l.trim().split(" ")[0] });
        }
        if (lower.includes("cursor") && !lower.includes("chromium")) {
          detected.push({ type: "cursor", name: "Cursor IDE", pid: l.trim().split(" ")[0] });
        }
        if (lower.includes("antigravity")) {
          detected.push({ type: "antigravity", name: "Antigravity", pid: l.trim().split(" ")[0] });
        }
        if (lower.includes("opencode")) {
          detected.push({ type: "opencode", name: "OpenCode", pid: l.trim().split(" ")[0] });
        }
      }
      resolve(detected);
    });
  });
}

if (import.meta.main) {
  const d = await detectRunningAgents();
  console.log("Detected running agents:", d);
}
