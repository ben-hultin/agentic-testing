import { isBudget, type BudgetSnapshot } from "@ae2e/core";
import { AssertionError } from "./errors";

export type BudgetLimits = {
  readonly steps?: number;
  readonly tokens?: number;
  readonly usd?: number;
  readonly ms?: number;
};

export type BudgetExpect = {
  toBeWithin: (limits: BudgetLimits) => void;
};

const over = (actual: number, limit: number | undefined, label: string): string | undefined => {
  if (limit !== undefined && actual > limit) {
    return `expected ${label} ${String(actual)} to be within ${String(limit)}`;
  }
  return undefined;
};

export const requireBudget = (value: unknown): BudgetSnapshot => {
  if (!isBudget(value)) {
    throw new AssertionError("expect().toBeWithin requires a budget");
  }
  return value;
};

export const assertBudgetWithin = (budget: BudgetSnapshot, limits: BudgetLimits): void => {
  const errors = [
    over(budget.steps, limits.steps, "steps"),
    over(budget.tokens, limits.tokens, "tokens"),
    over(budget.usd, limits.usd, "usd"),
    over(budget.ms, limits.ms, "ms"),
  ].filter((item): item is string => item !== undefined);
  if (errors.length > 0) {
    throw new AssertionError(errors.join("; "));
  }
};
