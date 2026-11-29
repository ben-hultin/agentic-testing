import { spawnSync } from "node:child_process";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { runCli } from "@ae2e/test";

const collectIo = (): {
  io: { write: (text: string) => void; writeError: (text: string) => void };
  stdout: string;
  stderr: string;
} => {
  let stdout = "";
  let stderr = "";
  return {
    get stdout() {
      return stdout;
    },
    get stderr() {
      return stderr;
    },
    io: {
      write: (text: string): void => {
        stdout += text;
      },
      writeError: (text: string): void => {
        stderr += text;
      },
    },
  };
};

describe("runCli", () => {
  it("prints help and uses CI exit codes", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-cli-"));
    const help = collectIo();
    expect(await runCli(["help"], dir, help.io)).toBe(0);
    expect(help.stdout).toContain("ae2e run");
    const bad = collectIo();
    expect(await runCli(["run", "--reporter", "tap"], dir, bad.io)).toBe(2);
    const grep = collectIo();
    expect(await runCli(["run", "--grep", "["], dir, grep.io)).toBe(2);
    const empty = collectIo();
    expect(await runCli(["run"], dir, empty.io)).toBe(1);
    await writeFile(path.join(dir, "empty.ae2e.cjs"), "module.exports = {};\n");
    const loaded = collectIo();
    expect(await runCli(["run", "--reporter", "json"], dir, loaded.io)).toBe(1);
    expect(loaded.stdout).toContain('"passed": 0');
  });

  it("runs a consumer file through the published CJS CLI", () => {
    const fixture = path.join(__dirname, "..", "fixtures", "cli-sample");
    const bin = path.join(__dirname, "..", "bin", "ae2e.cjs");
    const result = spawnSync(process.execPath, [bin, "run", "--reporter", "json"], {
      cwd: fixture,
      encoding: "utf8",
      env: process.env,
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("cli sample");
    expect(result.stdout).toContain('"passed": 1');
  });

  it("fails when grep matches no tests", async () => {
    const fixture = path.join(__dirname, "..", "fixtures", "cli-sample");
    const miss = collectIo();
    expect(await runCli(["run", "--grep", "does-not-match"], fixture, miss.io)).toBe(1);
    expect(miss.stdout).toContain("skip cli sample");
  });
});
