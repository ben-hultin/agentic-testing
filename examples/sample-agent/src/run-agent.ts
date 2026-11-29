import { callMcpTool } from "./mcp";
import type { McpFetch } from "./mcp";
import { ProviderResponseError } from "./ports";
import type { AgentResult, Completer } from "./ports";
import { asCompletionTurn, executableToolCalls, requireCompletionText } from "./run-agent.util";

export class InvalidPromptError extends Error {
  public override readonly name = "InvalidPromptError";

  public constructor() {
    super("prompt must be a non-empty string");
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && value.name === "InvalidPromptError";
  }
}

export const runSampleAgent = async (
  prompt: string,
  completer: Completer,
  mcpUrl?: string,
  fetchImpl?: McpFetch,
): Promise<AgentResult> => {
  if (typeof prompt !== "string" || prompt.trim() === "") {
    throw new InvalidPromptError();
  }
  const turn = asCompletionTurn(await completer.complete(prompt));
  const text = requireCompletionText(turn);
  if (text.trim() === "") {
    throw new ProviderResponseError(completer.provider, "empty completion");
  }
  if (mcpUrl !== undefined && mcpUrl.trim() !== "") {
    for (const tool of executableToolCalls(turn)) {
      await callMcpTool(mcpUrl, tool.name, tool.args, fetchImpl ?? fetch);
    }
  }
  return Object.freeze({ provider: completer.provider, text });
};
