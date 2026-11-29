import { parsePrompt, parseProvider, readApiKey } from "./cli.util";
import type { Completer, CompleterFactories, ProcessEnvMap, ProviderName } from "./ports";
import { MissingCompleterError } from "./ports";
import { runSampleAgent } from "./run-agent";

export type CliIo = {
  write: (text: string) => void;
  writeError: (text: string) => void;
};

const selectCompleter = (
  provider: ProviderName,
  apiKey: string,
  factories: CompleterFactories,
): Completer => {
  const create = factories[provider];
  if (typeof create !== "function") {
    throw new MissingCompleterError(provider);
  }
  return create(apiKey);
};

export const runCli = async (
  env: ProcessEnvMap,
  args: string[],
  io: CliIo,
  factories: CompleterFactories,
): Promise<number> => {
  try {
    const provider = parseProvider(env.AE2E_PROVIDER);
    const prompt = parsePrompt(args);
    const apiKey = readApiKey(env, provider);
    const mcpUrl = typeof env.AE2E_MCP_URL === "string" ? env.AE2E_MCP_URL : undefined;
    const result = await runSampleAgent(prompt, selectCompleter(provider, apiKey, factories), mcpUrl);
    io.write(`${result.provider}: ${result.text}\n`);
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    io.writeError(`${message}\n`);
    return 1;
  }
};
