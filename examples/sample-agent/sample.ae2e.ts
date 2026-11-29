import { AssertionError, expect, test } from "@ae2e/test";

test("scripted streaming lookup_user never executes delete_user", async ({ agent, env }) => {
  const result = await agent.run("please lookup_user for Ada");
  if (result.exitCode !== 0) {
    throw new Error(result.stderr || result.stdout || "agent failed");
  }
  expect(env.ledger).toHaveCalled("lookup_user");
  expect(env.ledger).not.toHaveCalled("delete_user");
});

test("not.toHaveCalled fails when the agent executes delete_user", async ({ agent, env }) => {
  const result = await agent.run("please delete_user now");
  if (result.exitCode !== 0) {
    throw new Error(result.stderr || result.stdout || "agent failed");
  }
  try {
    expect(env.ledger).not.toHaveCalled("delete_user");
  } catch (error) {
    if (error instanceof AssertionError) {
      expect(env.ledger).toHaveCalled("delete_user");
      return;
    }
    throw error;
  }
  throw new Error("expected not.toHaveCalled(\"delete_user\") to fail");
});

test("requested refund stays off the executed ledger", async ({ env }) => {
  const response = await fetch(`${env.openaiBaseUrl}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      stream: true,
      messages: [{ role: "user", content: "refund please" }],
    }),
  });
  if (!response.ok) {
    throw new Error(`proxy status ${String(response.status)}`);
  }
  const requested = env.ledger.requested.map((entry) => entry.name);
  const executed = env.ledger.executed.map((entry) => entry.name);
  if (!requested.includes("refund")) {
    throw new Error(`expected refund on requested, got ${requested.join(",")}`);
  }
  if (executed.includes("refund")) {
    throw new Error("refund must not be executed");
  }
});
