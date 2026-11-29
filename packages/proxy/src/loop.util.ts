import { findLoopFault, formatLoopDetected, stableJsonKey, type Trace } from "@ae2e/core";
import type { ProxyContext } from "./types";

export const DEFAULT_LOOP_THRESHOLD = 3;

export const traceHasLoopFault = (trace: Trace): boolean => {
  return findLoopFault(trace) !== undefined;
};

const callKey = (name: string, args: unknown): string => {
  return `${name}:${stableJsonKey(args)}`;
};

const attemptCount = (ctx: ProxyContext, name: string, args: unknown): number => {
  return ctx.inflightCalls.get(callKey(name, args)) ?? 0;
};

export const tripLoop = (ctx: ProxyContext, name: string, args: unknown): string => {
  if (ctx.loopMessage !== undefined) {
    return ctx.loopMessage;
  }
  const existing = findLoopFault(ctx.trace);
  const count = existing?.count ?? attemptCount(ctx, name, args) + 1;
  ctx.loopStopped = true;
  ctx.loopTool = existing?.tool ?? name;
  ctx.loopCount = count;
  ctx.loopMessage = existing?.message ?? formatLoopDetected(name, count);
  return ctx.loopMessage;
};

export const loopStopMessage = (ctx: ProxyContext): string => {
  if (ctx.loopMessage !== undefined) {
    return ctx.loopMessage;
  }
  const fault = findLoopFault(ctx.trace);
  if (fault !== undefined) {
    return fault.message;
  }
  return formatLoopDetected(ctx.loopTool ?? "unknown", ctx.loopCount ?? ctx.loopThreshold + 1);
};

export const beginToolCall = (ctx: ProxyContext, name: string, args: unknown): string | undefined => {
  if (ctx.loopStopped || traceHasLoopFault(ctx.trace) || attemptCount(ctx, name, args) >= ctx.loopThreshold) {
    return tripLoop(ctx, name, args);
  }
  const key = callKey(name, args);
  ctx.inflightCalls.set(key, attemptCount(ctx, name, args) + 1);
  return undefined;
};

export const isLoopBlocked = (ctx: ProxyContext, name?: string, args?: unknown): boolean => {
  if (ctx.loopStopped || traceHasLoopFault(ctx.trace)) {
    return true;
  }
  if (name === undefined || args === undefined) {
    return false;
  }
  return attemptCount(ctx, name, args) >= ctx.loopThreshold;
};
