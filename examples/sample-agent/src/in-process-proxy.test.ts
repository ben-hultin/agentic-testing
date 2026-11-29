import { createLedger } from "@ae2e/core";
import { startProxy } from "@ae2e/proxy";
import { runSampleAgent } from "@ae2e/sample-agent";
import { createOpenAiCompleter, createOpenAiSdkClient } from "../services/openai";

describe("in-process sample agent through the scripted proxy", () => {
  it("streams a lookup_user tool call and executes it via MCP", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "in-process",
      scripts: [
        {
          stream: true,
          body: {
            choices: [
              {
                message: {
                  tool_calls: [
                    { id: "call_1", function: { name: "lookup_user", arguments: "{\"id\":\"1\"}" } },
                  ],
                },
              },
            ],
          },
        },
      ],
      mcp: { mocks: [{ name: "lookup_user", result: { id: "1" } }] },
    });
    try {
      const completer = createOpenAiCompleter(
        createOpenAiSdkClient("sk-ae2e-scripted", { OPENAI_BASE_URL: proxy.openaiBaseUrl }),
        "gpt-4o-mini",
      );
      const result = await runSampleAgent("please lookup_user for Ada", completer, proxy.mcpUrl);
      expect(result.text).toBe("lookup_user");
      expect(createLedger(proxy.getTrace()).executed.map((entry) => entry.name)).toEqual(["lookup_user"]);
      expect(createLedger(proxy.getTrace()).executed.map((entry) => entry.name)).not.toContain("delete_user");
    } finally {
      await proxy.close();
    }
  });
});
