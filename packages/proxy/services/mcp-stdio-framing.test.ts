import { encodeMcpFrame, extractMcpFrames, spawnStdioServer } from "./mcp-stdio-framing";

describe("stdio MCP framing", () => {
  it("encodes and extracts Content-Length frames", () => {
    const frame = encodeMcpFrame({ jsonrpc: "2.0", id: 1, result: { ok: true } });
    const { rest, messages } = extractMcpFrames(frame);
    expect(rest.length).toBe(0);
    expect(messages).toEqual([{ jsonrpc: "2.0", id: 1, result: { ok: true } }]);
    expect(extractMcpFrames(Buffer.from("Content-Length: 20\r\n\r\n")).messages).toEqual([]);
    expect(() => extractMcpFrames(Buffer.from("X: 1\r\n\r\n{}"))).toThrow(/Content-Length/);
    expect(() => spawnStdioServer({ command: [] })).toThrow(/command/);
  });
});
