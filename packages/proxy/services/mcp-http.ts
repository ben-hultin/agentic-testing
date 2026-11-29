import {
  mcpRequestHeaders,
  parseHttpMcpBody,
  readMcpSessionId,
  rememberMcpSessionId,
  type HttpMcpSession,
} from "./mcp-http.util";
import type { FetchLike } from "./upstream";

export type { HttpMcpSession };

export type HttpJsonRpcRequest = {
  readonly jsonrpc: "2.0";
  readonly id: string | number | null;
  readonly method: string;
  readonly params: Record<string, unknown>;
};

export const forwardHttpMcp = async (
  url: string,
  fetchImpl: FetchLike,
  request: HttpJsonRpcRequest,
  session?: HttpMcpSession,
): Promise<Record<string, unknown>> => {
  if (url.trim() === "") {
    throw new Error("no Streamable HTTP MCP upstream is configured");
  }
  const response = await fetchImpl(url, {
    method: "POST",
    headers: mcpRequestHeaders(session?.sessionId),
    body: JSON.stringify(request),
  });
  rememberMcpSessionId(session, readMcpSessionId(response.headers));
  return parseHttpMcpBody(
    response.status,
    response.headers.get("content-type") ?? "",
    await response.text(),
    request.id,
  );
};
