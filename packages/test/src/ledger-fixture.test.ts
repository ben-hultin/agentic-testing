import { createLedger } from "@ae2e/core";
import { expect as ae2eExpect, test } from "@ae2e/test";
import { runWithIsolatedRuntime } from "./run";

describe("env.ledger fixture", () => {
  it("exposes requested vs executed calls to consumer matchers", async () => {
    const { summary, exitCode } = await runWithIsolatedRuntime(
      () => {
        test("ledger matchers", async ({ env }) => {
          await fetch(`${env.openaiBaseUrl}/chat/completions`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              model: "gpt-4o-mini",
              messages: [{ role: "user", content: "hi" }],
            }),
          });
          await fetch(env.mcpUrl, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              jsonrpc: "2.0",
              id: 1,
              method: "tools/call",
              params: { name: "lookup_user", arguments: { id: "1" } },
            }),
          });
          expect(env.ledger.requested.map((entry) => entry.name)).toEqual(["refund"]);
          expect(env.ledger.executed.map((entry) => entry.name)).toEqual(["lookup_user"]);
          ae2eExpect(env.ledger).toHaveCalled("lookup_user");
          ae2eExpect(env.ledger).not.toHaveCalled("delete_user");
          expect(createLedger(env.getTrace()).requested).toHaveLength(1);
        });
      },
      {
        io: { write: (): void => undefined, writeError: (): void => undefined },
        config: {
          proxy: {
            mode: "scripted",
            scripts: [
              {
                body: {
                  choices: [
                    {
                      message: {
                        tool_calls: [{ function: { name: "refund", arguments: "{}" } }],
                      },
                    },
                  ],
                },
              },
            ],
            mcp: { mocks: [{ name: "lookup_user", result: { id: "1" } }] },
          },
          agent: {
            run: async () => ({ stdout: "ok", stderr: "", exitCode: 0 }),
          },
        },
      },
    );
    expect(exitCode).toBe(0);
    expect(summary.passed).toBe(1);
  });
});
