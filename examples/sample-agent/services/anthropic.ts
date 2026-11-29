import Anthropic from "@anthropic-ai/sdk";
import type { Completer, CompletionTurn, ProcessEnvMap } from "../src/ports";
import { MissingApiKeyError } from "../src/ports";
import { SAMPLE_ANTHROPIC_TOOLS } from "../src/tools";
import { assembleAnthropicTurn } from "./anthropic.stream.util";
import { requireTurnContent } from "./turn.util";
import { readOptionalUrl } from "./env.util";
import { wrapProviderError } from "./wrap-error.util";

export type AnthropicMessageClient = {
  readonly baseURL?: string;
  messages: {
    create: (args: {
      model: string;
      max_tokens: number;
      messages: Array<{ role: "user" | "assistant"; content: string }>;
      stream?: boolean;
      tools?: unknown[];
    }) => Promise<unknown>;
  };
};

export const createAnthropicSdkClient = (
  apiKey: string,
  env: ProcessEnvMap = process.env,
): AnthropicMessageClient => {
  if (apiKey.trim() === "") {
    throw new MissingApiKeyError("anthropic");
  }
  const baseURL = readOptionalUrl(env, "ANTHROPIC_BASE_URL");
  const sdk = new Anthropic({
    apiKey,
    ...(baseURL === undefined ? {} : { baseURL }),
  });
  return {
    ...(sdk.baseURL === undefined || sdk.baseURL === "" ? {} : { baseURL: sdk.baseURL }),
    messages: {
      create: (args) => sdk.messages.create(args as never),
    },
  };
};

export const createAnthropicCompleter = (
  client: AnthropicMessageClient,
  model: string,
): Completer => {
  return {
    provider: "anthropic",
    complete: async (prompt: string): Promise<CompletionTurn> => {
      try {
        const response = await client.messages.create({
          model,
          max_tokens: 256,
          messages: [{ role: "user", content: prompt }],
          stream: true,
          tools: SAMPLE_ANTHROPIC_TOOLS,
        });
        return requireTurnContent("anthropic", await assembleAnthropicTurn(response));
      } catch (error) {
        throw wrapProviderError("anthropic", error);
      }
    },
  };
};
