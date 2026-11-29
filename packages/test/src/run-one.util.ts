import type { Fixtures, HookFn, TestStatus } from "./types";
import { writeTraceFile } from "../dao/trace";
import type { Trace } from "@ae2e/core";

export const errorMessage = (error: unknown): string => {
  return error instanceof Error ? error.message : "unknown error";
};

export const runHooks = async (hooks: readonly HookFn[], fixtures: Fixtures): Promise<void> => {
  for (const hook of hooks) {
    await hook(fixtures);
  }
};

export const persistTrace = async (
  resultsDir: string,
  sessionId: string,
  trace: Trace,
  cwd: string,
): Promise<{ path?: string; error?: unknown }> => {
  try {
    return { path: await writeTraceFile(resultsDir, sessionId, trace, cwd) };
  } catch (error) {
    return { error };
  }
};

export type RunOutcome = {
  readonly status: TestStatus;
  readonly error?: string;
};

export const mergeAfterError = (outcome: RunOutcome, error: unknown): RunOutcome => {
  const message = errorMessage(error);
  if (outcome.status === "failed") {
    return { status: "failed", error: `${outcome.error ?? "failed"}; ${message}` };
  }
  return { status: "failed", error: message };
};
