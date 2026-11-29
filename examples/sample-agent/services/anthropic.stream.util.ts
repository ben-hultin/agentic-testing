import type { CompletionTurn } from "../src/ports";
import { mergeToolSlot, slotsToCalls } from "./stream-slots.util";
import type { AnthropicMessageResponse } from "./anthropic.util";
import { jsonAnthropicTurn } from "./anthropic.util";

export type AnthropicStreamEvent = {
  type?: string;
  index?: number;
  delta?: { type?: string; text?: string; partial_json?: string };
  content_block?: { type?: string; name?: string; input?: Record<string, unknown> };
};

const isAsyncIterable = (value: unknown): value is AsyncIterable<AnthropicStreamEvent> => {
  return typeof value === "object" && value !== null && Symbol.asyncIterator in value;
};

export const assembleAnthropicStream = async (
  stream: AsyncIterable<AnthropicStreamEvent>,
): Promise<CompletionTurn> => {
  let text = "";
  const slots = new Map<number, { name?: string; args: string }>();
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta?.type === "text_delta") {
      text += event.delta.text ?? "";
    }
    if (event.type === "content_block_start" && event.content_block?.type === "tool_use") {
      mergeToolSlot(slots, event.index ?? 0, event.content_block.name, "");
    }
    if (event.type === "content_block_delta" && event.delta?.type === "input_json_delta") {
      mergeToolSlot(slots, event.index ?? 0, undefined, event.delta.partial_json);
    }
  }
  return { text, toolCalls: slotsToCalls(slots, "anthropic") };
};

export const assembleAnthropicTurn = async (response: unknown): Promise<CompletionTurn> => {
  if (isAsyncIterable(response)) {
    return assembleAnthropicStream(response);
  }
  return jsonAnthropicTurn(response as AnthropicMessageResponse);
};
