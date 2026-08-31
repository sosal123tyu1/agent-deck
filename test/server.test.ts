import { describe, expect, test } from "bun:test";
import { getRealAgentProcesses } from "../server";

describe("AgentDeck Engine Verification", () => {
  test("getRealAgentProcesses discovers environments", async () => {
    const res = await getRealAgentProcesses();
    expect(res.envs).toBeDefined();
    expect(Array.isArray(res.envs)).toBe(true);
    expect(res.envs.length).toBeGreaterThan(0);
  });
});
