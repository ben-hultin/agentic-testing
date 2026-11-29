import { parseToolArgs } from "./json-args.util";
import { ProviderResponseError } from "../src/ports";
import type { CompletionTurn, SampleToolCall } from "../src/ports";

export type OpenAiCompletionResponse = {
  choices: Array<{
    message?: {
      content?: string | null;
      tool_calls?: Array<{ function?: { name?: string; arguments?: string } }>;
    };
  }>;
};

export const readOpenAiText = (response: OpenAiCompletionResponse): string => {
  const text = readOpenAiTextOrEmpty(response);
  if (text.trim() === "") {
    throw new ProviderResponseError("openai", "empty completion");
  }
  return text;
};

export const readOpenAiTextOrEmpty = (response: OpenAiCompletionResponse): string => {
  const text = response.choices[0]?.message?.content;
  return typeof text === "string" ? text : "";
};

export const readOpenAiToolCalls = (response: OpenAiCompletionResponse): SampleToolCall[] => {
  const calls = response.choices[0]?.message?.tool_calls ?? [];
  return calls.flatMap((call) => {
    const name = call.function?.name;
    if (typeof name !== "string" || name.trim() === "") {
      return [];
    }
    try {
      return [{ name, args: parseToolArgs(call.function?.arguments) }];
    } catch {
      throw new ProviderResponseError("openai", "malformed tool arguments");
    }
  });
};

export const jsonCompletionTurn = (response: OpenAiCompletionResponse): CompletionTurn => {
  return {
    text: readOpenAiTextOrEmpty(response),
    toolCalls: readOpenAiToolCalls(response),
  };
};
