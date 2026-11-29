import { appendTraceEvent, createBudget, createTrace, DEFAULT_MODEL_PRICES, isBudget } from "@ae2e/core";

const withEvents = () => {
  let trace = createTrace("budget-1");
  trace = appendTraceEvent(trace, { type: "session.start", timestampMs: 1_000, payload: { mode: "scripted" } });
  trace = appendTraceEvent(trace, {
    type: "model.request",
    timestampMs: 1_100,
    payload: { model: "gpt-4o-mini" },
  });
  trace = appendTraceEvent(trace, {
    type: "model.response",
    timestampMs: 1_200,
    payload: { model: "gpt-4o-mini", inputTokens: 1_000, outputTokens: 2_000, totalTokens: 3_000 },
  });
  trace = appendTraceEvent(trace, {
    type: "tool.result",
    timestampMs: 1_300,
    payload: { name: "lookup_user", args: { id: "1" } },
  });
  return trace;
};

describe("createBudget", () => {
  it("sums steps, tokens, usd from the bundled table, and wall-clock ms", () => {
    const budget = createBudget(withEvents(), { nowMs: 2_000 });
    expect(isBudget(budget)).toBe(true);
    expect(budget.steps).toBe(2);
    expect(budget.tokens).toBe(3_000);
    const prices = DEFAULT_MODEL_PRICES["gpt-4o-mini"];
    const expectedUsd = (1_000 * (prices?.inputUsdPer1M ?? 0) + 2_000 * (prices?.outputUsdPer1M ?? 0)) / 1_000_000;
    expect(budget.usd).toBeCloseTo(expectedUsd);
    expect(budget.ms).toBe(1_000);
  });

  it("applies overridable prices", () => {
    const budget = createBudget(withEvents(), {
      nowMs: 2_000,
      prices: { "gpt-4o-mini": { inputUsdPer1M: 1, outputUsdPer1M: 2 } },
    });
    expect(budget.usd).toBeCloseTo(0.005);
  });

  it("prices usd from totalTokens when the input/output split is missing", () => {
    const prices = { "gpt-4o-mini": { inputUsdPer1M: 1, outputUsdPer1M: 4 } };
    const withZeros = createBudget(
      appendTraceEvent(createTrace("total-only-zeros"), {
        type: "model.response",
        timestampMs: 2,
        payload: { model: "gpt-4o-mini", inputTokens: 0, outputTokens: 0, totalTokens: 1_000_000 },
      }),
      { prices },
    );
    expect(withZeros.tokens).toBe(1_000_000);
    expect(withZeros.usd).toBe(4);
    const totalOnly = createBudget(
      appendTraceEvent(createTrace("total-only"), {
        type: "model.response",
        timestampMs: 2,
        payload: { model: "gpt-4o-mini", totalTokens: 1_000_000 },
      }),
      { prices },
    );
    expect(totalOnly.tokens).toBe(1_000_000);
    expect(totalOnly.usd).toBe(4);
  });

  it("uses fallback and prefix prices and rejects invalid traces", () => {
    const unknown = createBudget(
      appendTraceEvent(createTrace("unknown-model"), {
        type: "model.response",
        timestampMs: 2,
        payload: { model: "mystery-7b", inputTokens: 1_000_000, outputTokens: 0, totalTokens: 1_000_000 },
      }),
    );
    expect(unknown.usd).toBe(1);
    expect(isBudget({})).toBe(false);
    const prefixed = createBudget(
      appendTraceEvent(createTrace("prefix"), {
        type: "model.response",
        timestampMs: 2,
        payload: {
          model: "claude-3-5-sonnet-latest",
          inputTokens: 1_000_000,
          outputTokens: 0,
          totalTokens: 1_000_000,
        },
      }),
    );
    expect(prefixed.usd).toBe(3);
    expect(() => createBudget({ version: 1, sessionId: "", events: [] } as never)).toThrow();
  });
});
