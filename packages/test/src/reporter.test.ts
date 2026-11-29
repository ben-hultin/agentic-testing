import { exitCodeForSummary, renderReporter } from "./reporter";
import type { RunSummary } from "./types";

const summary = (overrides: Partial<RunSummary["tests"][number]> = {}): RunSummary => {
  return {
    passed: 1,
    failed: 1,
    skipped: 1,
    tests: [
      { name: "ok", fullName: "ok", status: "passed", sessionId: "s1" },
      { name: "bad", fullName: "bad", status: "failed", sessionId: "s2", error: "boom" },
      { name: "skip", fullName: "skip", status: "skipped", sessionId: "s3", ...overrides },
    ],
  };
};

describe("reporters", () => {
  it("renders spec and json output", () => {
    const spec = renderReporter("spec", summary());
    expect(spec).toContain("pass ok");
    expect(spec).toContain("fail bad");
    expect(spec).toContain("1 passed, 1 failed, 1 skipped");
    const json = renderReporter("json", summary());
    expect(JSON.parse(json).failed).toBe(1);
  });

  it("renders flake rates and JUnit XML", () => {
    const flaky: RunSummary = {
      passed: 1,
      failed: 0,
      skipped: 0,
      tests: [
        {
          name: "refund",
          fullName: "refund",
          status: "passed",
          flake: {
            passRate: 0.9,
            runs: [
              { runIndex: 1, status: "passed", sessionId: "s1" },
              { runIndex: 2, status: "failed", sessionId: "s2", error: "timeout" },
            ],
            failures: [{ runIndex: 2, status: "failed", sessionId: "s2", error: "timeout" }],
          },
        },
      ],
    };
    const spec = renderReporter("spec", flaky);
    expect(spec).toContain("90%");
    expect(spec).toContain("timeout");
    const junit = renderReporter("junit", flaky);
    expect(junit).toContain("<testsuite");
    expect(junit).toContain("refund");
    expect(junit).toContain("timeout");
    expect(junit).toContain("<system-out>");
    expect(junit).not.toContain("<failure");
    expect(renderReporter("junit", summary())).toContain("<skipped/>");
  });

  it("fails empty runs and grep misses", () => {
    expect(exitCodeForSummary({ passed: 0, failed: 0, skipped: 0, tests: [] })).toBe(1);
    expect(
      exitCodeForSummary({
        passed: 0,
        failed: 0,
        skipped: 2,
        tests: [
          { name: "a", fullName: "a", status: "skipped" },
          { name: "b", fullName: "b", status: "skipped" },
        ],
      }),
    ).toBe(1);
    expect(
      exitCodeForSummary({
        passed: 1,
        failed: 0,
        skipped: 1,
        tests: [
          { name: "ok", fullName: "ok", status: "passed" },
          { name: "skip", fullName: "skip", status: "skipped" },
        ],
      }),
    ).toBe(0);
  });
});
