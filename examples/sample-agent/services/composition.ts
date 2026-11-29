import type { CompleterFactories } from "../src/ports";
import type { AnthropicMessageClient } from "./anthropic";
import { createAnthropicCompleter, createAnthropicSdkClient } from "./anthropic";
import type { OpenAiChatClient } from "./openai";
import { createOpenAiCompleter, createOpenAiSdkClient } from "./openai";

export const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
export const DEFAULT_ANTHROPIC_MODEL = "claude-3-5-haiku-latest";

export type ProductionClients = {
  openai?: (apiKey: string) => OpenAiChatClient;
  anthropic?: (apiKey: string) => AnthropicMessageClient;
};

export const createProductionFactories = (clients?: ProductionClients): CompleterFactories => {
  if (clients) {
    const createOpenAiClient = clients.openai;
    const createAnthropicClient = clients.anthropic;
    return {
      ...(createOpenAiClient
        ? {
            openai: (apiKey: string) => {
              return createOpenAiCompleter(createOpenAiClient(apiKey), DEFAULT_OPENAI_MODEL);
            },
          }
        : {}),
      ...(createAnthropicClient
        ? {
            anthropic: (apiKey: string) => {
              return createAnthropicCompleter(createAnthropicClient(apiKey), DEFAULT_ANTHROPIC_MODEL);
            },
          }
        : {}),
    };
  }
  return {
    openai: (apiKey: string) => {
      return createOpenAiCompleter(createOpenAiSdkClient(apiKey), DEFAULT_OPENAI_MODEL);
    },
    anthropic: (apiKey: string) => {
      return createAnthropicCompleter(createAnthropicSdkClient(apiKey), DEFAULT_ANTHROPIC_MODEL);
    },
  };
};
