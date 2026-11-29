import type { Trace, TraceEvent, TraceEventType } from "./trace.types";
import { TRACE_EVENT_TYPES, TRACE_VERSION } from "./trace.types";

export const isTraceEventType = (value: unknown): value is TraceEventType => {
  return typeof value === "string" && (TRACE_EVENT_TYPES as readonly string[]).includes(value);
};

export const isNonEmptyString = (value: unknown): value is string => {
  return typeof value === "string" && value.trim() !== "";
};

export const hasEventId = (events: ReadonlyArray<{ id: string }>, id: string): boolean => {
  return events.some((event) => event.id === id);
};

export const hasUniqueEventIds = (events: ReadonlyArray<{ id: string }>): boolean => {
  const ids = events.map((event) => event.id);
  return new Set(ids).size === ids.length;
};

export const nextEventId = (events: ReadonlyArray<{ id: string }>): string => {
  let n = events.length + 1;
  let id = `evt_${String(n)}`;
  while (hasEventId(events, id)) {
    n += 1;
    id = `evt_${String(n)}`;
  }
  return id;
};

export const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value) as object | null;
  // Accept same-realm and structuredClone/other-realm Object.prototype.
  return proto === null || Object.getPrototypeOf(proto) === null;
};

export const isJsonValue = (value: unknown, seen?: WeakSet<object>): boolean => {
  if (value === null) {
    return true;
  }
  const valueType = typeof value;
  if (valueType === "string" || valueType === "boolean") {
    return true;
  }
  if (valueType === "number") {
    return Number.isFinite(value);
  }
  if (typeof value !== "object") {
    return false;
  }
  const seenObjects = seen ?? new WeakSet<object>();
  if (seenObjects.has(value)) {
    return false;
  }
  seenObjects.add(value);
  if (Array.isArray(value)) {
    return value.every((item) => isJsonValue(item, seenObjects));
  }
  return isPlainObject(value) && Object.values(value).every((item) => isJsonValue(item, seenObjects));
};

export const isTraceEvent = (value: unknown): value is TraceEvent => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const event = value as Partial<TraceEvent>;
  return (
    isNonEmptyString(event.id) &&
    isTraceEventType(event.type) &&
    typeof event.timestampMs === "number" &&
    Number.isFinite(event.timestampMs) &&
    event.timestampMs >= 0 &&
    isPlainObject(event.payload) &&
    isJsonValue(event.payload)
  );
};

export const isTrace = (value: unknown): value is Trace => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Partial<Trace>;
  return (
    candidate.version === TRACE_VERSION &&
    isNonEmptyString(candidate.sessionId) &&
    Array.isArray(candidate.events) &&
    candidate.events.every(isTraceEvent) &&
    hasUniqueEventIds(candidate.events)
  );
};

export const deepFreeze = <T>(value: T): T => {
  if (typeof value !== "object" || value === null || Object.isFrozen(value)) {
    return value;
  }
  Object.freeze(value);
  for (const nested of Object.values(value)) {
    deepFreeze(nested);
  }
  return value;
};

export const freezePayload = (
  payload: Record<string, unknown>,
): Readonly<Record<string, unknown>> => {
  if (!isJsonValue(payload)) {
    throw new Error("payload must be a JSON-like plain object");
  }
  try {
    return deepFreeze(structuredClone(payload));
  } catch {
    throw new Error("payload must be a JSON-like plain object");
  }
};

export const freezeTraceEvent = (event: TraceEvent): TraceEvent => {
  return Object.freeze({
    id: event.id,
    type: event.type,
    timestampMs: event.timestampMs,
    payload: freezePayload({ ...event.payload }),
  });
};
