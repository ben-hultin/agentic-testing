export type LedgerCallStatus = "requested" | "executed";

export type LedgerEntry = {
  readonly name: string;
  readonly args: unknown;
  readonly status: LedgerCallStatus;
  readonly result?: unknown;
  readonly durationMs?: number;
  readonly idempotencyKey?: string;
};

export type SideEffectLedger = {
  readonly requested: readonly LedgerEntry[];
  readonly executed: readonly LedgerEntry[];
};
