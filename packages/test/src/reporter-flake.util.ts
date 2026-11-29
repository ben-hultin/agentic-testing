import type { TestResult } from "./types";

export const formatFlakeBlock = (result: TestResult): string => {
  const flake = result.flake;
  if (flake === undefined || flake.runs.length <= 1) {
    return "";
  }
  const rate = `${String(Math.round(flake.passRate * 100))}%`;
  const failed = flake.failures
    .map((failure) => `    run ${String(failure.runIndex)}: ${failure.error ?? "failed"}`)
    .join("\n");
  return `    flake ${rate} (${String(flake.runs.length - flake.failures.length)}/${String(flake.runs.length)})\n${failed}${failed === "" ? "" : "\n"}`;
};
