import { InvalidProxyRequestError } from "./errors";
import {
  isMcpPath,
  jsonRpcError,
  jsonRpcResult,
  mcpToolResult,
  parseJsonRpcRequest,
  readToolCall,
} from "./mcp-jsonrpc.util";

describe("MCP JSON-RPC helpers", () => {
  it("parses valid requests and rejects invalid ones", () => {
    expect(isMcpPath("/mcp?x=1")).toBe(true);
    expect(isMcpPath("/mcp/")).toBe(true);
    expect(isMcpPath("/v1/messages")).toBe(false);
    expect(parseJsonRpcRequest({ jsonrpc: "2.0", id: 1, method: "tools/list" })).toEqual({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: {},
    });
    expect(() => parseJsonRpcRequest({ method: "tools/list" })).toThrow(InvalidProxyRequestError);
    expect(() => parseJsonRpcRequest({ jsonrpc: "2.0", method: "x", id: {} })).toThrow(InvalidProxyRequestError);
    expect(readToolCall({ name: "lookup_user", arguments: { id: "1" } })).toEqual({
      name: "lookup_user",
      args: { id: "1" },
    });
    expect(() => readToolCall({})).toThrow(/params.name/);
    expect(jsonRpcResult(1, { ok: true })).toEqual({ jsonrpc: "2.0", id: 1, result: { ok: true } });
    expect(jsonRpcError(null, "nope").error).toEqual({ code: -32603, message: "nope" });
    expect(mcpToolResult({ a: 1 }).content).toEqual([{ type: "text", text: "{\"a\":1}" }]);
  });
});
