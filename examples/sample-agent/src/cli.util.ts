import { MissingApiKeyError, UnsupportedProviderError } from "./ports";
import type { ProcessEnvMap, ProviderName } from "./ports";

export const DEFAULT_PROMPT = "Say hello in one short sentence.";

export const PROVIDER_KEY_ENV: Record<ProviderName, string> = {
  openai: "OPENAI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
};

export const parseProvider = (value: string | undefined): ProviderName => {
  const trimmed = value?.trim();
  if (trimmed === undefined || trimmed === "") {
    return "openai";
  }
  if (Object.hasOwn(PROVIDER_KEY_ENV, trimmed)) {
    return trimmed as ProviderName;
  }
  throw new UnsupportedProviderError(trimmed);
};

export const parsePrompt = (args: string[]): string => {
  const joined = args.join(" ").trim();
  return joined === "" ? DEFAULT_PROMPT : joined;
};

export const readApiKey = (env: ProcessEnvMap, provider: ProviderName): string => {
  const envName = PROVIDER_KEY_ENV[provider];
  const key = env[envName];
  if (typeof key !== "string") {
    throw new MissingApiKeyError(provider);
  }
  const trimmed = key.trim();
  if (trimmed === "") {
    throw new MissingApiKeyError(provider);
  }
  return trimmed;
};
