import { createStdioMcpClient } from "../services/mcp-stdio-client";
import { forwardHttpMcp } from "../services/mcp-http";
import { handleScriptedMcp } from "./mcp-scripted";
import type { FetchLike } from "../services/upstream";
import type { JsonRpcRequest } from "./mcp-jsonrpc.util";
import type { McpProxyOptions, McpTransport, MockTool, ProxyMode } from "./types";

const scriptedTransport = (mocks: readonly MockTool[]): McpTransport => {
  return {
    send: async (request: JsonRpcRequest): Promise<Record<string, unknown>> => {
      return handleScriptedMcp(request, mocks);
    },
    close: (): void => undefined,
  };
};

const httpTransport = (url: string, fetchImpl: FetchLike): McpTransport => {
  const session: { sessionId?: string } = {};
  return {
    send: (request: JsonRpcRequest): Promise<Record<string, unknown>> => {
      return forwardHttpMcp(url, fetchImpl, request, session);
    },
    close: (): void => undefined,
  };
};

export const createMcpTransport = (
  mcp: McpProxyOptions | undefined,
  fetchImpl: FetchLike,
  mode: ProxyMode,
): McpTransport => {
  const mocks = mcp?.mocks ?? [];
  if (mode === "scripted") {
    return scriptedTransport(mocks);
  }
  const server = mcp?.server;
  if (server?.kind === "http") {
    return httpTransport(server.url, fetchImpl);
  }
  if (server?.kind === "stdio") {
    const client = createStdioMcpClient({
      command: server.command,
      ...(server.cwd === undefined ? {} : { cwd: server.cwd }),
    });
    return { send: client.send, close: client.close };
  }
  return scriptedTransport(mocks);
};
