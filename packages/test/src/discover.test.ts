import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { discoverAe2eFiles } from "./discover";

describe("discoverAe2eFiles", () => {
  it("finds ae2e files and skips node_modules", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-discover-"));
    await mkdir(path.join(dir, "nested"));
    await mkdir(path.join(dir, "node_modules"));
    await writeFile(path.join(dir, "one.ae2e.mjs"), "export {}\n");
    await writeFile(path.join(dir, "nested", "two.ae2e.js"), "export {}\n");
    await writeFile(path.join(dir, "node_modules", "skip.ae2e.mjs"), "export {}\n");
    await writeFile(path.join(dir, "plain.test.ts"), "export {}\n");
    const files = await discoverAe2eFiles(dir);
    expect(files.some((file) => file.endsWith("one.ae2e.mjs"))).toBe(true);
    expect(files.some((file) => file.endsWith("two.ae2e.js"))).toBe(true);
    expect(files.some((file) => file.includes("node_modules"))).toBe(false);
  });
});
