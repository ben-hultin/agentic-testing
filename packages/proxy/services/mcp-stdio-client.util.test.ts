import {
  appendStdioBuffer,
  findResponseById,
  isJsonRpcNotification,
  restoreJsonRpcId,
  stdioTimeoutError,
} from "./mcp-stdio-client.util";
import { encodeMcpFrame } from "./mcp-stdio-framing";

describe("stdio MCP client helpers", () => {
  it("detects notifications and matches response ids", () => {
    expect(isJsonRpcNotification({ method: "tools/call" })).toBe(false);
    expect(isJsonRpcNotification({ method: "notifications/initialized" })).toBe(true);
    expect(isJsonRpcNotification({ method: "tools/list" })).toBe(false);
    expect(findResponseById([{ id: 2 }, { id: 1, result: { ok: true } }], 1)).toEqual({
      id: 1,
      result: { ok: true },
    });
    const frame = encodeMcpFrame({ jsonrpc: "2.0", id: 1, result: { ok: true } });
    expect(appendStdioBuffer(Buffer.alloc(0), frame).messages).toEqual([
      { jsonrpc: "2.0", id: 1, result: { ok: true } },
    ]);
    expect(stdioTimeoutError().message).toContain("timed out");
    expect(restoreJsonRpcId({ jsonrpc: "2.0", id: 99, result: { ok: true } }, 1)).toEqual({
      jsonrpc: "2.0",
      id: 1,
      result: { ok: true },
    });
  });
});
