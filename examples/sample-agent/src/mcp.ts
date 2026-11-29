import { mcpToolCallBody } from "./mcp.util";
import { McpToolError } from "./ports";

export type McpFetch = (input: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{
  json: () => Promise<unknown>;
}>;

export const callMcpTool = async (
  mcpUrl: string,
  name: string,
  args: Record<string, unknown>,
  fetchImpl: McpFetch = fetch,
): Promise<unknown> => {
  if (typeof mcpUrl !== "string" || mcpUrl.trim() === "") {
    throw new McpToolError("MCP URL is required");
  }
  const response = await fetchImpl(mcpUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: mcpToolCallBody(name, args),
  });
  const json = (await response.json()) as { result?: unknown; error?: { message?: string } };
  if (json.error !== undefined) {
    throw new McpToolError(json.error.message ?? "MCP tool call failed");
  }
  return json.result;
};
