import { canonicalize, stableJsonKey } from "@ae2e/core";

describe("stableJsonKey", () => {
  it("always returns a string, including for undefined and functions", () => {
    expect(typeof stableJsonKey(undefined)).toBe("string");
    expect(stableJsonKey(undefined)).toBe("null");
    expect(typeof stableJsonKey(() => 1)).toBe("string");
    expect(typeof stableJsonKey(Symbol("x"))).toBe("string");
    expect(canonicalize({ b: 1, a: 2 })).toEqual({ a: 2, b: 1 });
  });
});
