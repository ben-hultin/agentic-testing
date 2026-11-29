import { isTrace } from "@ae2e/core";
import { startProxy } from "@ae2e/proxy";
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { createAnthropicCompleter, createAnthropicSdkClient } from "../services/anthropic";
import { createOpenAiCompleter, createOpenAiSdkClient } from "../services/openai";
import { anthropicScript, chatScript, restoreEnv } from "./proxy-roundtrip.util";

describe("sample agent through the proxy", () => {
  it("runs the OpenAI SDK unchanged, including streaming", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "sample-openai",
      scripts: [chatScript, chatScript],
    });
    const restore = restoreEnv(proxy.openaiBaseUrl, proxy.anthropicBaseUrl);
    try {
      const openai = createOpenAiCompleter(createOpenAiSdkClient("sk-test"), "gpt-4o-mini");
      await expect(openai.complete("hi")).resolves.toEqual({ text: "openai-ok", toolCalls: [] });
      const streamed = await new OpenAI({ apiKey: "sk-test", baseURL: proxy.openaiBaseUrl }).chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: "hi" }],
        stream: true,
      });
      let streamText = "";
      for await (const chunk of streamed) {
        streamText += chunk.choices[0]?.delta.content ?? "";
      }
      expect(streamText).toBe("openai-ok");
      expect(isTrace(proxy.getTrace())).toBe(true);
    } finally {
      restore();
      await proxy.close();
    }
  });

  it("runs the Anthropic SDK unchanged, including streaming", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "sample-anthropic",
      scripts: [anthropicScript, anthropicScript],
    });
    const restore = restoreEnv(proxy.openaiBaseUrl, proxy.anthropicBaseUrl);
    try {
      const anthropic = createAnthropicCompleter(createAnthropicSdkClient("sk-test"), "claude-3-5-sonnet-latest");
      await expect(anthropic.complete("hi")).resolves.toEqual({ text: "anthropic-ok", toolCalls: [] });
      const stream = await new Anthropic({ apiKey: "sk-test", baseURL: proxy.anthropicBaseUrl }).messages.create({
        model: "claude-3-5-sonnet-latest",
        max_tokens: 32,
        messages: [{ role: "user", content: "hi" }],
        stream: true,
      });
      let text = "";
      for await (const event of stream) {
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
          text += event.delta.text;
        }
      }
      expect(text).toBe("anthropic-ok");
    } finally {
      restore();
      await proxy.close();
    }
  });
});
