import { isTrace } from "./trace";
import type { Trace } from "./trace.types";
import type { LedgerEntry, SideEffectLedger } from "./ledger.types";
import { entryFromEvent, isLedgerEntry } from "./ledger.util";

export class InvalidLedgerError extends Error {
  public override readonly name = "InvalidLedgerError";

  public constructor(message: string) {
    super(message);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && value.name === "InvalidLedgerError";
  }
}

export const isInvalidLedgerError = (value: unknown): value is InvalidLedgerError => {
  return value instanceof InvalidLedgerError;
};

const freezeEntries = (entries: readonly LedgerEntry[]): readonly LedgerEntry[] => {
  return Object.freeze(entries.map((entry) => Object.freeze({ ...entry })));
};

export const createLedger = (trace: Trace): SideEffectLedger => {
  if (!isTrace(trace)) {
    throw new InvalidLedgerError("trace is invalid");
  }
  const entries = trace.events
    .map((event) => entryFromEvent(event))
    .filter((entry): entry is LedgerEntry => entry !== undefined);
  return Object.freeze({
    requested: freezeEntries(entries.filter((entry) => entry.status === "requested")),
    executed: freezeEntries(entries.filter((entry) => entry.status === "executed")),
  });
};

export const isSideEffectLedger = (value: unknown): value is SideEffectLedger => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Partial<SideEffectLedger>;
  return (
    Array.isArray(candidate.requested) &&
    Array.isArray(candidate.executed) &&
    candidate.requested.every(isLedgerEntry) &&
    candidate.executed.every(isLedgerEntry)
  );
};
