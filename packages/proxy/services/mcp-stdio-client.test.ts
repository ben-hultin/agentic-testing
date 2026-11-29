import path from "node:path";
import { createStdioMcpClient } from "./mcp-stdio-client";

const call = (name: string, args: Record<string, unknown>) => ({
  jsonrpc: "2.0" as const,
  id: 1,
  method: "tools/call",
  params: { name, arguments: args },
});

describe("createStdioMcpClient", () => {
  it("rejects when stdout cannot be framed", async () => {
    const client = createStdioMcpClient({
      command: ["node", path.join(__dirname, "..", "fixtures", "mcp-stdio-bad.cjs")],
    });
    try {
      await expect(client.send({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} })).rejects.toThrow(
        /Content-Length/,
      );
    } finally {
      client.close();
    }
  });

  it("keeps parallel calls with reused JSON-RPC ids distinct", async () => {
    const client = createStdioMcpClient({
      command: ["node", path.join(__dirname, "..", "fixtures", "mcp-stdio-delay.cjs")],
    });
    try {
      const [first, second] = await Promise.all([
        client.send(call("echo", { q: "a" })),
        client.send(call("echo", { q: "b" })),
      ]);
      expect(first.id).toBe(1);
      expect(second.id).toBe(1);
      const firstText = (first.result as { content: Array<{ text: string }> }).content[0]?.text ?? "";
      const secondText = (second.result as { content: Array<{ text: string }> }).content[0]?.text ?? "";
      expect(firstText).toContain("\"q\":\"a\"");
      expect(secondText).toContain("\"q\":\"b\"");
    } finally {
      client.close();
    }
  });
});
