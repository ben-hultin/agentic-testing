export type HttpMcpSession = {
  sessionId?: string;
};

export const STREAMABLE_MCP_ACCEPT = "application/json, text/event-stream";

const asRecord = (value: unknown): Record<string, unknown> | undefined => {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
};

export const mcpRequestHeaders = (sessionId?: string): Record<string, string> => {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: STREAMABLE_MCP_ACCEPT,
  };
  if (sessionId !== undefined && sessionId.trim() !== "") {
    headers["mcp-session-id"] = sessionId;
  }
  return headers;
};

export const readMcpSessionId = (headers: { get: (name: string) => string | null }): string | undefined => {
  const value = headers.get("mcp-session-id");
  return value !== null && value.trim() !== "" ? value : undefined;
};

export const rememberMcpSessionId = (session: HttpMcpSession | undefined, sessionId: string | undefined): void => {
  if (session !== undefined && sessionId !== undefined) {
    session.sessionId = sessionId;
  }
};

const parseJsonObject = (text: string): Record<string, unknown> => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    throw new Error("MCP upstream did not return JSON");
  }
  const record = asRecord(parsed);
  if (record === undefined) {
    throw new Error("MCP upstream did not return a JSON object");
  }
  return record;
};

const readSseJsonRecords = (text: string): Record<string, unknown>[] => {
  const records: Record<string, unknown>[] = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) {
      continue;
    }
    const data = trimmed.slice("data:".length).trim();
    if (data === "" || data === "[DONE]") {
      continue;
    }
    try {
      const record = asRecord(JSON.parse(data) as unknown);
      if (record !== undefined) {
        records.push(record);
      }
    } catch {
      continue;
    }
  }
  return records;
};

const parseSseJsonRpc = (text: string, id: string | number | null): Record<string, unknown> => {
  const messages = readSseJsonRecords(text);
  const match = messages.find((message) => message.id === id);
  if (match !== undefined) {
    return match;
  }
  const response = messages.find((message) => "result" in message || "error" in message);
  if (response !== undefined) {
    return response;
  }
  throw new Error("MCP upstream did not return JSON");
};

export const parseHttpMcpBody = (
  status: number,
  contentType: string,
  text: string,
  id: string | number | null,
): Record<string, unknown> => {
  if (status === 202 || text.trim() === "") {
    return {};
  }
  if (contentType.includes("text/event-stream")) {
    return parseSseJsonRpc(text, id);
  }
  return parseJsonObject(text);
};
