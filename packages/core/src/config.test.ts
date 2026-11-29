import { createAe2eConfig, DEFAULT_AE2E_CONFIG, InvalidConfigError } from "@ae2e/core";

describe("createAe2eConfig", () => {
  it("returns defaults when no overrides are given", () => {
    expect(createAe2eConfig()).toEqual(DEFAULT_AE2E_CONFIG);
  });

  it("merges overrides without mutating defaults", () => {
    const config = createAe2eConfig({ seed: 99, resultsDir: "tmp-results" });
    expect(config).toEqual({ seed: 99, resultsDir: "tmp-results" });
    expect(DEFAULT_AE2E_CONFIG).toEqual({ seed: 1, resultsDir: "ae2e-results" });
  });

  it("rejects non-integer seeds and empty result directories", () => {
    expect(() => createAe2eConfig({ seed: Number.NaN })).toThrow(InvalidConfigError);
    expect(() => createAe2eConfig({ seed: 1.5 })).toThrow(InvalidConfigError);
    expect(() => createAe2eConfig({ seed: -1 })).toThrow(InvalidConfigError);
    expect(() => createAe2eConfig({ resultsDir: " " })).toThrow(InvalidConfigError);
  });

  it("freezes the shared default config object", () => {
    expect(Object.isFrozen(DEFAULT_AE2E_CONFIG)).toBe(true);
    const mutable = DEFAULT_AE2E_CONFIG as { seed: number };
    try {
      mutable.seed = 99;
    } catch {
      // Frozen objects throw in strict mode and stay unchanged in sloppy mode.
    }
    expect(DEFAULT_AE2E_CONFIG.seed).toBe(1);
    expect(Object.isFrozen(createAe2eConfig())).toBe(true);
    expect(createAe2eConfig().seed).toBe(1);
  });
});
