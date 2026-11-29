import { readAssistantText, readTokenCounts, readTokenCountsFromSse } from "./tokens.util";

describe("token and text readers", () => {
  it("reads OpenAI and Anthropic usage fields", () => {
    expect(readTokenCounts({ usage: { prompt_tokens: 2, completion_tokens: 3, total_tokens: 5 } })).toEqual({
      inputTokens: 2,
      outputTokens: 3,
      totalTokens: 5,
    });
    expect(readTokenCounts({ usage: { input_tokens: 4, output_tokens: 6 } })).toEqual({
      inputTokens: 4,
      outputTokens: 6,
      totalTokens: 10,
    });
    expect(readTokenCounts({})).toEqual({ inputTokens: 0, outputTokens: 0, totalTokens: 0 });
    expect(
      readTokenCountsFromSse(
        'data: {"delta":"a"}\n\ndata: {"usage":{"prompt_tokens":2,"completion_tokens":3,"total_tokens":5}}\n\ndata: [DONE]\n\n',
      ),
    ).toEqual({ inputTokens: 2, outputTokens: 3, totalTokens: 5 });
  });

  it("reads assistant text from chat, responses, and messages bodies", () => {
    expect(readAssistantText({ choices: [{ message: { content: "chat" } }] })).toBe("chat");
    expect(readAssistantText({ output: [{ content: [{ text: "resp" }] }] })).toBe("resp");
    expect(readAssistantText({ content: [{ text: "claude" }] })).toBe("claude");
    expect(readAssistantText({})).toBe("");
  });
});
