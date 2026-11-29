import type { ProcessEnvMap } from "../src/ports";

export const readOptionalUrl = (env: ProcessEnvMap, key: string): string | undefined => {
  const value = env[key];
  if (typeof value !== "string" || value.trim() === "") {
    return undefined;
  }
  return value.trim();
};
