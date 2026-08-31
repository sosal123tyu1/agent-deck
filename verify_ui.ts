import WebSocket from "ws";
import * as fs from "fs";

async function verifyAgentDeck() {
  const versionResp = await fetch("http://localhost:9222/json/version");
  const { webSocketDebuggerUrl } = await versionResp.json();
  const ws = new WebSocket(webSocketDebuggerUrl);
  await new Promise((resolve) => ws.once("open", resolve));

  console.log("Navigating browser to AgentDeck on http://localhost:3456...");
  const target = await send(ws, 1, "Target.createTarget", { url: "http://localhost:3456" });
  const { targetId } = target.result;

  const attach = await send(ws, 2, "Target.attachToTarget", { targetId, flatten: true });
  const { sessionId } = attach.result;

  await send(ws, 3, "Page.enable", {}, sessionId);
  await new Promise((r) => setTimeout(r, 4000));

  const shot = await send(ws, 4, "Page.captureScreenshot", { format: "png" }, sessionId);
  fs.writeFileSync("/tmp/agent_deck_shot.png", Buffer.from(shot.result.data, "base64"));
  console.log("AgentDeck screenshot captured to /tmp/agent_deck_shot.png");

  const metrics = await send(ws, 5, "Runtime.evaluate", {
    expression: `
      (() => ({
        title: document.title,
        agentsCount: document.querySelectorAll('#agents-container > div').length,
        feedItemsCount: document.querySelectorAll('#live-feed > div').length,
        statusText: document.getElementById('swarm-status')?.innerText,
        tokensBurned: document.getElementById('total-tokens')?.innerText
      }))()
    `,
    returnByValue: true
  }, sessionId);

  console.log("Mission Control Telemetry:", JSON.stringify(metrics.result.result.value, null, 2));

  await send(ws, 6, "Target.closeTarget", { targetId });
  ws.close();
}

function send(ws: WebSocket, id: number, method: string, params: any = {}, sessionId?: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const handler = (data: WebSocket.Data) => {
      const msg = JSON.parse(data.toString());
      if (msg.id === id) {
        ws.off("message", handler);
        if (msg.error) reject(msg.error);
        else resolve(msg);
      }
    };
    ws.on("message", handler);
    const payload: any = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    ws.send(JSON.stringify(payload));
  });
}

verifyAgentDeck().catch(console.error);
