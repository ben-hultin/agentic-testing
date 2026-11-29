import { spawnSync } from "node:child_process";
import path from "node:path";

describe("ae2e run sample-agent", () => {
  it("passes scripted streaming tests with zero provider HTTP", () => {
    const bin = path.join(__dirname, "..", "..", "..", "packages", "test", "bin", "ae2e.cjs");
    const cwd = path.join(__dirname, "..");
    const result = spawnSync(process.execPath, [bin, "run", "--reporter", "json", "--grep", "scripted streaming|budget|three runs"], {
      cwd,
      encoding: "utf8",
      env: { ...process.env, OPENAI_API_KEY: "sk-ae2e-scripted" },
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('"failed": 0');
    expect(result.stdout).toContain("lookup_user");
  });

  it("stops a looping agent and reports it", () => {
    const bin = path.join(__dirname, "..", "..", "..", "packages", "test", "bin", "ae2e.cjs");
    const cwd = path.join(__dirname, "..");
    const result = spawnSync(process.execPath, [bin, "run", "--reporter", "spec", "--grep", "looping mock tool"], {
      cwd,
      encoding: "utf8",
      env: { ...process.env, OPENAI_API_KEY: "sk-ae2e-scripted" },
    });
    expect(result.status).toBe(1);
    expect(result.stdout).toMatch(/loop/i);
  });
});
