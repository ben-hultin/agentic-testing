import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { InvalidAe2eConfigError } from "@ae2e/test";
import { loadResolvedConfig } from "./load-config";

describe("loadResolvedConfig", () => {
  it("loads named config from cjs and ts files", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-config-"));
    await writeFile(
      path.join(dir, "ae2e.config.cjs"),
      "module.exports.config = { seed: 4, resultsDir: \"from-cjs\" };\n",
    );
    const cjs = await loadResolvedConfig(dir);
    expect(cjs.core.seed).toBe(4);
    expect(cjs.core.resultsDir).toBe("from-cjs");
    const tsDir = await mkdtemp(path.join(tmpdir(), "ae2e-config-ts-"));
    await writeFile(
      path.join(tsDir, "ae2e.config.ts"),
      "export const config = { seed: 7, resultsDir: \"from-ts\" };\n",
    );
    const ts = await loadResolvedConfig(tsDir);
    expect(ts.core.seed).toBe(7);
  });

  it("uses defaults, explicit config, and rejects missing files", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-config-empty-"));
    const defaults = await loadResolvedConfig(dir);
    expect(defaults.mode).toBe("scripted");
    const explicit = await loadResolvedConfig(dir, { seed: 2 });
    expect(explicit.core.seed).toBe(2);
    await expect(loadResolvedConfig(dir, undefined, "missing.mjs")).rejects.toThrow(InvalidAe2eConfigError);
    await writeFile(path.join(dir, "bad.cjs"), "module.exports = { nope: {} };\n");
    await expect(loadResolvedConfig(dir, undefined, "bad.cjs")).rejects.toThrow(InvalidAe2eConfigError);
  });
});
