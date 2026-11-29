import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { importEsmFile, importNamedObject } from "./import-esm.util";
import { InvalidAe2eConfigError } from "./errors";

describe("importEsmFile", () => {
  it("loads CJS and TypeScript modules from the original directory", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-esm-"));
    const cjs = path.join(dir, "mod.cjs");
    const ts = path.join(dir, "mod.ts");
    await writeFile(cjs, "module.exports = { value: 8 };\n");
    await writeFile(ts, "export const value: number = 9;\n");
    expect(((await importEsmFile(cjs)) as { value: number }).value).toBe(8);
    expect(((await importNamedObject(ts)) as { value: number }).value).toBe(9);
  });

  it("rejects modules that do not export an object", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-esm-bad-"));
    const file = path.join(dir, "bad.cjs");
    await writeFile(file, "module.exports = 1;\n");
    await expect(importNamedObject(file)).rejects.toThrow(InvalidAe2eConfigError);
  });

  it("preserves CommonJS evaluation errors for .js files", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-esm-js-"));
    const boom = path.join(dir, "boom.js");
    await writeFile(
      boom,
      "globalThis.__ae2eJsLoads = (globalThis.__ae2eJsLoads ?? 0) + 1;\nthrow new Error('cjs boom');\n",
    );
    await expect(importEsmFile(boom)).rejects.toThrow("cjs boom");
    expect((globalThis as { __ae2eJsLoads?: number }).__ae2eJsLoads).toBe(1);
  });
});
