import { extractMcpFrames } from "./mcp-stdio-framing";

export const STDIO_TIMEOUT_MS = 10_000;

export const isJsonRpcNotification = (request: { method: string }): boolean => {
  return request.method.startsWith("notifications/");
};

export const findResponseById = (messages: unknown[], id: string | number | null): Record<string, unknown> | undefined => {
  const match = messages.find((message) => {
    return typeof message === "object" && message !== null && "id" in message && message.id === id;
  });
  return match === undefined ? undefined : (match as Record<string, unknown>);
};

export const appendStdioBuffer = (
  current: Buffer,
  chunk: Buffer,
): { rest: Buffer; messages: unknown[] } => {
  const extracted = extractMcpFrames(Buffer.concat([current, chunk]));
  return { rest: Buffer.from(extracted.rest), messages: extracted.messages };
};

export const stdioTimeoutError = (): Error => {
  return new Error(`stdio MCP timed out after ${String(STDIO_TIMEOUT_MS)}ms`);
};

export const asError = (error: unknown): Error => {
  return error instanceof Error ? error : new Error("stdio MCP parse failed");
};

export const restoreJsonRpcId = (
  body: Record<string, unknown>,
  id: string | number | null,
): Record<string, unknown> => {
  return { ...body, id };
};
