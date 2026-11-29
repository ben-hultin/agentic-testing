import { InvalidProxyRequestError } from "./errors";
import { asRecord } from "./json.util";

export type JsonRpcRequest = {
  readonly jsonrpc: "2.0";
  readonly id: string | number | null;
  readonly method: string;
  readonly params: Record<string, unknown>;
};

export const isMcpPath = (urlPath: string): boolean => {
  const path = urlPath.split("?")[0] ?? urlPath;
  return path === "/mcp" || path === "/mcp/";
};

export const parseJsonRpcRequest = (json: Record<string, unknown>): JsonRpcRequest => {
  if (json.jsonrpc !== "2.0" || typeof json.method !== "string" || json.method.trim() === "") {
    throw new InvalidProxyRequestError("MCP body must be a JSON-RPC 2.0 request");
  }
  const id = json.id;
  if (id !== null && id !== undefined && typeof id !== "string" && typeof id !== "number") {
    throw new InvalidProxyRequestError("JSON-RPC id must be a string, number, or null");
  }
  return {
    jsonrpc: "2.0",
    id: id === undefined ? null : id,
    method: json.method,
    params: asRecord(json.params) ?? {},
  };
};

export const jsonRpcResult = (id: JsonRpcRequest["id"], result: unknown): Record<string, unknown> => {
  return { jsonrpc: "2.0", id, result };
};

export const jsonRpcError = (
  id: JsonRpcRequest["id"],
  message: string,
  code = -32603,
): Record<string, unknown> => {
  return { jsonrpc: "2.0", id, error: { code, message } };
};

export const mcpToolResult = (value: unknown): Record<string, unknown> => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return { content: [{ type: "text", text }], isError: false };
};

export const readToolCall = (params: Record<string, unknown>): { name: string; args: Record<string, unknown> } => {
  if (typeof params.name !== "string" || params.name.trim() === "") {
    throw new InvalidProxyRequestError("tools/call requires params.name");
  }
  return { name: params.name, args: asRecord(params.arguments) ?? {} };
};
