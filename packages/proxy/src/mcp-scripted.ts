import type { MockTool } from "./types";
import { jsonRpcError, jsonRpcResult, mcpToolResult, type JsonRpcRequest } from "./mcp-jsonrpc.util";

export const findMockTool = (mocks: readonly MockTool[], name: string): MockTool | undefined => {
  return mocks.find((tool) => tool.name === name);
};

export const handleScriptedMcp = (request: JsonRpcRequest, mocks: readonly MockTool[]): Record<string, unknown> => {
  if (request.method === "initialize") {
    return jsonRpcResult(request.id, {
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "ae2e-mcp", version: "0.0.0" },
    });
  }
  if (request.method === "notifications/initialized") {
    return jsonRpcResult(request.id, {});
  }
  if (request.method === "tools/list") {
    return jsonRpcResult(request.id, {
      tools: mocks.map((tool) => ({ name: tool.name, inputSchema: { type: "object" } })),
    });
  }
  return jsonRpcError(request.id, `Method not found: ${request.method}`, -32601);
};

export const scriptedToolCall = (request: JsonRpcRequest, mock: MockTool): Record<string, unknown> => {
  return jsonRpcResult(request.id, mcpToolResult(mock.result));
};
