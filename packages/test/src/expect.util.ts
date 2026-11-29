import { isSideEffectLedger, stableJsonKey } from "@ae2e/core";
import type { LedgerEntry, SideEffectLedger } from "@ae2e/core";
import { AssertionError } from "./errors";

export const requireLedger = (value: unknown): SideEffectLedger => {
  if (!isSideEffectLedger(value)) {
    throw new AssertionError("expect() requires a side-effect ledger");
  }
  return value;
};

export const sameValue = (left: unknown, right: unknown): boolean => {
  return stableJsonKey(left) === stableJsonKey(right);
};

export const matchingRequested = (
  ledger: SideEffectLedger,
  name: string,
  args?: unknown,
): readonly LedgerEntry[] => {
  return ledger.requested.filter((entry) => entry.name === name && (args === undefined || sameValue(entry.args, args)));
};

export const matchingExecuted = (
  ledger: SideEffectLedger,
  name: string,
  args?: unknown,
): readonly LedgerEntry[] => {
  return ledger.executed.filter((entry) => {
    return entry.name === name && (args === undefined || sameValue(entry.args, args));
  });
};

export const failCall = (message: string): never => {
  throw new AssertionError(message);
};

export const duplicateUnkeyedCalls = (ledger: SideEffectLedger): boolean => {
  const counts = new Map<string, number>();
  for (const entry of ledger.executed) {
    if (typeof entry.idempotencyKey === "string") {
      continue;
    }
    const key = `${entry.name}:${stableJsonKey(entry.args)}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.values()].some((count) => count > 1);
};
