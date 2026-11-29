import { ProviderResponseError } from "../src/ports";
import type { CompletionTurn, SampleToolCall } from "../src/ports";

export type AnthropicContentBlock = {
  type: string;
  text?: string;
  name?: string;
  input?: Record<string, unknown>;
};

export type AnthropicMessageResponse = {
  content: AnthropicContentBlock[];
};

export const readAnthropicText = (response: AnthropicMessageResponse): string => {
  const text = readAnthropicTextOrEmpty(response);
  if (text.trim() === "") {
    throw new ProviderResponseError("anthropic", "empty completion");
  }
  return text;
};

export const readAnthropicTextOrEmpty = (response: AnthropicMessageResponse): string => {
  const block = response.content.find((item) => item.type === "text" && typeof item.text === "string");
  return block?.text ?? "";
};

export const readAnthropicToolCalls = (response: AnthropicMessageResponse): SampleToolCall[] => {
  return response.content.flatMap((block) => {
    if (block.type !== "tool_use" || typeof block.name !== "string" || block.name.trim() === "") {
      return [];
    }
    const input = block.input;
    const args =
      typeof input === "object" && input !== null && !Array.isArray(input) ? input : {};
    return [{ name: block.name, args }];
  });
};

export const jsonAnthropicTurn = (response: AnthropicMessageResponse): CompletionTurn => {
  return {
    text: readAnthropicTextOrEmpty(response),
    toolCalls: readAnthropicToolCalls(response),
  };
};
