import { encodeAnthropicSse, encodeOpenAiChatSse, encodeScriptedSse, isEventStreamResponse } from "./sse.util";

describe("sse encoding", () => {
  it("encodes OpenAI chat chunks and a DONE trailer", () => {
    const encoded = encodeOpenAiChatSse({
      model: "gpt-4o-mini",
      choices: [{ message: { content: "hi" } }],
    });
    expect(encoded).toContain("data: ");
    expect(encoded).toContain("hi");
    expect(encoded).toContain("data: [DONE]");
  });

  it("encodes OpenAI tool_calls on the SSE path", () => {
    const encoded = encodeOpenAiChatSse({
      model: "gpt-4o-mini",
      choices: [
        {
          message: {
            tool_calls: [{ id: "call_1", function: { name: "lookup_user", arguments: "{\"id\":\"1\"}" } }],
          },
        },
      ],
    });
    expect(encoded).toContain("lookup_user");
    expect(encoded).toContain("tool_calls");
    expect(encoded).toContain("finish_reason\":\"tool_calls\"");
  });

  it("encodes Anthropic tool_use at its content index", () => {
    const encoded = encodeAnthropicSse({
      content: [{ type: "tool_use", name: "lookup_user", input: { id: "1" } }],
    });
    expect(encoded).toContain("content_block_start");
    expect(encoded).toContain("\"index\":0");
    expect(encoded).not.toContain("text_delta");
  });

  it("encodes Anthropic events and OpenAI responses streams", () => {
    const anthropic = encodeAnthropicSse({
      model: "claude-3-5-sonnet-latest",
      content: [{ type: "text", text: "hello" }],
    });
    expect(anthropic).toContain("event: content_block_delta");
    expect(anthropic).toContain("hello");
    const responses = encodeScriptedSse(
      { provider: "openai", kind: "responses", path: "/v1/responses" },
      { output: [{ content: [{ text: "out" }] }] },
    );
    expect(responses).toContain("response.output_text.delta");
    expect(isEventStreamResponse(new Response("", { headers: { "content-type": "text/event-stream" } }))).toBe(
      true,
    );
    expect(isEventStreamResponse(new Response("{}", { headers: { "content-type": "application/json" } }))).toBe(
      false,
    );
  });
});
