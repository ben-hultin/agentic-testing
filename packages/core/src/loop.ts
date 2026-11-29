import { stableJsonKey } from "./json-key.util";
import { findLoopFault } from "./loop-fault";
import type { Trace, TraceEvent } from "./trace.types";

export type ToolLoopHit = {
  readonly name: string;
  readonly args: unknown;
  readonly count: number;
};

type PairCount = { name: string; args: unknown; count: number };

export const findToolLoop = (trace: Trace, threshold: number): ToolLoopHit | undefined => {
  const requested = new Map<string, PairCount>();
  const executed = new Map<string, PairCount>();
  for (const event of trace.events) {
    const pair = toolPair(event);
    if (pair === undefined) {
      continue;
    }
    if (event.type === "tool.request") {
      bump(requested, pair);
    }
    if (event.type === "tool.result") {
      bump(executed, pair);
    }
  }
  const counted = [...unionKeys(requested, executed)]
    .map((key) => maxPair(requested.get(key), executed.get(key)))
    .find((item) => item !== undefined && item.count > threshold);
  return counted ?? hitFromFault(trace, threshold);
};

const hitFromFault = (trace: Trace, threshold: number): ToolLoopHit | undefined => {
  const fault = findLoopFault(trace);
  if (fault?.tool === undefined || (fault.count ?? 0) <= threshold) {
    return undefined;
  }
  return { name: fault.tool, args: {}, count: fault.count ?? threshold + 1 };
};

const toolPair = (event: TraceEvent): { key: string; name: string; args: unknown } | undefined => {
  if (event.type !== "tool.request" && event.type !== "tool.result") {
    return undefined;
  }
  const payload = event.payload as { name?: unknown; args?: unknown };
  if (typeof payload.name !== "string") {
    return undefined;
  }
  return { key: `${payload.name}:${stableJsonKey(payload.args)}`, name: payload.name, args: payload.args };
};

const bump = (counts: Map<string, PairCount>, pair: { key: string; name: string; args: unknown }): void => {
  const current = counts.get(pair.key) ?? { name: pair.name, args: pair.args, count: 0 };
  current.count += 1;
  counts.set(pair.key, current);
};

const unionKeys = (left: Map<string, PairCount>, right: Map<string, PairCount>): Set<string> => {
  return new Set([...left.keys(), ...right.keys()]);
};

const maxPair = (left: PairCount | undefined, right: PairCount | undefined): PairCount | undefined => {
  if (left === undefined) {
    return right;
  }
  if (right === undefined || left.count >= right.count) {
    return left;
  }
  return right;
};

export const formatLoopDetected = (name: string, count: number): string => {
  return `LoopDetected: ${name} repeated ${String(count)} times with the same arguments`;
};

export class LoopDetectedError extends Error {
  public override readonly name = "LoopDetectedError";
  public readonly tool: string | undefined;
  public readonly count: number | undefined;

  public constructor(
    message: string,
    details: { tool?: string | undefined; count?: number | undefined } = {},
  ) {
    super(message);
    this.tool = details.tool;
    this.count = details.count;
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && value.name === "LoopDetectedError";
  }
}

export const isLoopDetectedError = (value: unknown): value is LoopDetectedError => {
  return value instanceof LoopDetectedError;
};
