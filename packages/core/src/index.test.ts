import * as core from "@ae2e/core";

describe("@ae2e/core public contract", () => {
  it("exports the Phase 0 consumer surface", () => {
    expect(typeof core.createSeededRng).toBe("function");
    expect(typeof core.createTrace).toBe("function");
    expect(typeof core.appendTraceEvent).toBe("function");
    expect(typeof core.createAe2eConfig).toBe("function");
    expect(core.TRACE_VERSION).toBe(1);
    expect(core.TRACE_EVENT_TYPES).toContain("model.request");
    expect(core.TRACE_EVENT_TYPES).toContain("tool.request");
    expect(core.TRACE_EVENT_TYPES).toContain("tool.result");
    expect(typeof core.createLedger).toBe("function");
    expect(typeof core.createBudget).toBe("function");
    expect(typeof core.isBudget).toBe("function");
    expect(typeof core.findToolLoop).toBe("function");
    expect(typeof core.findLoopFault).toBe("function");
    expect(typeof core.lookupModelPrice).toBe("function");
    expect(typeof core.stableJsonKey).toBe("function");
    expect(typeof core.LoopDetectedError).toBe("function");
    expect("hasLoopFault" in core).toBe(false);
    expect("countExecutedTool" in core).toBe(false);
    expect(core.DEFAULT_MODEL_PRICES["gpt-4o-mini"]).toEqual({
      inputUsdPer1M: 0.15,
      outputUsdPer1M: 0.6,
    });
    expect(typeof core.isSideEffectLedger).toBe("function");
    expect(typeof core.isInvalidLedgerError).toBe("function");
    expect(core.isTraceEventType("model.request")).toBe(true);
    expect(core.isTrace(core.createTrace("session-guard"))).toBe(true);
    expect(typeof core.assertTraceMatchesSchema).toBe("function");
    expect(typeof core.validateTraceSchema).toBe("function");
    expect(core.TRACE_JSON_SCHEMA.title).toBe("Ae2eTrace");
    expect(core.isTraceEvent({
      id: "evt_1",
      type: "fault",
      timestampMs: 0,
      payload: {},
    })).toBe(true);
    expect(core.DEFAULT_AE2E_CONFIG.resultsDir).toBe("ae2e-results");
  });

  it("exposes catchable error constructors and name-based guards", () => {
    const seedError = new core.InvalidSeedError(1);
    const rangeError = new core.InvalidRngRangeError(1, 1);
    const traceError = new core.InvalidTraceError("bad");
    const configError = new core.InvalidConfigError("bad");
    expect(seedError).toBeInstanceOf(core.InvalidSeedError);
    expect(rangeError).toBeInstanceOf(core.InvalidRngRangeError);
    expect(traceError).toBeInstanceOf(core.InvalidTraceError);
    expect(configError).toBeInstanceOf(core.InvalidConfigError);
    expect(core.isInvalidSeedError(seedError)).toBe(true);
    expect(core.isInvalidRngRangeError(rangeError)).toBe(true);
    expect(core.isInvalidTraceError(traceError)).toBe(true);
    expect(core.isInvalidConfigError(configError)).toBe(true);
    expect(core.isInvalidSeedError({ name: "InvalidSeedError" })).toBe(false);
    expect(core.isInvalidSeedError(new Error("nope"))).toBe(false);
  });
});
