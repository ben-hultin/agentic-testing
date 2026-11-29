import * as faults from "@ae2e/faults";

describe("@ae2e/faults public contract", () => {
  it("exports injector, kinds, and catchable spec errors", () => {
    expect(typeof faults.createFaultInjector).toBe("function");
    expect(faults.FAULT_KINDS).toEqual(["timeout", "hang", "rate_limit", "server_error", "malformed"]);
    expect(typeof faults.InvalidFaultSpecError).toBe("function");
    expect(typeof faults.InvalidSeedError).toBe("function");
    expect(typeof faults.isInvalidSeedError).toBe("function");
    expect(faults.isInvalidFaultSpecError(new faults.InvalidFaultSpecError("bad"))).toBe(true);
    expect(faults.isInvalidFaultSpecError({ name: "InvalidFaultSpecError" })).toBe(false);
    expect("packageName" in faults).toBe(false);
    expect("matchesFaultFilters" in faults).toBe(false);
  });
});
