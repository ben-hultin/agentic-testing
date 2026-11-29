import type { RunSummary, TestResult } from "./types";

const xmlEscape = (value: string): string => {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
};

const flakeSystemOut = (result: TestResult): string => {
  const flake = result.flake;
  if (flake === undefined || flake.failures.length === 0) {
    return "";
  }
  const lines = flake.failures.map((failure) => `run ${String(failure.runIndex)}: ${failure.error ?? "failed"}`);
  return `    <system-out>${xmlEscape(lines.join("\n"))}</system-out>\n`;
};

const testcaseXml = (result: TestResult): string => {
  const name = xmlEscape(result.fullName);
  if (result.status === "skipped") {
    return `  <testcase name="${name}"><skipped/></testcase>`;
  }
  if (result.status === "failed") {
    const message = xmlEscape(result.error ?? "failed");
    return `  <testcase name="${name}"><failure message="${message}"/>\n${flakeSystemOut(result)}  </testcase>`;
  }
  const extra = flakeSystemOut(result);
  if (extra !== "") {
    return `  <testcase name="${name}">\n${extra}  </testcase>`;
  }
  return `  <testcase name="${name}"/>`;
};

export const renderJunit = (summary: RunSummary): string => {
  const cases = summary.tests.map(testcaseXml).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<testsuite tests="${String(summary.tests.length)}" failures="${String(summary.failed)}" skipped="${String(summary.skipped)}">\n${cases}\n</testsuite>\n`;
};
