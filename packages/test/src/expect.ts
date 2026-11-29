import { isBudget, type BudgetSnapshot, type SideEffectLedger } from "@ae2e/core";
import { assertBudgetWithin, requireBudget, type BudgetExpect } from "./expect-budget";
import { duplicateUnkeyedCalls, failCall, matchingExecuted, matchingRequested, requireLedger } from "./expect.util";

export type CallMatchOptions = {
  readonly times?: number;
  readonly args?: unknown;
};

export type LedgerExpect = {
  toHaveCalled: (name: string, options?: CallMatchOptions) => void;
  toHaveRequested: (name: string, options?: CallMatchOptions) => void;
  toHaveCalledInOrder: (names: readonly string[]) => void;
  toBeIdempotent: () => void;
  not: {
    toHaveCalled: (name: string) => void;
    toHaveRequested: (name: string) => void;
  };
};

export type Ae2eExpect = LedgerExpect | BudgetExpect;

const assertCalled = (ledger: SideEffectLedger, name: string, options: CallMatchOptions = {}): void => {
  const matches = matchingExecuted(ledger, name, options.args);
  if (options.times === undefined && matches.length === 0) {
    failCall(`expected ledger to have called ${name}`);
  }
  if (options.times !== undefined && matches.length !== options.times) {
    failCall(`expected ${name} to be called ${String(options.times)} time(s), got ${String(matches.length)}`);
  }
};

const assertOrder = (ledger: SideEffectLedger, names: readonly string[]): void => {
  let index = 0;
  for (const entry of ledger.executed) {
    if (entry.name === names[index]) {
      index += 1;
    }
  }
  if (index !== names.length) {
    failCall(`expected calls in order: ${names.join(", ")}`);
  }
};

const assertRequested = (ledger: SideEffectLedger, name: string, options: CallMatchOptions = {}): void => {
  const matches = matchingRequested(ledger, name, options.args);
  if (options.times === undefined && matches.length === 0) {
    failCall(`expected ledger to have requested ${name}`);
  }
  if (options.times !== undefined && matches.length !== options.times) {
    failCall(`expected ${name} to be requested ${String(options.times)} time(s)`);
  }
};

const assertIdempotent = (ledger: SideEffectLedger): void => {
  const keys = ledger.executed
    .map((entry) => entry.idempotencyKey)
    .filter((key): key is string => typeof key === "string");
  if (new Set(keys).size !== keys.length || duplicateUnkeyedCalls(ledger)) {
    failCall("expected ledger to be idempotent (same key never executes twice)");
  }
};

const budgetExpect = (actual: unknown): BudgetExpect => {
  return {
    toBeWithin: (limits): void => {
      assertBudgetWithin(requireBudget(actual), limits);
    },
  };
};

const ledgerExpect = (ledger: SideEffectLedger): LedgerExpect => {
  return {
    toHaveCalled: (name: string, options?: CallMatchOptions): void => {
      assertCalled(ledger, name, options ?? {});
    },
    toHaveRequested: (name: string, options?: CallMatchOptions): void => {
      assertRequested(ledger, name, options ?? {});
    },
    toHaveCalledInOrder: (names: readonly string[]): void => {
      assertOrder(ledger, names);
    },
    toBeIdempotent: (): void => {
      assertIdempotent(ledger);
    },
    not: {
      toHaveCalled: (name: string): void => {
        if (matchingExecuted(ledger, name).length > 0) {
          failCall(`expected ledger not to have called ${name}`);
        }
      },
      toHaveRequested: (name: string): void => {
        if (matchingRequested(ledger, name).length > 0) {
          failCall(`expected ledger not to have requested ${name}`);
        }
      },
    },
  };
};

const expectValue = (actual: unknown): Ae2eExpect => {
  if (isBudget(actual)) {
    return budgetExpect(actual);
  }
  return ledgerExpect(requireLedger(actual));
};

export const expect = expectValue as {
  (actual: BudgetSnapshot): BudgetExpect;
  (actual: SideEffectLedger): LedgerExpect;
  (actual: unknown): Ae2eExpect;
};

export const expectLedger = (actual: unknown): LedgerExpect => {
  return ledgerExpect(requireLedger(actual));
};
