import { isInvalidSeedError } from "@ae2e/core";
import { createFaultInjector } from "@ae2e/faults";
import { createTrace } from "@ae2e/core";
import { InvalidProxyOptionsError } from "./errors";
import { createHangRegistry } from "./hang.util";
import { createMcpTransport } from "./mcp-transport";
import { recordSessionStart } from "./record";
import { DEFAULT_LOOP_THRESHOLD } from "./loop.util";
import { createUpstreamFetch } from "../services/upstream";
import type { ProxyContext, StartProxyOptions } from "./types";

const DEFAULT_UPSTREAMS = {
  openai: "https://api.openai.com",
  anthropic: "https://api.anthropic.com",
} as const;

export const assertProxyOptions = (options: StartProxyOptions): void => {
  if (options.mode !== "passthrough" && options.mode !== "scripted") {
    throw new InvalidProxyOptionsError("mode must be passthrough or scripted");
  }
  if (typeof options.sessionId !== "string" || options.sessionId.trim() === "") {
    throw new InvalidProxyOptionsError("sessionId must be a non-empty string");
  }
  const server = options.mcp?.server;
  if (options.mode === "scripted" && server !== undefined) {
    throw new InvalidProxyOptionsError("mcp.server is only allowed in passthrough mode");
  }
  if (server?.kind === "stdio" && (server.command.length === 0 || server.command.some((part) => typeof part !== "string"))) {
    throw new InvalidProxyOptionsError("mcp.server.command must be a non-empty string array");
  }
  if (server?.kind === "http" && server.url.trim() === "") {
    throw new InvalidProxyOptionsError("mcp.server.url must be a non-empty string");
  }
  const loopThreshold = options.loopThreshold ?? DEFAULT_LOOP_THRESHOLD;
  if (!Number.isInteger(loopThreshold) || loopThreshold < 1) {
    throw new InvalidProxyOptionsError("loopThreshold must be a positive integer");
  }
};

export const createProxyFaults = (seed: number | undefined): ProxyContext["faults"] => {
  try {
    return createFaultInjector(seed ?? 1);
  } catch (error) {
    if (isInvalidSeedError(error)) {
      throw new InvalidProxyOptionsError(error.message);
    }
    throw error;
  }
};

export const createProxyContext = (options: StartProxyOptions): ProxyContext => {
  const fetchImpl = createUpstreamFetch(options.fetchImpl);
  return {
    mode: options.mode,
    sessionId: options.sessionId,
    scripts: [...(options.scripts ?? [])],
    trace: recordSessionStart(createTrace(options.sessionId), options.mode),
    fetchImpl,
    upstreams: {
      openai: options.openaiUpstream ?? DEFAULT_UPSTREAMS.openai,
      anthropic: options.anthropicUpstream ?? DEFAULT_UPSTREAMS.anthropic,
    },
    mcpMocks: options.mcp?.mocks ?? [],
    mcpHasUpstream: options.mcp?.server !== undefined,
    mcpTransport: createMcpTransport(options.mcp, fetchImpl, options.mode),
    faults: createProxyFaults(options.seed),
    hanging: createHangRegistry(),
    loopThreshold: options.loopThreshold ?? DEFAULT_LOOP_THRESHOLD,
    loopStopped: false,
    inflightCalls: new Map<string, number>(),
  };
};
