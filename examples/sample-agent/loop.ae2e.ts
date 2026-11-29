import { test } from "@ae2e/test";

test("looping mock tool is stopped", async ({ env }) => {
  const body = (id: number) =>
    JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name: "lookup_user", arguments: { id: "1" } },
    });
  for (let id = 1; id <= 5; id += 1) {
    await fetch(env.mcpUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: body(id),
    });
  }
  if (env.ledger.executed.length >= 5) {
    throw new Error("looping tool calls were not stopped");
  }
});
