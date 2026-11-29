import { ProviderResponseError } from "../src/ports";
import type { CompletionTurn, ProviderName } from "../src/ports";

export const requireTurnContent = (provider: ProviderName, turn: CompletionTurn): CompletionTurn => {
  if (turn.text.trim() === "" && turn.toolCalls.length === 0) {
    throw new ProviderResponseError(provider, "empty completion");
  }
  return turn;
};
