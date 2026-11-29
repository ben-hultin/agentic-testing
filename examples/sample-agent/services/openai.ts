import OpenAI from "openai";
import type { Completer, CompletionTurn, ProcessEnvMap } from "../src/ports";
import { MissingApiKeyError } from "../src/ports";
import { SAMPLE_OPENAI_TOOLS } from "../src/tools";
import { readOptionalUrl } from "./env.util";
import { assembleOpenAiTurn } from "./openai.stream.util";
import { requireTurnContent } from "./turn.util";
import { wrapProviderError } from "./wrap-error.util";

export type OpenAiChatClient = {
  readonly baseURL?: string;
  chat: {
    completions: {
      create: (args: {
        model: string;
        messages: Array<{ role: "user" | "assistant" | "system"; content: string }>;
        stream?: boolean;
        tools?: unknown[];
      }) => Promise<unknown>;
    };
  };
};

export const createOpenAiSdkClient = (
  apiKey: string,
  env: ProcessEnvMap = process.env,
): OpenAiChatClient => {
  if (apiKey.trim() === "") {
    throw new MissingApiKeyError("openai");
  }
  const baseURL = readOptionalUrl(env, "OPENAI_BASE_URL");
  const sdk = new OpenAI({
    apiKey,
    ...(baseURL === undefined ? {} : { baseURL }),
  });
  return {
    ...(sdk.baseURL === undefined || sdk.baseURL === "" ? {} : { baseURL: sdk.baseURL }),
    chat: {
      completions: {
        create: (args) => sdk.chat.completions.create(args as never),
      },
    },
  };
};

export const createOpenAiCompleter = (client: OpenAiChatClient, model: string): Completer => {
  return {
    provider: "openai",
    complete: async (prompt: string): Promise<CompletionTurn> => {
      try {
        const response = await client.chat.completions.create({
          model,
          messages: [{ role: "user", content: prompt }],
          stream: true,
          tools: SAMPLE_OPENAI_TOOLS,
        });
        return requireTurnContent("openai", await assembleOpenAiTurn(response));
      } catch (error) {
        throw wrapProviderError("openai", error);
      }
    },
  };
};
