import { appendTraceEvent } from "@ae2e/core";
import type { Trace } from "@ae2e/core";
import type { FaultProvider, ResolvedFault } from "@ae2e/faults";
import { requestTracePayload, responseTracePayload } from "./record.util";
import type { ParsedProxyRequest, ProxyContext, ProxyResult, ProxyRoute } from "./types";
import { readTokenCounts, readTokenCountsFromSse } from "./tokens.util";

export const recordSessionStart = (trace: Trace, mode: ProxyContext["mode"]): Trace => {
  return appendTraceEvent(trace, {
    type: "session.start",
    timestampMs: Date.now(),
    payload: { mode },
  });
};

export const recordFault = (
  ctx: ProxyContext,
  error: unknown,
  parsed: { urlPath: string; model: string } | undefined,
): void => {
  ctx.trace = appendTraceEvent(ctx.trace, {
    type: "fault",
    timestampMs: Date.now(),
    payload: {
      sessionId: ctx.sessionId,
      name: error instanceof Error ? error.name : "Error",
      message: error instanceof Error ? error.message : String(error),
      ...(parsed === undefined ? {} : { path: parsed.urlPath, model: parsed.model }),
    },
  });
};

export const recordLoopFault = (ctx: ProxyContext, message: string, tool: string): void => {
  ctx.trace = appendTraceEvent(ctx.trace, {
    type: "fault",
    timestampMs: Date.now(),
    payload: {
      sessionId: ctx.sessionId,
      kind: "loop",
      name: "LoopDetected",
      message,
      tool,
      ...(ctx.loopCount === undefined ? {} : { count: ctx.loopCount }),
    },
  });
};

export const recordInjectedFault = (
  ctx: ProxyContext,
  resolved: ResolvedFault,
  tool?: string,
  provider?: FaultProvider,
): void => {
  ctx.trace = appendTraceEvent(ctx.trace, {
    type: "fault",
    timestampMs: Date.now(),
    payload: {
      sessionId: ctx.sessionId,
      injected: true,
      kind: resolved.kind,
      surface: resolved.surface,
      name: resolved.kind,
      message: `injected ${resolved.kind}`,
      ...(resolved.spec.nth === undefined ? {} : { nth: resolved.spec.nth }),
      ...(provider === undefined && resolved.spec.provider === undefined
        ? {}
        : { provider: provider ?? resolved.spec.provider }),
      ...(tool === undefined && resolved.spec.tool === undefined ? {} : { tool: tool ?? resolved.spec.tool }),
    },
  });
};

export const recordExchange = (
  ctx: ProxyContext,
  route: ProxyRoute,
  parsed: ParsedProxyRequest,
  result: ProxyResult,
  durationMs: number,
): void => {
  const fromJson = readTokenCounts(result.json);
  const fromSse = result.stream ? readTokenCountsFromSse(result.text) : fromJson;
  const tokens = fromJson.totalTokens > 0 ? fromJson : fromSse;
  ctx.trace = appendTraceEvent(ctx.trace, {
    type: "model.request",
    timestampMs: Date.now(),
    payload: requestTracePayload(ctx.sessionId, route, parsed),
  });
  ctx.trace = appendTraceEvent(ctx.trace, {
    type: "model.response",
    timestampMs: Date.now(),
    payload: {
      ...responseTracePayload(ctx.sessionId, route, parsed, result, durationMs),
      inputTokens: tokens.inputTokens,
      outputTokens: tokens.outputTokens,
      totalTokens: tokens.totalTokens,
    },
  });
};
