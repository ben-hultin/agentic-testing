import { activateRuntime, getActiveRuntime } from "./api";
import { loadResolvedConfig } from "./load-config";
import { exitCodeForSummary, writeSummary } from "./reporter";
import { createTestRuntime } from "./registry";
import { runRegisteredTests } from "./run-suite";
import type { RunOptions, RunSummary } from "./types";

const defaultIo = {
  write: (text: string): void => {
    process.stdout.write(text);
  },
  writeError: (text: string): void => {
    process.stderr.write(text);
  },
};

export const run = async (options: RunOptions = {}): Promise<{ summary: RunSummary; exitCode: number }> => {
  const cwd = options.cwd ?? process.cwd();
  const config = await loadResolvedConfig(cwd, options.config, options.configPath);
  const runtime = getActiveRuntime();
  const summary = await runRegisteredTests(runtime.getTests(), config, cwd, options.grep);
  writeSummary(options.io ?? defaultIo, options.reporter ?? "spec", summary);
  return { summary, exitCode: exitCodeForSummary(summary) };
};

export const runWithIsolatedRuntime = async (
  register: () => void,
  options: RunOptions = {},
): Promise<{ summary: RunSummary; exitCode: number }> => {
  const previous = getActiveRuntime();
  const runtime = createTestRuntime();
  activateRuntime(runtime);
  try {
    register();
    return await run(options);
  } finally {
    activateRuntime(previous);
  }
};
