import type { FlakeRun, RegisteredTest, TestResult } from "./types";

export const toFlakeRun = (result: TestResult, runIndex: number): FlakeRun => {
  return {
    runIndex,
    status: result.status,
    ...(result.sessionId === undefined ? {} : { sessionId: result.sessionId }),
    ...(result.error === undefined ? {} : { error: result.error }),
    ...(result.tracePath === undefined ? {} : { tracePath: result.tracePath }),
  };
};

export const aggregateRuns = (test: RegisteredTest, results: readonly TestResult[]): TestResult => {
  if (test.options.runs === 1 && results[0] !== undefined) {
    return results[0];
  }
  const runs = results.map((result, index) => toFlakeRun(result, index + 1));
  const failures = runs.filter((run) => run.status === "failed");
  const passedRuns = runs.filter((run) => run.status === "passed").length;
  const status = passedRuns >= test.options.minPass ? "passed" : "failed";
  const first = results[0];
  const failed = results.find((result) => result.status === "failed") ?? first;
  const passRate = runs.length === 0 ? 0 : passedRuns / runs.length;
  const reasons = failures.map((failure) => failure.error).filter((item): item is string => item !== undefined);
  return {
    name: test.name,
    fullName: test.fullName,
    status,
    ...(failed?.sessionId === undefined ? {} : { sessionId: failed.sessionId }),
    ...(failed?.tracePath === undefined ? {} : { tracePath: failed.tracePath }),
    ...(status === "failed"
      ? {
          error: `pass rate ${String(passedRuns)}/${String(runs.length)} below minPass ${String(test.options.minPass)}${reasons.length > 0 ? `: ${reasons.join("; ")}` : ""}`,
        }
      : {}),
    flake: { passRate, runs, failures },
  };
};
