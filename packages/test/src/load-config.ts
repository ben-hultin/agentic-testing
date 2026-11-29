import { existsSync } from "node:fs";
import path from "node:path";
import { InvalidAe2eConfigError } from "./errors";
import { resolveConfig } from "./config";
import { importNamedObject } from "./import-esm.util";
import type { Ae2eTestConfig, ResolvedAe2eTestConfig } from "./types";

const CONFIG_FILES = ["ae2e.config.ts", "ae2e.config.cjs", "ae2e.config.mjs", "ae2e.config.js"] as const;

export const findConfigPath = (cwd: string, configPath?: string): string | undefined => {
  if (configPath !== undefined) {
    const resolved = path.resolve(cwd, configPath);
    if (!existsSync(resolved)) {
      throw new InvalidAe2eConfigError(`config file not found: ${resolved}`);
    }
    return resolved;
  }
  return CONFIG_FILES.map((name) => path.join(cwd, name)).find((file) => existsSync(file));
};

const looksLikeConfig = (mod: Record<string, unknown>): boolean => {
  return "seed" in mod || "resultsDir" in mod || "proxy" in mod || "agent" in mod;
};

const readConfigExport = (mod: Record<string, unknown>): Ae2eTestConfig => {
  if (mod.config !== undefined) {
    return mod.config as Ae2eTestConfig;
  }
  if (mod.default !== undefined && typeof mod.default === "object" && mod.default !== null) {
    return mod.default as Ae2eTestConfig;
  }
  if (looksLikeConfig(mod)) {
    return mod as Ae2eTestConfig;
  }
  throw new InvalidAe2eConfigError("config file must export a named config");
};

export const importConfigModule = async (filePath: string): Promise<Record<string, unknown>> => {
  return importNamedObject(filePath);
};

export const loadResolvedConfig = async (
  cwd: string,
  explicit?: Ae2eTestConfig,
  configPath?: string,
): Promise<ResolvedAe2eTestConfig> => {
  if (explicit !== undefined) {
    return resolveConfig(explicit);
  }
  const found = findConfigPath(cwd, configPath);
  if (found === undefined) {
    return resolveConfig({});
  }
  const mod = await importConfigModule(found);
  return resolveConfig(readConfigExport(mod));
};
