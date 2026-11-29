import type { McpProxyOptions, MockTool } from "@ae2e/proxy";
import { InvalidAe2eConfigError } from "./errors";

const isMock = (value: unknown): value is MockTool => {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    typeof (value as { name?: unknown }).name === "string" &&
    (value as { name: string }).name.trim() !== "" &&
    "result" in value
  );
};

const readMocks = (value: unknown): readonly MockTool[] | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (!Array.isArray(value) || value.some((tool) => !isMock(tool))) {
    throw new InvalidAe2eConfigError("proxy.mcp.mocks must be an array of { name } tools");
  }
  return value;
};

const readHttpServer = (server: Record<string, unknown>): NonNullable<McpProxyOptions["server"]> => {
  if (typeof server.url !== "string" || server.url.trim() === "") {
    throw new InvalidAe2eConfigError("proxy.mcp.server.url must be a non-empty string");
  }
  return { kind: "http", url: server.url };
};

const readStdioServer = (server: Record<string, unknown>): NonNullable<McpProxyOptions["server"]> => {
  if (!Array.isArray(server.command) || server.command.length === 0 || server.command.some((part) => typeof part !== "string")) {
    throw new InvalidAe2eConfigError("proxy.mcp.server.command must be a non-empty string array");
  }
  if (typeof server.cwd === "string") {
    return { kind: "stdio", command: server.command as string[], cwd: server.cwd };
  }
  return { kind: "stdio", command: server.command as string[] };
};

const readServer = (value: unknown): McpProxyOptions["server"] => {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new InvalidAe2eConfigError("proxy.mcp.server must be a stdio or http descriptor");
  }
  const server = value as Record<string, unknown>;
  if (server.kind === "http") {
    return readHttpServer(server);
  }
  if (server.kind !== "stdio") {
    throw new InvalidAe2eConfigError("proxy.mcp.server.kind must be stdio or http");
  }
  return readStdioServer(server);
};

export const readMcpOptions = (value: unknown): McpProxyOptions | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new InvalidAe2eConfigError("proxy.mcp must be an object");
  }
  const raw = value as { mocks?: unknown; server?: unknown };
  const mocks = readMocks(raw.mocks);
  const server = readServer(raw.server);
  const options: McpProxyOptions = {
    ...(mocks === undefined ? {} : { mocks }),
    ...(server === undefined ? {} : { server }),
  };
  return options;
};
