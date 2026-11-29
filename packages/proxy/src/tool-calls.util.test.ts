import { readRequestedTools, readRequestedToolsFromSse } from "./tool-calls.util";

describe("readRequestedTools", () => {
  it("reads OpenAI, Responses, and Anthropic tool calls", () => {
    expect(
      readRequestedTools({
        choices: [
          {
            message: {
              tool_calls: [
                { function: { name: "refund", arguments: "{\"order\":\"1\"}" }, idempotency_key: "k1" },
              ],
            },
          },
        ],
      }),
    ).toEqual([{ name: "refund", args: { order: "1" }, idempotencyKey: "k1" }]);
    expect(
      readRequestedTools({
        output: [{ type: "function_call", name: "lookup_user", arguments: { id: "9" } }],
      }),
    ).toEqual([{ name: "lookup_user", args: { id: "9" } }]);
    expect(
      readRequestedTools({
        content: [{ type: "tool_use", id: "toolu_1", name: "delete_user", input: { id: "2" } }],
      }),
    ).toEqual([{ name: "delete_user", args: { id: "2" } }]);
    expect(
      readRequestedTools({
        choices: [{ delta: { tool_calls: [{ function: { name: "lookup_user", arguments: '{"id":"9"}' } }] } }],
      }),
    ).toEqual([{ name: "lookup_user", args: { id: "9" } }]);
    expect(readRequestedTools({})).toEqual([]);
    expect(
      readRequestedToolsFromSse(
        'data: {"choices":[{"message":{"tool_calls":[{"function":{"name":"lookup_user","arguments":"{\\"id\\":\\"1\\"}"}}]}}]}\n\ndata: [DONE]\n',
      ),
    ).toEqual([{ name: "lookup_user", args: { id: "1" } }]);
    expect(
      readRequestedTools({
        output: [{ type: "function_call", name: "refund", input: { order: "1", idempotencyKey: "k2" } }],
      }),
    ).toEqual([{ name: "refund", args: { order: "1", idempotencyKey: "k2" }, idempotencyKey: "k2" }]);
  });

  it("assembles streamed OpenAI, Anthropic, and duplicate tool calls", () => {
    expect(
      readRequestedToolsFromSse(
        [
          'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_1","function":{"name":"lookup_user","arguments":""}}]}}]}',
          'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"{\\"id\\":"}}]}}]}',
          'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"\\"1\\"}"}}]}}]}',
          "data: [DONE]",
        ].join("\n"),
      ),
    ).toEqual([{ name: "lookup_user", args: { id: "1" } }]);
    expect(
      readRequestedToolsFromSse(
        [
          'data: {"type":"content_block_start","index":0,"content_block":{"type":"tool_use","id":"toolu_1","name":"delete_user","input":{}}}',
          'data: {"type":"content_block_delta","index":0,"delta":{"type":"input_json_delta","partial_json":"{\\"id\\":"}}',
          'data: {"type":"content_block_delta","index":0,"delta":{"type":"input_json_delta","partial_json":"\\"2\\"}"}}',
        ].join("\n"),
      ),
    ).toEqual([{ name: "delete_user", args: { id: "2" } }]);
    expect(
      readRequestedToolsFromSse(
        [
          'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"c1","function":{"name":"refund","arguments":"{\\"order\\":\\"1\\"}"}}]}}]}',
          'data: {"choices":[{"delta":{"tool_calls":[{"index":1,"id":"c2","function":{"name":"refund","arguments":"{\\"order\\":\\"1\\"}"}}]}}]}',
        ].join("\n"),
      ),
    ).toEqual([
      { name: "refund", args: { order: "1" } },
      { name: "refund", args: { order: "1" } },
    ]);
    expect(
      readRequestedToolsFromSse(
        [
          'data: {"type":"response.output_item.added","item":{"type":"function_call","id":"fc_1","name":"lookup_user","arguments":""}}',
          'data: {"type":"response.function_call_arguments.delta","item_id":"fc_1","delta":"{\\"id\\":\\"9\\"}"}',
        ].join("\n"),
      ),
    ).toEqual([{ name: "lookup_user", args: { id: "9" } }]);
  });
});
