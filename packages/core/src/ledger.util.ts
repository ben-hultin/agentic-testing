import type { TraceEvent } from "./trace.types";
import { isPlainObject } from "./trace.util";
import type { LedgerCallStatus, LedgerEntry } from "./ledger.types";

const asRecord = (value: unknown): Record<string, unknown> | undefined => {
  return isPlainObject(value) ? value : undefined;
};

const optionalString = (value: unknown): string | undefined => {
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
};

const optionalNumber = (value: unknown): number | undefined => {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
};

export const isLedgerStatus = (value: unknown): value is LedgerCallStatus => {
  return value === "requested" || value === "executed";
};

export const isLedgerEntry = (value: unknown): value is LedgerEntry => {
  if (!isPlainObject(value) || typeof value.name !== "string" || value.name.trim() === "") {
    return false;
  }
  if (!isLedgerStatus(value.status) || value.args === undefined) {
    return false;
  }
  if (value.durationMs !== undefined && optionalNumber(value.durationMs) === undefined) {
    return false;
  }
  if (value.idempotencyKey !== undefined && optionalString(value.idempotencyKey) === undefined) {
    return false;
  }
  return true;
};

export const entryFromEvent = (event: TraceEvent): LedgerEntry | undefined => {
  if (event.type !== "tool.request" && event.type !== "tool.result") {
    return undefined;
  }
  const payload = asRecord(event.payload);
  const name = optionalString(payload?.name);
  if (payload === undefined || name === undefined) {
    return undefined;
  }
  const status: LedgerCallStatus = event.type === "tool.result" ? "executed" : "requested";
  const durationMs = optionalNumber(payload.durationMs);
  const idempotencyKey = optionalString(payload.idempotencyKey);
  const entry: LedgerEntry = {
    name,
    args: payload.args ?? {},
    status,
    ...(payload.result === undefined ? {} : { result: payload.result }),
    ...(durationMs === undefined ? {} : { durationMs }),
    ...(idempotencyKey === undefined ? {} : { idempotencyKey }),
  };
  return Object.freeze(entry);
};
