import { formatFlakeBlock } from "./reporter-flake.util";
import { renderJunit } from "./reporter-junit.util";
import type { CliIo, ReporterName, RunSummary, TestResult } from "./types";

const formatSpecLine = (result: TestResult): string => {
  if (result.status === "passed") {
    return `  pass ${result.fullName}\n${formatFlakeBlock(result)}`;
  }
  if (result.status === "skipped") {
    return `  skip ${result.fullName}\n`;
  }
  return `  fail ${result.fullName}\n    ${result.error ?? "failed"}\n${formatFlakeBlock(result)}`;
};

export const renderReporter = (reporter: ReporterName, summary: RunSummary): string => {
  if (reporter === "json") {
    return `${JSON.stringify(summary, null, 2)}\n`;
  }
  if (reporter === "junit") {
    return renderJunit(summary);
  }
  const lines = summary.tests.map(formatSpecLine).join("");
  return `${lines}\n${String(summary.passed)} passed, ${String(summary.failed)} failed, ${String(summary.skipped)} skipped\n`;
};

export const writeSummary = (io: CliIo, reporter: ReporterName, summary: RunSummary): void => {
  io.write(renderReporter(reporter, summary));
};

export const exitCodeForSummary = (summary: RunSummary): number => {
  if (summary.passed === 0 || summary.failed > 0) {
    return 1;
  }
  return 0;
};
