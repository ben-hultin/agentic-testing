import { importEsmFile } from "./import-esm.util";
import { createTestRuntime } from "./registry";
import type { TestRuntime } from "./registry";

export const importTestFile = async (filePath: string): Promise<void> => {
  await importEsmFile(filePath);
};

export const loadFilesIntoRuntime = async (
  files: readonly string[],
  runtime: TestRuntime,
  activate: (runtime: TestRuntime) => void,
): Promise<void> => {
  activate(runtime);
  for (const file of files) {
    await importTestFile(file);
  }
};

export { createTestRuntime };
