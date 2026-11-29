import { assertTraceMatchesSchema } from "@ae2e/core";
import type { Trace } from "@ae2e/core";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const writeTraceFile = async (
  resultsDir: string,
  sessionId: string,
  trace: Trace,
  cwd: string,
): Promise<string> => {
  assertTraceMatchesSchema(trace);
  const dir = path.resolve(cwd, resultsDir);
  await mkdir(dir, { recursive: true });
  const filePath = path.join(dir, `${sessionId}.json`);
  await writeFile(filePath, `${JSON.stringify(trace, null, 2)}\n`, "utf8");
  return filePath;
};
