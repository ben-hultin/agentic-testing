export const TRACE_VERSION = 1 as const;

export const TRACE_EVENT_TYPES = Object.freeze([
  "session.start",
  "model.request",
  "model.response",
  "tool.request",
  "tool.result",
  "fault",
] as const);

export type TraceEventType = (typeof TRACE_EVENT_TYPES)[number];

export type TraceEvent = {
  readonly id: string;
  readonly type: TraceEventType;
  readonly timestampMs: number;
  readonly payload: Readonly<Record<string, unknown>>;
};

export type Trace = {
  readonly version: typeof TRACE_VERSION;
  readonly sessionId: string;
  readonly events: readonly TraceEvent[];
};

export type NewTraceEvent = {
  type: TraceEventType;
  timestampMs: number;
  payload?: Readonly<Record<string, unknown>>;
  id?: string;
};
