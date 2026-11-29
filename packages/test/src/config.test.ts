import { defineConfig, InvalidAe2eConfigError } from "@ae2e/test";
import { resolveConfig } from "./config";

describe("defineConfig", () => {
  it("accepts scripted proxy options", () => {
    const config = defineConfig({
      seed: 9,
      resultsDir: "tmp-results",
      proxy: { mode: "scripted", scripts: [{ body: { ok: true } }] },
    });
    expect(config.seed).toBe(9);
    expect(resolveConfig(config).mode).toBe("scripted");
    expect(resolveConfig(config).core.resultsDir).toBe("tmp-results");
    const priced = resolveConfig({
      loopThreshold: 4,
      workers: 2,
      prices: { "gpt-4o-mini": { inputUsdPer1M: 1, outputUsdPer1M: 2 } },
    });
    expect(priced.loopThreshold).toBe(4);
    expect(priced.workers).toBe(2);
    expect(priced.prices["gpt-4o-mini"]?.inputUsdPer1M).toBe(1);
  });

  it("rejects invalid modes, commands, and prompts", () => {
    expect(() => resolveConfig({ proxy: { mode: "nope" as "scripted" } })).toThrow(InvalidAe2eConfigError);
    expect(() => resolveConfig({ agent: { command: [] } })).toThrow(InvalidAe2eConfigError);
    expect(() => resolveConfig({ agent: { defaultPrompt: " " } })).toThrow(InvalidAe2eConfigError);
    expect(() => defineConfig({ seed: -1 })).toThrow(InvalidAe2eConfigError);
    expect(() => resolveConfig({ proxy: { scripts: { body: {} } as never } })).toThrow(InvalidAe2eConfigError);
    expect(() => defineConfig({ proxy: { mcp: { server: { kind: "stdio", command: [] } } } })).toThrow(
      InvalidAe2eConfigError,
    );
    expect(() => resolveConfig({ proxy: { mcp: "nope" as never } })).toThrow(InvalidAe2eConfigError);
    expect(() => resolveConfig({ workers: 0 })).toThrow(InvalidAe2eConfigError);
    expect(() => resolveConfig({ prices: { x: { inputUsdPer1M: -1, outputUsdPer1M: 1 } } })).toThrow(
      InvalidAe2eConfigError,
    );
    expect(() => resolveConfig({ prices: 1 as never })).toThrow(InvalidAe2eConfigError);
    expect(() => resolveConfig({ proxy: { mcp: { mocks: [1] as never } } })).toThrow(InvalidAe2eConfigError);
    expect(() => resolveConfig({ proxy: { mcp: { server: { kind: "http", url: "" } } } })).toThrow(
      InvalidAe2eConfigError,
    );
    expect(
      resolveConfig({
        proxy: { mode: "passthrough", mcp: { server: { kind: "http", url: "https://mcp.example/mcp" } } },
      }).mcp?.server,
    ).toEqual({
      kind: "http",
      url: "https://mcp.example/mcp",
    });
    expect(() =>
      defineConfig({ proxy: { mode: "scripted", mcp: { server: { kind: "http", url: "https://mcp.example/mcp" } } } }),
    ).toThrow(InvalidAe2eConfigError);
  });
});
