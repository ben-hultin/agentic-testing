import { InvalidCliArgsError } from "./errors";
import { aggregateRuns } from "./aggregate.util";
import { mapPool } from "./pool.util";
import { runOneTest } from "./run-one";
import type { RegisteredTest, ResolvedAe2eTestConfig, RunSummary, TestResult } from "./types";

export const compileGrep = (grep?: string): RegExp | undefined => {
  if (grep === undefined || grep === "") {
    return undefined;
  }
  try {
    return new RegExp(grep);
  } catch {
    throw new InvalidCliArgsError(`invalid --grep pattern: ${grep}`);
  }
};

export const partitionTests = (
  tests: readonly RegisteredTest[],
  grep?: string,
): { selected: RegisteredTest[]; skipped: TestResult[] } => {
  const pattern = compileGrep(grep);
  const selected: RegisteredTest[] = [];
  const skipped: TestResult[] = [];
  for (const test of tests) {
    if (test.skip || (pattern !== undefined && !pattern.test(test.fullName))) {
      skipped.push({ name: test.name, fullName: test.fullName, status: "skipped" });
    } else {
      selected.push(test);
    }
  }
  return { selected, skipped };
};

const toSummary = (results: readonly TestResult[]): RunSummary => {
  return {
    passed: results.filter((result) => result.status === "passed").length,
    failed: results.filter((result) => result.status === "failed").length,
    skipped: results.filter((result) => result.status === "skipped").length,
    tests: results,
  };
};

const configForTest = (config: ResolvedAe2eTestConfig, test: RegisteredTest): ResolvedAe2eTestConfig => {
  return {
    ...config,
    loopThreshold: test.options.loopThreshold ?? config.loopThreshold,
  };
};

const runStatisticalTest = async (
  test: RegisteredTest,
  config: ResolvedAe2eTestConfig,
  cwd: string,
  index: number,
): Promise<TestResult> => {
  const bound = configForTest(config, test);
  const indexes = Array.from({ length: test.options.runs }, (_, run) => run + 1);
  const results = await mapPool(indexes, Math.min(bound.workers, test.options.runs), (runIndex) => {
    const sessionId = `s${String(bound.core.seed)}-${String(index + 1)}-r${String(runIndex)}`;
    return runOneTest(test, bound, sessionId, cwd);
  });
  return aggregateRuns(test, results);
};

export const runRegisteredTests = async (
  tests: readonly RegisteredTest[],
  config: ResolvedAe2eTestConfig,
  cwd: string,
  grep?: string,
): Promise<RunSummary> => {
  const { selected, skipped } = partitionTests(tests, grep);
  const results: TestResult[] = [];
  for (const [index, test] of selected.entries()) {
    results.push(await runStatisticalTest(test, config, cwd, index));
  }
  return toSummary([...results, ...skipped]);
};
