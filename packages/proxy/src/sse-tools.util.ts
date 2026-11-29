import { asRecord } from "./json.util";
import { encodeSseEvent } from "./sse-event.util";

export const encodeOpenAiToolCallSse = (
  model: string,
  body: Record<string, unknown>,
): { chunks: string; finish: "tool_calls" | "stop" } => {
  const choice = Array.isArray(body.choices) ? asRecord(body.choices[0]) : undefined;
  const message = asRecord(choice?.message);
  const toolCalls = Array.isArray(message?.tool_calls) ? message.tool_calls : [];
  const finish = toolCalls.length > 0 ? "tool_calls" : "stop";
  const chunks = toolCalls
    .map((call, index) => {
      const record = asRecord(call) ?? {};
      const fn = asRecord(record.function) ?? {};
      return encodeSseEvent({
        id: "chatcmpl-scripted",
        object: "chat.completion.chunk",
        model,
        choices: [
          {
            index: 0,
            delta: {
              tool_calls: [
                {
                  index,
                  id: typeof record.id === "string" ? record.id : `call_${String(index)}`,
                  type: "function",
                  function: { name: fn.name, arguments: fn.arguments ?? "{}" },
                },
              ],
            },
            finish_reason: null,
          },
        ],
      });
    })
    .join("");
  return { chunks, finish };
};

export const encodeAnthropicBlockSse = (block: unknown, index: number): string => {
  const record = asRecord(block) ?? {};
  if (record.type === "text") {
    return encodeSseEvent(
      { type: "content_block_delta", index, delta: { type: "text_delta", text: record.text ?? "" } },
      "content_block_delta",
    );
  }
  if (record.type !== "tool_use") {
    return "";
  }
  const start = encodeSseEvent(
    { type: "content_block_start", index, content_block: record },
    "content_block_start",
  );
  const delta = encodeSseEvent(
    {
      type: "content_block_delta",
      index,
      delta: { type: "input_json_delta", partial_json: JSON.stringify(record.input ?? {}) },
    },
    "content_block_delta",
  );
  return `${start}${delta}`;
};

export const encodeAnthropicContentSse = (body: Record<string, unknown>): string => {
  const content = Array.isArray(body.content) ? body.content : [];
  return content.map((block, index) => encodeAnthropicBlockSse(block, index)).join("");
};

export const encodeResponsesToolSse = (body: Record<string, unknown>): string => {
  const output = Array.isArray(body.output) ? body.output : [];
  return output
    .map((item) => {
      const record = asRecord(item) ?? {};
      if (record.type !== "function_call" && record.type !== "tool_call") {
        return "";
      }
      return encodeSseEvent({ type: "response.output_item.done", item: record });
    })
    .join("");
};
