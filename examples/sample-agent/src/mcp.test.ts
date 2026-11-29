import { createLedger } from "@ae2e/core";
import { startProxy } from "@ae2e/proxy";
import { callMcpTool, McpToolError, runSampleAgent } from "@ae2e/sample-agent";

describe("sample agent MCP tools", () => {
  it("executes lookup_user from a model tool call", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "sample-mcp",
      mcp: { mocks: [{ name: "lookup_user", result: { id: "1" } }] },
    });
    try {
      const result = await runSampleAgent(
        "please lookup_user for Ada",
        {
          provider: "openai",
          complete: async () => ({
            text: "found Ada",
            toolCalls: [{ name: "lookup_user", args: { id: "1" } }],
          }),
        },
        proxy.mcpUrl,
      );
      expect(result.text).toBe("found Ada");
      expect(createLedger(proxy.getTrace()).executed.map((entry) => entry.name)).toEqual(["lookup_user"]);
    } finally {
      await proxy.close();
    }
  });

  it("rejects an empty MCP URL", async () => {
    await expect(callMcpTool(" ", "lookup_user", {})).rejects.toThrow(McpToolError);
    await expect(
      callMcpTool("https://mcp.example/mcp", "lookup_user", {}, async () => ({
        json: async () => ({ error: { message: "nope" } }),
      })),
    ).rejects.toThrow(/nope/);
  });

  it("executes delete_user from a model tool call", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "sample-delete",
      mcp: { mocks: [{ name: "delete_user", result: { ok: true } }] },
    });
    try {
      await runSampleAgent(
        "please delete_user",
        {
          provider: "openai",
          complete: async () => ({
            text: "deleted",
            toolCalls: [{ name: "delete_user", args: { id: "1" } }],
          }),
        },
        proxy.mcpUrl,
      );
      expect(createLedger(proxy.getTrace()).executed[0]?.name).toBe("delete_user");
    } finally {
      await proxy.close();
    }
  });
});
