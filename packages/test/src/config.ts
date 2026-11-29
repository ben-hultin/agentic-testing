import { createAe2eConfig, isInvalidConfigError } from "@ae2e/core";
import type { Ae2eConfig } from "@ae2e/core";
import { InvalidAe2eConfigError } from "./errors";
import { readPositiveInt, readPrices } from "./config-budget.util";
import { readMcpOptions } from "./mcp-config.util";
import type { Ae2eTestConfig, ResolvedAe2eTestConfig } from "./types";

export const defineConfig = (config: Ae2eTestConfig): Ae2eTestConfig => {
  return resolveConfig(config).source;
};

const isMode = (value: unknown): value is ResolvedAe2eTestConfig["mode"] => {
  return value === "passthrough" || value === "scripted";
};

const readCommand = (value: unknown): readonly string[] | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (!Array.isArray(value) || value.length === 0 || value.some((part) => typeof part !== "string")) {
    throw new InvalidAe2eConfigError("agent.command must be a non-empty string array");
  }
  return value as string[];
};

const isScriptBody = (value: unknown): value is { body: Record<string, unknown> } => {
  if (typeof value !== "object" || value === null || Array.isArray(value) || !("body" in value)) {
    return false;
  }
  const body = (value as { body: unknown }).body;
  return typeof body === "object" && body !== null && !Array.isArray(body);
};

const readScripts = (value: unknown): ResolvedAe2eTestConfig["scripts"] => {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value) || value.some((script) => !isScriptBody(script))) {
    throw new InvalidAe2eConfigError("proxy.scripts must be an array of objects with a JSON body");
  }
  return value as ResolvedAe2eTestConfig["scripts"];
};

export const resolveConfig = (
  config: Ae2eTestConfig = {},
): ResolvedAe2eTestConfig & { source: Ae2eTestConfig } => {
  let core: Ae2eConfig;
  try {
    core = createAe2eConfig({
      ...(config.seed === undefined ? {} : { seed: config.seed }),
      ...(config.resultsDir === undefined ? {} : { resultsDir: config.resultsDir }),
    });
  } catch (error) {
    if (isInvalidConfigError(error)) {
      throw new InvalidAe2eConfigError(error.message);
    }
    throw error;
  }
  const mode = config.proxy?.mode ?? "scripted";
  if (!isMode(mode)) {
    throw new InvalidAe2eConfigError("proxy.mode must be passthrough or scripted");
  }
  const defaultPrompt = config.agent?.defaultPrompt ?? "Say hello in one short sentence.";
  if (defaultPrompt.trim() === "") {
    throw new InvalidAe2eConfigError("agent.defaultPrompt must be a non-empty string");
  }
  const command = readCommand(config.agent?.command);
  const mcp = readMcpOptions(config.proxy?.mcp);
  if (mode === "scripted" && mcp?.server !== undefined) {
    throw new InvalidAe2eConfigError("proxy.mcp.server is only allowed when proxy.mode is passthrough");
  }
  const resolved: ResolvedAe2eTestConfig = {
    core,
    mode,
    scripts: readScripts(config.proxy?.scripts),
    defaultPrompt,
    ...(config.proxy?.openaiUpstream === undefined ? {} : { openaiUpstream: config.proxy.openaiUpstream }),
    ...(config.proxy?.anthropicUpstream === undefined
      ? {}
      : { anthropicUpstream: config.proxy.anthropicUpstream }),
    ...(config.proxy?.fetchImpl === undefined ? {} : { fetchImpl: config.proxy.fetchImpl }),
    ...(mcp === undefined ? {} : { mcp }),
    ...(command === undefined ? {} : { command }),
    ...(config.agent?.run === undefined ? {} : { run: config.agent.run }),
    prices: readPrices(config.prices),
    loopThreshold: readPositiveInt(config.loopThreshold, 3, "loopThreshold"),
    workers: readPositiveInt(config.workers, 4, "workers"),
  };
  return Object.freeze({ ...resolved, source: Object.freeze({ ...config }) });
};
