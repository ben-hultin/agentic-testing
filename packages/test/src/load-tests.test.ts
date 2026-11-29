import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createTestRuntime } from "./registry";
import { importTestFile, loadFilesIntoRuntime } from "./load-tests";

describe("loadFilesIntoRuntime", () => {
  it("imports cjs files into the active runtime", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-load-"));
    const file = path.join(dir, "plain.ae2e.cjs");
    await writeFile(file, "module.exports.loaded = true;\n");
    await importTestFile(file);
    const runtime = createTestRuntime();
    let activated = false;
    await loadFilesIntoRuntime([file], runtime, () => {
      activated = true;
    });
    expect(activated).toBe(true);
    expect(runtime.getTests()).toEqual([]);
  });
});
