import { appendTraceEvent, createBudget, createLedger, createTrace } from "@ae2e/core";
import { AssertionError, expect as ae2eExpect } from "@ae2e/test";

const budget = () => {
  let trace = createTrace("expect-budget");
  trace = appendTraceEvent(trace, { type: "session.start", timestampMs: 10, payload: {} });
  trace = appendTraceEvent(trace, {
    type: "model.response",
    timestampMs: 20,
    payload: { model: "gpt-4o-mini", inputTokens: 10, outputTokens: 10, totalTokens: 20 },
  });
  return createBudget(trace, { nowMs: 30 });
};

const ledgerLike = () => createLedger(createTrace("expect-ledger"));

describe("budget expect matcher", () => {
  it("passes when the snapshot is within each provided limit", () => {
    ae2eExpect(budget()).toBeWithin({ steps: 5, tokens: 20, usd: 1, ms: 30 });
  });

  it("fails when any limit is exceeded", () => {
    expect(() => ae2eExpect(budget()).toBeWithin({ tokens: 1 })).toThrow(AssertionError);
    expect(() => ae2eExpect(budget()).toBeWithin({ usd: 0 })).toThrow(/usd/);
    expect(() => ae2eExpect(budget()).toBeWithin({ ms: 0 })).toThrow(/ms/);
    expect("toHaveCalled" in ae2eExpect(budget())).toBe(false);
    expect("toBeWithin" in ae2eExpect(ledgerLike())).toBe(false);
  });
});
