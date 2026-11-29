import type { CompletionTurn, SampleToolCall } from "./ports";

export const asCompletionTurn = (value: CompletionTurn): CompletionTurn => {
  return {
    text: value.text,
    toolCalls: [...value.toolCalls],
  };
};

export const requireCompletionText = (turn: CompletionTurn): string => {
  if (turn.text.trim() !== "") {
    return turn.text;
  }
  if (turn.toolCalls.length > 0) {
    return turn.toolCalls.map((call) => call.name).join(",");
  }
  return "";
};

export const executableToolCalls = (turn: CompletionTurn): readonly SampleToolCall[] => {
  return turn.toolCalls.filter((call) => call.name.trim() !== "");
};
