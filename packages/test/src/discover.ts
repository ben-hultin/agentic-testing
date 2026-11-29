import { readdir } from "node:fs/promises";
import path from "node:path";

const isSkippedDir = (name: string): boolean => {
  return name === "node_modules" || name === "dist" || name === "coverage" || name === "ae2e-results";
};

const isTestFile = (name: string): boolean => {
  return (
    name.endsWith(".ae2e.ts") ||
    name.endsWith(".ae2e.mjs") ||
    name.endsWith(".ae2e.js") ||
    name.endsWith(".ae2e.cjs")
  );
};

export const discoverAe2eFiles = async (cwd: string): Promise<string[]> => {
  const found: string[] = [];
  const walk = async (dir: string): Promise<void> => {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!isSkippedDir(entry.name)) {
          await walk(path.join(dir, entry.name));
        }
        continue;
      }
      if (entry.isFile() && isTestFile(entry.name)) {
        found.push(path.join(dir, entry.name));
      }
    }
  };
  await walk(cwd);
  return found.sort();
};
