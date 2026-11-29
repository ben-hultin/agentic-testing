import type { CompletionTurn } from "../src/ports";
import { mergeToolSlot, slotsToCalls } from "./stream-slots.util";
import type { OpenAiCompletionResponse } from "./openai.util";
import { jsonCompletionTurn } from "./openai.util";

export type OpenAiStreamChunk = {
  choices?: Array<{
    delta?: {
      content?: string | null;
      tool_calls?: Array<{
        index?: number;
        function?: { name?: string; arguments?: string };
      }>;
    };
  }>;
};

const isAsyncIterable = (value: unknown): value is AsyncIterable<OpenAiStreamChunk> => {
  return typeof value === "object" && value !== null && Symbol.asyncIterator in value;
};

export const assembleOpenAiStream = async (
  stream: AsyncIterable<OpenAiStreamChunk>,
): Promise<CompletionTurn> => {
  let text = "";
  const slots = new Map<number, { name?: string; args: string }>();
  for await (const chunk of stream) {
    const delta = chunk.choices?.[0]?.delta;
    if (typeof delta?.content === "string") {
      text += delta.content;
    }
    for (const call of delta?.tool_calls ?? []) {
      mergeToolSlot(slots, call.index ?? 0, call.function?.name, call.function?.arguments);
    }
  }
  return { text, toolCalls: slotsToCalls(slots, "openai") };
};

export const assembleOpenAiTurn = async (response: unknown): Promise<CompletionTurn> => {
  if (isAsyncIterable(response)) {
    return assembleOpenAiStream(response);
  }
  return jsonCompletionTurn(response as OpenAiCompletionResponse);
};
