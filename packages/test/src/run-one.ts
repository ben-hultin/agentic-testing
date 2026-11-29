import { findLoopFault, findToolLoop, formatLoopDetected, LoopDetectedError } from "@ae2e/core";
import type { Fixtures, RegisteredTest, ResolvedAe2eTestConfig, TestResult } from "./types";
import { createFixtures } from "./fixtures";
import { mergeAfterError, persistTrace, runHooks } from "./run-one.util";
import type { RunOutcome } from "./run-one.util";

const toResult = (
  test: RegisteredTest,
  sessionId: string,
  outcome: RunOutcome,
  tracePath: string | undefined,
): TestResult => {
  return {
    name: test.name,
    fullName: test.fullName,
    status: outcome.status,
    sessionId,
    ...(outcome.error === undefined ? {} : { error: outcome.error }),
    ...(tracePath === undefined ? {} : { tracePath }),
  };
};

const enforceLoop = (fixtures: Fixtures, threshold: number): void => {
  const trace = fixtures.env.getTrace();
  const fault = findLoopFault(trace);
  if (fault !== undefined) {
    throw new LoopDetectedError(fault.message, { tool: fault.tool, count: fault.count });
  }
  const hit = findToolLoop(trace, threshold);
  if (hit !== undefined) {
    throw new LoopDetectedError(formatLoopDetected(hit.name, hit.count), { tool: hit.name, count: hit.count });
  }
};

const runBody = async (
  test: RegisteredTest,
  fixtures: Fixtures,
  loopThreshold: number,
): Promise<RunOutcome> => {
  let outcome: RunOutcome = { status: "passed" };
  try {
    await runHooks(test.hooks, fixtures);
    await test.fn(fixtures);
  } catch (error) {
    outcome = mergeAfterError(outcome, error);
  }
  try {
    await runHooks(test.afterHooks, fixtures);
  } catch (error) {
    outcome = mergeAfterError(outcome, error);
  }
  try {
    enforceLoop(fixtures, loopThreshold);
  } catch (error) {
    outcome = mergeAfterError(outcome, error);
  }
  return outcome;
};

export const runOneTest = async (
  test: RegisteredTest,
  config: ResolvedAe2eTestConfig,
  sessionId: string,
  cwd: string,
): Promise<TestResult> => {
  const started = await createFixtures(config, sessionId, cwd);
  try {
    let outcome = await runBody(test, started.fixtures, config.loopThreshold);
    const persisted = await persistTrace(
      config.core.resultsDir,
      sessionId,
      started.fixtures.env.getTrace(),
      cwd,
    );
    if (persisted.error !== undefined) {
      outcome = mergeAfterError(outcome, persisted.error);
    }
    return toResult(test, sessionId, outcome, persisted.path);
  } finally {
    await started.close();
  }
};
