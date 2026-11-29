import {
  appendTraceEvent,
  createTrace,
  InvalidTraceError,
  isTrace,
  isTraceEvent,
  TRACE_EVENT_TYPES,
  TRACE_VERSION,
} from "@ae2e/core";

describe("trace helpers", () => {
  it("creates an empty versioned trace", () => {
    const trace = createTrace("session-1");
    expect(trace).toEqual({
      version: TRACE_VERSION,
      sessionId: "session-1",
      events: [],
    });
  });

  it("appends events immutably with generated ids", () => {
    const original = createTrace("session-1");
    const next = appendTraceEvent(original, {
      type: "model.request",
      timestampMs: 10,
      payload: { model: "gpt-4.1" },
    });
    expect(original.events).toHaveLength(0);
    expect(next.events).toEqual([
      {
        id: "evt_1",
        type: "model.request",
        timestampMs: 10,
        payload: { model: "gpt-4.1" },
      },
    ]);
  });

  it("honors an explicit event id and default payload", () => {
    const trace = appendTraceEvent(createTrace("session-2"), {
      type: "fault",
      timestampMs: 0,
      id: "fault-1",
    });
    expect(trace.events[0]).toEqual({
      id: "fault-1",
      type: "fault",
      timestampMs: 0,
      payload: {},
    });
  });

  it("rejects empty session ids and invalid events", () => {
    expect(() => createTrace(" ")).toThrow(InvalidTraceError);
    const trace = createTrace("session-3");
    expect(() =>
      appendTraceEvent(trace, {
        type: "not-a-type" as "fault",
        timestampMs: 1,
      }),
    ).toThrow(InvalidTraceError);
    expect(() =>
      appendTraceEvent(trace, {
        type: "tool.result",
        timestampMs: -1,
      }),
    ).toThrow(InvalidTraceError);
    expect(() =>
      appendTraceEvent(trace, {
        type: "tool.result",
        timestampMs: 1,
        id: " ",
      }),
    ).toThrow(InvalidTraceError);
  });

  it("rejects duplicate event ids and skips colliding auto ids", () => {
    const withExplicit = appendTraceEvent(createTrace("session-4"), {
      type: "fault",
      timestampMs: 0,
      id: "evt_2",
    });
    expect(() =>
      appendTraceEvent(withExplicit, {
        type: "model.request",
        timestampMs: 1,
        id: "evt_2",
      }),
    ).toThrow(InvalidTraceError);
    const next = appendTraceEvent(withExplicit, {
      type: "model.request",
      timestampMs: 1,
    });
    expect(next.events[1]?.id).toBe("evt_3");
  });

  it("copies payload so later mutation does not change the trace", () => {
    const payload = { model: "gpt-4.1" };
    const trace = appendTraceEvent(createTrace("session-5"), {
      type: "model.request",
      timestampMs: 1,
      payload,
    });
    payload.model = "mutated";
    expect(trace.events[0]?.payload).toEqual({ model: "gpt-4.1" });
    expect(Object.isFrozen(trace)).toBe(true);
    expect(Object.isFrozen(TRACE_EVENT_TYPES)).toBe(true);
  });

  it("rejects non-object payloads and deep-freezes nested payload values", () => {
    expect(() =>
      appendTraceEvent(createTrace("session-9"), {
        type: "model.request",
        timestampMs: 1,
        payload: ["not", "an", "object"] as never,
      }),
    ).toThrow(/payload must be a JSON-like plain object/);
    const nested = { model: { name: "gpt-4.1" } };
    const trace = appendTraceEvent(createTrace("session-10"), {
      type: "model.request",
      timestampMs: 1,
      payload: nested,
    });
    nested.model.name = "mutated";
    const stored = trace.events[0]?.payload.model as { name: string };
    expect(stored.name).toBe("gpt-4.1");
    expect(Object.isFrozen(stored)).toBe(true);
  });

  it("rejects non-cloneable payload values as InvalidTraceError", () => {
    expect(() =>
      appendTraceEvent(createTrace("session-11"), {
        type: "model.request",
        timestampMs: 1,
        payload: { fn: () => undefined } as never,
      }),
    ).toThrow(InvalidTraceError);
  });

  it("accepts appended traces and structured-clone payloads", () => {
    const trace = appendTraceEvent(createTrace("session-clone"), {
      type: "fault",
      timestampMs: 0,
      payload: { ok: true, count: 2, nested: [null, { flag: false }] },
    });
    expect(isTrace(trace)).toBe(true);
    expect(isTraceEvent(trace.events[0])).toBe(true);
    expect(trace.events[0]?.payload).toEqual({
      ok: true,
      count: 2,
      nested: [null, { flag: false }],
    });
    expect(isTrace(structuredClone(trace))).toBe(true);
    expect(isTraceEvent(structuredClone(trace.events[0]))).toBe(true);
  });

  it("rejects circular and class-instance payloads", () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(() =>
      appendTraceEvent(createTrace("session-cycle"), {
        type: "fault",
        timestampMs: 0,
        payload: circular,
      }),
    ).toThrow(InvalidTraceError);
    class Box {
      public readonly value = 1;
    }
    expect(() =>
      appendTraceEvent(createTrace("session-class"), {
        type: "fault",
        timestampMs: 0,
        payload: { box: new Box() } as never,
      }),
    ).toThrow(InvalidTraceError);
  });

  it("rejects a missing trace or event object", () => {
    expect(() => appendTraceEvent(undefined as never, { type: "fault", timestampMs: 0 })).toThrow(
      InvalidTraceError,
    );
    expect(() => appendTraceEvent(createTrace("session-6"), null as never)).toThrow(InvalidTraceError);
  });

  it("rejects a forged trace whose events are not valid", () => {
    const forged = {
      version: TRACE_VERSION,
      sessionId: "session-7",
      events: [1],
    };
    expect(() =>
      appendTraceEvent(forged as never, { type: "fault", timestampMs: 0 }),
    ).toThrow(InvalidTraceError);
    expect(() =>
      appendTraceEvent(createTrace("session-8"), { type: 123, timestampMs: "now" } as never),
    ).toThrow(InvalidTraceError);
  });

  it("rejects traces whose events reuse the same id", () => {
    const event = {
      id: "evt_1",
      type: "fault" as const,
      timestampMs: 0,
      payload: {},
    };
    const forged = {
      version: TRACE_VERSION,
      sessionId: "session-dup",
      events: [event, { ...event, timestampMs: 1 }],
    };
    expect(isTrace(forged)).toBe(false);
    expect(() =>
      appendTraceEvent(forged as never, { type: "fault", timestampMs: 2 }),
    ).toThrow(InvalidTraceError);
  });
});
