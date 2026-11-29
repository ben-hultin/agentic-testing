import { appendTraceEvent, createLedger, createTrace } from "@ae2e/core";
import { AssertionError, expect as ae2eExpect, expectLedger } from "@ae2e/test";

const ledgerWith = (
  executed: Array<{ name: string; args?: unknown; key?: string }>,
  requested: Array<{ name: string }> = [],
) => {
  let trace = createTrace("expect-1");
  for (const entry of requested) {
    trace = appendTraceEvent(trace, {
      type: "tool.request",
      timestampMs: 1,
      payload: { name: entry.name, args: {} },
    });
  }
  for (const [index, entry] of executed.entries()) {
    trace = appendTraceEvent(trace, {
      type: "tool.result",
      timestampMs: index + 2,
      payload: {
        name: entry.name,
        args: entry.args ?? {},
        result: { ok: true },
        ...(entry.key === undefined ? {} : { idempotencyKey: entry.key }),
      },
    });
  }
  return createLedger(trace);
};

describe("ledger expect matchers", () => {
  it("asserts executed calls, order, and idempotency", () => {
    const ledger = ledgerWith(
      [
        { name: "lookup_user", args: { id: "1" } },
        { name: "refund", args: { order: "2" }, key: "refund:2" },
      ],
      [{ name: "delete_user" }],
    );
    ae2eExpect(ledger).toHaveCalled("lookup_user", { times: 1, args: { id: "1" } });
    expect(() => ae2eExpect(ledger).toHaveCalled("lookup_user", { args: { id: "1", idempotencyKey: "x" } })).toThrow(
      AssertionError,
    );
    ae2eExpect(ledger).not.toHaveCalled("delete_user");
    ae2eExpect(ledger).toHaveRequested("delete_user");
    ae2eExpect(ledger).not.toHaveRequested("lookup_user");
    ae2eExpect(ledger).toHaveCalledInOrder(["lookup_user", "refund"]);
    ae2eExpect(ledger).toBeIdempotent();
    expectLedger(ledger).toHaveCalled("lookup_user");
  });

  it("fails when delete_user was executed", () => {
    const ledger = ledgerWith([{ name: "delete_user" }]);
    expect(() => ae2eExpect(ledger).not.toHaveCalled("delete_user")).toThrow(AssertionError);
    expect(() => ae2eExpect(ledger).toHaveCalled("missing")).toThrow(/have called missing/);
    expect(() => ae2eExpect(ledger).toHaveCalled("delete_user", { times: 2 })).toThrow(/2 time/);
    expect(() => ae2eExpect(ledger).toHaveCalledInOrder(["lookup_user"])).toThrow(/in order/);
  });

  it("fails when the same idempotency key executes twice", () => {
    const ledger = ledgerWith([
      { name: "refund", key: "same" },
      { name: "refund", key: "same" },
    ]);
    expect(() => ae2eExpect(ledger).toBeIdempotent()).toThrow(/idempotent/);
    const unkeyed = ledgerWith([{ name: "refund" }, { name: "refund" }]);
    expect(() => ae2eExpect(unkeyed).toBeIdempotent()).toThrow(/idempotent/);
    expect(() => ae2eExpect({})).toThrow(/side-effect ledger/);
  });
});
