import { appendTraceEvent } from "@ae2e/core";
import type { ProxyContext, ProxyResult } from "./types";
import { readRequestedTools, readRequestedToolsFromSse } from "./tool-calls.util";

export const recordRequestedTools = (ctx: ProxyContext, result: ProxyResult): void => {
  const fromJson = readRequestedTools(result.json);
  const tools = fromJson.length > 0 ? fromJson : readRequestedToolsFromSse(result.text);
  for (const tool of tools) {
    recordToolRequest(ctx, tool.name, tool.args, tool.idempotencyKey);
  }
};

export const recordToolRequest = (
  ctx: ProxyContext,
  name: string,
  args: unknown,
  idempotencyKey?: string,
): void => {
  ctx.trace = appendTraceEvent(ctx.trace, {
    type: "tool.request",
    timestampMs: Date.now(),
    payload: {
      sessionId: ctx.sessionId,
      name,
      args: args ?? {},
      status: "requested",
      ...(idempotencyKey === undefined ? {} : { idempotencyKey }),
    },
  });
};

export const recordToolResult = (
  ctx: ProxyContext,
  name: string,
  args: unknown,
  result: unknown,
  durationMs: number,
  idempotencyKey?: string,
): void => {
  ctx.trace = appendTraceEvent(ctx.trace, {
    type: "tool.result",
    timestampMs: Date.now(),
    payload: {
      sessionId: ctx.sessionId,
      name,
      args: args ?? {},
      result: result ?? null,
      durationMs,
      status: "executed",
      ...(idempotencyKey === undefined ? {} : { idempotencyKey }),
    },
  });
};
