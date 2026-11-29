import * as ae2e from "@ae2e/test";

describe("@ae2e/test public contract", () => {
  it("exports the Phase 1 runner surface", () => {
    expect(typeof ae2e.test).toBe("function");
    expect(typeof ae2e.describe).toBe("function");
    expect(typeof ae2e.beforeEach).toBe("function");
    expect(typeof ae2e.afterEach).toBe("function");
    expect(typeof ae2e.test.skip).toBe("function");
    expect(typeof ae2e.defineConfig).toBe("function");
    expect(typeof ae2e.run).toBe("function");
    expect(typeof ae2e.runCli).toBe("function");
    expect(typeof ae2e.expect).toBe("function");
    expect(typeof ae2e.expectLedger).toBe("function");
    expect(typeof ae2e.createBudget).toBe("function");
    expect(typeof ae2e.isBudget).toBe("function");
    expect(typeof ae2e.findToolLoop).toBe("function");
    expect(typeof ae2e.findLoopFault).toBe("function");
    expect(typeof ae2e.DEFAULT_MODEL_PRICES).toBe("object");
    expect(typeof ae2e.LoopDetectedError).toBe("function");
    expect(typeof ae2e.isLoopDetectedError).toBe("function");
    expect(typeof ae2e.defineTool).toBe("function");
    expect(typeof ae2e.createLedger).toBe("function");
    expect(typeof ae2e.isInvalidLedgerError).toBe("function");
    expect(typeof ae2e.isAssertionError).toBe("function");
    expect(typeof ae2e.isInvalidAe2eConfigError).toBe("function");
    expect("packageName" in ae2e).toBe(false);
    expect("createFixtures" in ae2e).toBe(false);
    expect("parseCliArgs" in ae2e).toBe(false);
    expect("createTestRuntime" in ae2e).toBe(false);
    expect("runWithIsolatedRuntime" in ae2e).toBe(false);
    expect("createFaultInjector" in ae2e).toBe(false);
    expect(typeof ae2e.InvalidFaultSpecError).toBe("function");
    expect(typeof ae2e.isInvalidFaultSpecError).toBe("function");
  });
});
