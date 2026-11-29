import { expect, test } from "@ae2e/test";

test("scripted reply stays inside a budget", async ({ agent, env }) => {
  const result = await agent.run("budget hello");
  if (result.exitCode !== 0) {
    throw new Error(result.stderr || result.stdout || "agent failed");
  }
  expect(env.budget).toBeWithin({ steps: 5, tokens: 20, usd: 0.01, ms: 60_000 });
});
