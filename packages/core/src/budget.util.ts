import type { Trace, TraceEvent } from "./trace.types";
import { lookupModelPrice, type ModelPrice } from "./prices";

const asRecord = (value: unknown): Record<string, unknown> | undefined => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }
  return value as Record<string, unknown>;
};

const asFiniteNumber = (value: unknown): number | undefined => {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
};

export const sessionStartMs = (trace: Trace): number => {
  const start = trace.events.find((event) => event.type === "session.start");
  return start?.timestampMs ?? trace.events[0]?.timestampMs ?? 0;
};

export const tokenCounts = (event: TraceEvent): { input: number; output: number; total: number } => {
  const payload = asRecord(event.payload) ?? {};
  const input = asFiniteNumber(payload.inputTokens) ?? 0;
  const output = asFiniteNumber(payload.outputTokens) ?? 0;
  const total = asFiniteNumber(payload.totalTokens) ?? input + output;
  return { input, output, total };
};

export const eventUsd = (event: TraceEvent, prices: Readonly<Record<string, ModelPrice>>): number => {
  if (event.type !== "model.response") {
    return 0;
  }
  const payload = asRecord(event.payload) ?? {};
  const model = typeof payload.model === "string" ? payload.model : "";
  const price = lookupModelPrice(model, prices);
  const tokens = tokenCounts(event);
  const billedTokens =
    tokens.input === 0 && tokens.output === 0
      ? tokens.total * Math.max(price.inputUsdPer1M, price.outputUsdPer1M)
      : tokens.input * price.inputUsdPer1M + tokens.output * price.outputUsdPer1M;
  return billedTokens / 1_000_000;
};
