import {
  appendTraceEvent,
  createLedger,
  createTrace,
  InvalidLedgerError,
  isInvalidLedgerError,
  isSideEffectLedger,
} from "@ae2e/core";

describe("createLedger", () => {
  it("separates requested model tool calls from executed tool results", () => {
    let trace = createTrace("ledger-1");
    trace = appendTraceEvent(trace, {
      type: "tool.request",
      timestampMs: 1,
      payload: { name: "refund", args: { order: "1234" }, status: "requested" },
    });
    trace = appendTraceEvent(trace, {
      type: "tool.request",
      timestampMs: 2,
      payload: { name: "delete_user", args: { id: "9" } },
    });
    trace = appendTraceEvent(trace, {
      type: "tool.result",
      timestampMs: 3,
      payload: {
        name: "refund",
        args: { order: "1234" },
        result: { ok: true },
        durationMs: 12,
        idempotencyKey: "refund:1234",
      },
    });
    const ledger = createLedger(trace);
    expect(isSideEffectLedger(ledger)).toBe(true);
    expect(ledger.requested.map((entry) => entry.name)).toEqual(["refund", "delete_user"]);
    expect(ledger.executed).toEqual([
      {
        name: "refund",
        args: { order: "1234" },
        status: "executed",
        result: { ok: true },
        durationMs: 12,
        idempotencyKey: "refund:1234",
      },
    ]);
    expect(ledger.requested.find((entry) => entry.name === "delete_user")?.status).toBe("requested");
  });

  it("skips non-tool events and nameless tool payloads", () => {
    let trace = createTrace("ledger-2");
    trace = appendTraceEvent(trace, { type: "session.start", timestampMs: 0, payload: { mode: "scripted" } });
    trace = appendTraceEvent(trace, { type: "tool.request", timestampMs: 1, payload: { args: {} } });
    expect(createLedger(trace)).toEqual({ requested: [], executed: [] });
  });

  it("rejects an invalid trace", () => {
    expect(() => createLedger({ version: 1 } as never)).toThrow(InvalidLedgerError);
    expect(isInvalidLedgerError(new InvalidLedgerError("bad"))).toBe(true);
    expect(isInvalidLedgerError(new Error("bad"))).toBe(false);
    expect(isSideEffectLedger(null)).toBe(false);
    expect(isSideEffectLedger({ requested: [1], executed: [{}] })).toBe(false);
  });
});
