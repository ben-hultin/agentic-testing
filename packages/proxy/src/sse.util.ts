import type { ProxyRoute } from "./types";
import { encodeSseEvent } from "./sse-event.util";
import { encodeAnthropicContentSse, encodeOpenAiToolCallSse, encodeResponsesToolSse } from "./sse-tools.util";
import { readAssistantText } from "./tokens.util";

export const encodeOpenAiChatSse = (body: Record<string, unknown>): string => {
  const model = typeof body.model === "string" ? body.model : "scripted";
  const text = readAssistantText(body);
  const tools = encodeOpenAiToolCallSse(model, body);
  const content =
    text === ""
      ? ""
      : encodeSseEvent({
          id: "chatcmpl-scripted",
          object: "chat.completion.chunk",
          model,
          choices: [{ index: 0, delta: { content: text }, finish_reason: null }],
        });
  const done = encodeSseEvent({
    id: "chatcmpl-scripted",
    object: "chat.completion.chunk",
    model,
    choices: [{ index: 0, delta: {}, finish_reason: tools.finish }],
  });
  return `${content}${tools.chunks}${done}data: [DONE]\n\n`;
};

export const encodeOpenAiResponsesSse = (body: Record<string, unknown>): string => {
  const text = readAssistantText(body);
  const delta = { type: "response.output_text.delta", delta: text };
  const completed = { type: "response.completed", response: body };
  return `${encodeSseEvent(delta)}${encodeResponsesToolSse(body)}${encodeSseEvent(completed)}data: [DONE]\n\n`;
};

export const encodeAnthropicSse = (body: Record<string, unknown>): string => {
  const start = { type: "message_start", message: { ...body, content: [] } };
  const stop = { type: "message_stop" };
  return `${encodeSseEvent(start, "message_start")}${encodeAnthropicContentSse(body)}${encodeSseEvent(stop, "message_stop")}`;
};

const SSE_ENCODERS = {
  "chat.completions": encodeOpenAiChatSse,
  responses: encodeOpenAiResponsesSse,
  messages: encodeAnthropicSse,
} as const;

export const encodeScriptedSse = (route: ProxyRoute, body: Record<string, unknown>): string => {
  return SSE_ENCODERS[route.kind](body);
};

export const isEventStreamResponse = (response: { headers: { get: (name: string) => string | null } }): boolean => {
  const contentType = response.headers.get("content-type") ?? "";
  return contentType.includes("text/event-stream");
};
