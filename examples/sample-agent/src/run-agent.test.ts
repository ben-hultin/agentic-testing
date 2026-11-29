import {
  InvalidPromptError,
  ProviderResponseError,
  runSampleAgent,
} from "@ae2e/sample-agent";

const textTurn = (text: string) => ({ text, toolCalls: [] as const });

describe("runSampleAgent", () => {
  it("returns the completer text and provider", async () => {
    const result = await runSampleAgent("hello", {
      provider: "openai",
      complete: async () => textTurn("world"),
    });
    expect(result).toEqual({ provider: "openai", text: "world" });
  });

  it("rejects an empty prompt", async () => {
    await expect(
      runSampleAgent(" ", {
        provider: "anthropic",
        complete: async () => textTurn("world"),
      }),
    ).rejects.toThrow(InvalidPromptError);
  });

  it("rejects an empty model completion", async () => {
    await expect(
      runSampleAgent("hello", {
        provider: "openai",
        complete: async () => textTurn("  "),
      }),
    ).rejects.toThrow(ProviderResponseError);
  });

  it("executes model tool calls through MCP", async () => {
    const calls: Array<{ name: string; args: Record<string, unknown> }> = [];
    const result = await runSampleAgent(
      "lookup",
      {
        provider: "openai",
        complete: async () => ({
          text: "",
          toolCalls: [{ name: "lookup_user", args: { id: "1" } }],
        }),
      },
      "http://mcp.test/mcp",
      async (_url, init) => {
        const parsed = JSON.parse(String(init?.body)) as {
          params: { name: string; arguments: Record<string, unknown> };
        };
        calls.push({ name: parsed.params.name, args: parsed.params.arguments });
        return { json: async () => ({ result: { ok: true } }) };
      },
    );
    expect(result.text).toBe("lookup_user");
    expect(calls).toEqual([{ name: "lookup_user", args: { id: "1" } }]);
  });
});
