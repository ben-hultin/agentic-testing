import { createBudget, createLedger } from "@ae2e/core";
import { startProxy } from "@ae2e/proxy";
import { runConfiguredAgent } from "./agent-run";
import type { EnvFixture, Fixtures, ResolvedAe2eTestConfig } from "./types";

const proxyEnv = (
  sessionId: string,
  openaiBaseUrl: string,
  anthropicBaseUrl: string,
  mcpUrl: string,
): Record<string, string> => {
  return {
    OPENAI_BASE_URL: openaiBaseUrl,
    ANTHROPIC_BASE_URL: anthropicBaseUrl,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY ?? "sk-ae2e-scripted",
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY ?? "sk-ae2e-scripted",
    AE2E_SESSION_ID: sessionId,
    AE2E_MCP_URL: mcpUrl,
  };
};

const createEnvFixture = (
  proxy: Awaited<ReturnType<typeof startProxy>>,
  prices: ResolvedAe2eTestConfig["prices"],
): EnvFixture => {
  return {
    sessionId: proxy.sessionId,
    mode: proxy.mode,
    openaiBaseUrl: proxy.openaiBaseUrl,
    anthropicBaseUrl: proxy.anthropicBaseUrl,
    mcpUrl: proxy.mcpUrl,
    get ledger() {
      return createLedger(proxy.getTrace());
    },
    get budget() {
      return createBudget(proxy.getTrace(), { prices });
    },
    getLedger: (): ReturnType<typeof createLedger> => createLedger(proxy.getTrace()),
    getBudget: () => createBudget(proxy.getTrace(), { prices }),
    getTrace: () => proxy.getTrace(),
    tools: proxy.tools,
    model: proxy.model,
  };
};

export const createFixtures = async (
  config: ResolvedAe2eTestConfig,
  sessionId: string,
  cwd: string,
): Promise<{ fixtures: Fixtures; close: () => Promise<void> }> => {
  const proxy = await startProxy({
    mode: config.mode,
    sessionId,
    seed: config.core.seed,
    scripts: [...config.scripts],
    ...(config.openaiUpstream === undefined ? {} : { openaiUpstream: config.openaiUpstream }),
    ...(config.anthropicUpstream === undefined ? {} : { anthropicUpstream: config.anthropicUpstream }),
    ...(config.fetchImpl === undefined ? {} : { fetchImpl: config.fetchImpl }),
    ...(config.mcp === undefined ? {} : { mcp: config.mcp }),
    loopThreshold: config.loopThreshold,
  });
  const envVars = proxyEnv(sessionId, proxy.openaiBaseUrl, proxy.anthropicBaseUrl, proxy.mcpUrl);
  return {
    close: () => proxy.close(),
    fixtures: {
      env: createEnvFixture(proxy, config.prices),
      agent: {
        run: (prompt?: string) => runConfiguredAgent(config, prompt ?? config.defaultPrompt, envVars, cwd),
      },
    },
  };
};
