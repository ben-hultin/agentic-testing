import { InvalidTraceError, isTrace } from "./trace";
import type { Trace } from "./trace.types";
import { eventUsd, sessionStartMs, tokenCounts } from "./budget.util";
import { DEFAULT_MODEL_PRICES, type ModelPrice } from "./prices";

export type BudgetSnapshot = {
  readonly steps: number;
  readonly tokens: number;
  readonly usd: number;
  readonly ms: number;
};

export type BudgetOptions = {
  readonly nowMs?: number;
  readonly prices?: Readonly<Record<string, ModelPrice>>;
};

export const isBudget = (value: unknown): value is BudgetSnapshot => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Partial<BudgetSnapshot>;
  return [candidate.steps, candidate.tokens, candidate.usd, candidate.ms].every(
    (item) => typeof item === "number" && Number.isFinite(item),
  );
};

export const createBudget = (trace: Trace, options: BudgetOptions = {}): BudgetSnapshot => {
  if (!isTrace(trace)) {
    throw new InvalidTraceError("trace is invalid");
  }
  const prices = options.prices ?? DEFAULT_MODEL_PRICES;
  const nowMs = options.nowMs ?? Date.now();
  const steps = trace.events.filter(
    (event) => event.type === "model.request" || event.type === "tool.result",
  ).length;
  const tokens = trace.events
    .filter((event) => event.type === "model.response")
    .reduce((sum, event) => sum + tokenCounts(event).total, 0);
  const usd = trace.events.reduce((sum, event) => sum + eventUsd(event, prices), 0);
  return Object.freeze({
    steps,
    tokens,
    usd,
    ms: Math.max(0, nowMs - sessionStartMs(trace)),
  });
};
