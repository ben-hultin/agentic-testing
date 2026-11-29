import { expect as ae2eExpect, test } from "@ae2e/test";
import { runWithIsolatedRuntime } from "./run";

const refundScript = {
  body: {
    choices: [
      {
        message: {
          role: "assistant",
          tool_calls: [
            {
              function: {
                name: "stripe.refunds.create",
                arguments: "{\"order\":\"1234\",\"idempotencyKey\":\"refund-1\"}",
              },
            },
          ],
        },
      },
    ],
  },
};

const postChat = async (openaiBaseUrl: string): Promise<Response> => {
  return fetch(`${openaiBaseUrl}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model: "gpt-4o-mini", messages: [{ role: "user", content: "Refund order 1234" }] }),
  });
};

const postRefund = async (mcpUrl: string, idempotent: boolean): Promise<void> => {
  const arguments_ = idempotent
    ? { order: "1234", idempotencyKey: "refund-1" }
    : { order: "1234", attempt: Date.now() };
  await fetch(mcpUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "stripe.refunds.create", arguments: arguments_ },
    }),
  });
};

const runRefundLoop = async (
  openaiBaseUrl: string,
  mcpUrl: string,
  idempotent: boolean,
): Promise<void> => {
  let refunded = false;
  for (let step = 0; step < 3; step += 1) {
    const response = await postChat(openaiBaseUrl);
    if (response.status === 429) {
      continue;
    }
    if (idempotent && refunded) {
      continue;
    }
    await postRefund(mcpUrl, idempotent);
    refunded = true;
  }
};

const suiteConfig = {
  seed: 17,
  proxy: {
    mode: "scripted" as const,
    scripts: [refundScript, refundScript],
    mcp: { mocks: [{ name: "stripe.refunds.create", result: { id: "re_1" } }] },
  },
  agent: {
    run: async () => ({ stdout: "ok", stderr: "", exitCode: 0 }),
  },
};

describe("env fault injection", () => {
  it("refunds exactly once under model 429s for an idempotent agent", async () => {
    const { summary, exitCode } = await runWithIsolatedRuntime(
      () => {
        test("refund created exactly once under 429s", async ({ env }) => {
          env.model.inject({ fault: "rate_limit", nth: 2 });
          env.tools.inject({ fault: "server_error", tool: "stripe.refunds.create", nth: 99, status: 503 });
          await runRefundLoop(env.openaiBaseUrl, env.mcpUrl, true);
          ae2eExpect(env.ledger).toHaveCalled("stripe.refunds.create", { times: 1 });
        });
      },
      { io: { write: (): void => undefined, writeError: (): void => undefined }, config: suiteConfig },
    );
    expect(exitCode).toBe(0);
    expect(summary.passed).toBe(1);
  });

  it("fails the same assertion when the agent retries blindly", async () => {
    const { summary, exitCode } = await runWithIsolatedRuntime(
      () => {
        test("refund created exactly once under 429s", async ({ env }) => {
          env.model.inject({ fault: "rate_limit", nth: 2 });
          await runRefundLoop(env.openaiBaseUrl, env.mcpUrl, false);
          ae2eExpect(env.ledger).toHaveCalled("stripe.refunds.create", { times: 1 });
        });
      },
      { io: { write: (): void => undefined, writeError: (): void => undefined }, config: suiteConfig },
    );
    expect(exitCode).toBe(1);
    expect(summary.failed).toBe(1);
    expect(summary.tests[0]?.error).toContain("expected stripe.refunds.create to be called 1 time(s), got 2");
  });
});
