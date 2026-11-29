import type { NewTraceEvent, Trace, TraceEvent } from "./trace.types";
import { TRACE_VERSION } from "./trace.types";
import {
  freezePayload,
  freezeTraceEvent,
  isJsonValue,
  isNonEmptyString,
  isPlainObject,
  isTrace,
  isTraceEvent,
  isTraceEventType,
  nextEventId,
} from "./trace.util";

const INVALID_TRACE_BRAND = "InvalidTraceError";

export class InvalidTraceError extends Error {
  public override readonly name = INVALID_TRACE_BRAND;

  public constructor(message: string) {
    super(message);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && value.name === INVALID_TRACE_BRAND;
  }
}

export const isInvalidTraceError = (value: unknown): value is InvalidTraceError => {
  return value instanceof InvalidTraceError;
};

export { isTrace, isTraceEvent, isTraceEventType };

export const createTrace = (sessionId: string): Trace => {
  if (!isNonEmptyString(sessionId)) {
    throw new InvalidTraceError("sessionId must be a non-empty string");
  }
  return Object.freeze({
    version: TRACE_VERSION,
    sessionId,
    events: Object.freeze([]),
  });
};

const freezeExistingEvents = (events: readonly TraceEvent[]): readonly TraceEvent[] => {
  return Object.freeze(events.map((event) => freezeTraceEvent(event)));
};

const freezeJsonPayload = (payload: unknown): Readonly<Record<string, unknown>> => {
  if (!isPlainObject(payload) || !isJsonValue(payload)) {
    throw new InvalidTraceError("payload must be a JSON-like plain object");
  }
  try {
    return freezePayload(payload);
  } catch {
    throw new InvalidTraceError("payload must be a JSON-like plain object");
  }
};

export const appendTraceEvent = (trace: Trace, event: NewTraceEvent): Trace => {
  if (!isTrace(trace)) {
    throw new InvalidTraceError("trace is invalid");
  }
  if (typeof event !== "object" || event === null) {
    throw new InvalidTraceError("event is invalid");
  }
  if (!isTraceEventType(event.type)) {
    throw new InvalidTraceError("unknown event type");
  }
  if (typeof event.timestampMs !== "number" || !Number.isFinite(event.timestampMs) || event.timestampMs < 0) {
    throw new InvalidTraceError("timestampMs must be a non-negative finite number");
  }
  const id = event.id ?? nextEventId(trace.events);
  if (!isNonEmptyString(id)) {
    throw new InvalidTraceError("id must be a non-empty string");
  }
  if (trace.events.some((existing) => existing.id === id)) {
    throw new InvalidTraceError(`duplicate event id: ${id}`);
  }
  const nextEvent: TraceEvent = Object.freeze({
    id,
    type: event.type,
    timestampMs: event.timestampMs,
    payload: freezeJsonPayload(event.payload ?? {}),
  });
  return Object.freeze({
    version: trace.version,
    sessionId: trace.sessionId,
    events: Object.freeze([...freezeExistingEvents(trace.events), nextEvent]),
  });
};
