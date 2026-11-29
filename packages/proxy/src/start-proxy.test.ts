import { isTrace } from "@ae2e/core";
import { startProxy } from "@ae2e/proxy";
import type { FetchLike, ScriptedResponse } from "@ae2e/proxy";

const chatScript = (text: string): ScriptedResponse => ({
  body: {
    id: "chatcmpl-1",
    object: "chat.completion",
    model: "gpt-4o-mini",
    choices: [{ index: 0, message: { role: "assistant", content: text }, finish_reason: "stop" }],
    usage: { prompt_tokens: 1, completion_tokens: 2, total_tokens: 3 },
  },
});

const messagesScript = (text: string): ScriptedResponse => ({
  body: {
    id: "msg-1",
    type: "message",
    role: "assistant",
    model: "claude-3-5-sonnet-latest",
    content: [{ type: "text", text }],
    usage: { input_tokens: 4, output_tokens: 5 },
  },
});

const responsesScript = (text: string): ScriptedResponse => ({
  body: {
    id: "resp-1",
    object: "response",
    model: "gpt-4.1",
    output: [{ type: "message", content: [{ type: "output_text", text }] }],
    usage: { input_tokens: 6, output_tokens: 7 },
  },
});

const postJson = async (
  url: string,
  pathname: string,
  body: Record<string, unknown>,
): Promise<Response> => {
  return fetch(`${url}${pathname}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
};

describe("startProxy", () => {
  it("serves scripted OpenAI chat completions and records a valid trace", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "sess-chat",
      scripts: [chatScript("hello")],
    });
    try {
      const response = await postJson(proxy.url, "/v1/chat/completions", {
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: "hi" }],
      });
      const json = (await response.json()) as { choices: Array<{ message: { content: string } }> };
      expect(response.status).toBe(200);
      expect(json.choices[0]?.message.content).toBe("hello");
      const trace = proxy.getTrace();
      expect(isTrace(trace)).toBe(true);
      expect(trace.events.map((event) => event.type)).toEqual([
        "session.start",
        "model.request",
        "model.response",
      ]);
      expect(trace.events[2]?.payload).toMatchObject({
        model: "gpt-4o-mini",
        inputTokens: 1,
        outputTokens: 2,
        totalTokens: 3,
      });
    } finally {
      await proxy.close();
    }
  });

  it("serves Responses, Anthropic Messages, and SSE streams", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "sess-multi",
      scripts: [responsesScript("resp"), messagesScript("claude"), chatScript("streamed")],
    });
    try {
      const responses = await postJson(proxy.url, "/v1/responses", { model: "gpt-4.1", input: "x" });
      expect(((await responses.json()) as { output: Array<{ content: Array<{ text: string }> }> }).output[0]?.content[0]?.text).toBe(
        "resp",
      );
      const messages = await postJson(proxy.url, "/v1/messages", {
        model: "claude-3-5-sonnet-latest",
        max_tokens: 16,
        messages: [{ role: "user", content: "x" }],
      });
      expect(((await messages.json()) as { content: Array<{ text: string }> }).content[0]?.text).toBe("claude");
      const stream = await postJson(proxy.url, "/v1/chat/completions", {
        model: "gpt-4o-mini",
        stream: true,
        messages: [{ role: "user", content: "x" }],
      });
      const text = await stream.text();
      expect(stream.headers.get("content-type")).toContain("text/event-stream");
      expect(text).toContain("streamed");
      expect(text).toContain("data: [DONE]");
    } finally {
      await proxy.close();
    }
  });

  it("isolates scripted sessions across parallel proxies", async () => {
    const first = await startProxy({
      mode: "scripted",
      sessionId: "a",
      scripts: [chatScript("one")],
    });
    const second = await startProxy({
      mode: "scripted",
      sessionId: "b",
      scripts: [chatScript("two")],
    });
    try {
      const [one, two] = await Promise.all([
        postJson(first.url, "/chat/completions", { model: "gpt-4o-mini" }),
        postJson(second.url, "/chat/completions", { model: "gpt-4o-mini" }),
      ]);
      expect(((await one.json()) as { choices: Array<{ message: { content: string } }> }).choices[0]?.message.content).toBe(
        "one",
      );
      expect(((await two.json()) as { choices: Array<{ message: { content: string } }> }).choices[0]?.message.content).toBe(
        "two",
      );
      expect(first.getTrace().sessionId).toBe("a");
      expect(second.getTrace().sessionId).toBe("b");
    } finally {
      await first.close();
      await second.close();
    }
  });

  it("forwards passthrough calls through the injected fetch and never calls it in scripted mode", async () => {
    const calls: string[] = [];
    const fetchImpl: FetchLike = async (input) => {
      calls.push(input);
      return {
        status: 200,
        headers: {
          get: (name: string): string | null => (name === "content-type" ? "application/json" : null),
        },
        text: async () =>
          JSON.stringify({
            choices: [{ message: { content: "upstream" } }],
            usage: { prompt_tokens: 8, completion_tokens: 1, total_tokens: 9 },
          }),
      };
    };
    const passthrough = await startProxy({
      mode: "passthrough",
      sessionId: "pass",
      fetchImpl,
    });
    const scripted = await startProxy({
      mode: "scripted",
      sessionId: "script",
      scripts: [chatScript("canned")],
      fetchImpl,
    });
    try {
      const live = await postJson(passthrough.url, "/v1/chat/completions", { model: "gpt-4o-mini" });
      expect(((await live.json()) as { choices: Array<{ message: { content: string } }> }).choices[0]?.message.content).toBe(
        "upstream",
      );
      await postJson(scripted.url, "/v1/chat/completions", { model: "gpt-4o-mini" });
      expect(calls).toEqual(["https://api.openai.com/v1/chat/completions"]);
      expect(passthrough.getTrace().events[2]?.payload).toMatchObject({ totalTokens: 9 });
    } finally {
      await passthrough.close();
      await scripted.close();
    }
  });

  it("pipes passthrough SSE through readBody instead of buffering text()", async () => {
    const fetchImpl: FetchLike = async () => ({
      status: 200,
      headers: {
        get: (name: string): string | null => (name === "content-type" ? "text/event-stream" : null),
      },
      text: async () => {
        throw new Error("passthrough SSE must not buffer via text()");
      },
      readBody: () =>
        (async function* () {
          yield "data: {\"delta\":\"a\"}\n\n";
          yield "data: {\"usage\":{\"prompt_tokens\":2,\"completion_tokens\":3,\"total_tokens\":5}}\n\n";
          yield "data: [DONE]\n\n";
        })(),
    });
    const proxy = await startProxy({ mode: "passthrough", sessionId: "sse", fetchImpl });
    try {
      const stream = await postJson(proxy.url, "/v1/chat/completions", {
        model: "gpt-4o-mini",
        stream: true,
      });
      const text = await stream.text();
      expect(stream.headers.get("content-type")).toContain("text/event-stream");
      expect(text).toContain("data: [DONE]");
      expect(proxy.getTrace().events.find((event) => event.type === "model.response")?.payload).toMatchObject({
        totalTokens: 5,
        inputTokens: 2,
        outputTokens: 3,
      });
    } finally {
      await proxy.close();
    }
  });

  it("forwards JSON provider errors even when the client requested a stream", async () => {
    const fetchImpl: FetchLike = async () => ({
      status: 400,
      headers: {
        get: (name: string): string | null => (name === "content-type" ? "application/json" : null),
      },
      text: async () => JSON.stringify({ error: { message: "bad request" } }),
    });
    const proxy = await startProxy({ mode: "passthrough", sessionId: "json-err", fetchImpl });
    try {
      const response = await postJson(proxy.url, "/v1/chat/completions", {
        model: "gpt-4o-mini",
        stream: true,
      });
      expect(response.status).toBe(400);
      expect(response.headers.get("content-type")).toContain("application/json");
      expect(await response.json()).toMatchObject({ error: { message: "bad request" } });
    } finally {
      await proxy.close();
    }
  });

  it("returns protocol errors for unknown routes, empty scripts, and invalid JSON", async () => {
    const proxy = await startProxy({ mode: "scripted", sessionId: "err", scripts: [] });
    try {
      const unknown = await postJson(proxy.url, "/v1/nope", { model: "x" });
      expect(unknown.status).toBe(404);
      expect(await unknown.json()).toMatchObject({
        error: { type: "ae2e_proxy_error", name: "UnknownProxyRouteError" },
      });
      const empty = await postJson(proxy.url, "/v1/chat/completions", { model: "x" });
      expect(empty.status).toBe(409);
      const invalid = await fetch(`${proxy.url}/v1/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      });
      expect(invalid.status).toBe(400);
      const types = proxy.getTrace().events.filter((event) => event.type === "fault").map((event) => event.payload.name);
      expect(types).toEqual(["UnknownProxyRouteError", "NoScriptedResponseError", "InvalidProxyRequestError"]);
    } finally {
      await proxy.close();
    }
  });

  it("keeps scripted error JSON when the client requested a stream", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "script-err",
      scripts: [{ status: 400, body: { error: { message: "nope" } } }],
    });
    try {
      const response = await postJson(proxy.url, "/v1/chat/completions", {
        model: "gpt-4o-mini",
        stream: true,
      });
      expect(response.status).toBe(400);
      expect(response.headers.get("content-type")).toContain("application/json");
      expect(await response.json()).toMatchObject({ error: { message: "nope" } });
    } finally {
      await proxy.close();
    }
  });

  it("ends the response without a second status if a live stream fails", async () => {
    const fetchImpl: FetchLike = async () => ({
      status: 200,
      headers: {
        get: (name: string): string | null => (name === "content-type" ? "text/event-stream" : null),
      },
      text: async () => {
        throw new Error("unused");
      },
      readBody: () =>
        (async function* () {
          yield "data: {\"delta\":\"a\"}\n\n";
          throw new Error("upstream drop");
        })(),
    });
    const proxy = await startProxy({ mode: "passthrough", sessionId: "drop", fetchImpl });
    try {
      const response = await postJson(proxy.url, "/v1/chat/completions", {
        model: "gpt-4o-mini",
        stream: true,
      });
      expect(response.headers.get("content-type")).toContain("text/event-stream");
      expect(await response.text()).toContain("delta");
      expect(proxy.getTrace().events.some((event) => event.type === "fault")).toBe(true);
    } finally {
      await proxy.close();
    }
  });

  it("rejects invalid options and allows close to be called twice", async () => {
    await expect(startProxy({ mode: "scripted", sessionId: " " })).rejects.toMatchObject({
      name: "InvalidProxyOptionsError",
    });
    await expect(startProxy({ mode: "scripted", sessionId: "bad-seed", seed: -1 })).rejects.toMatchObject({
      name: "InvalidProxyOptionsError",
    });
    await expect(startProxy({ mode: "scripted", sessionId: "loop", loopThreshold: 0 })).rejects.toMatchObject({
      name: "InvalidProxyOptionsError",
    });
    const proxy = await startProxy({ mode: "scripted", sessionId: "close-me", scripts: [] });
    await proxy.close();
    await proxy.close();
    expect(proxy.openaiBaseUrl).toBe(`${proxy.url}/v1`);
    expect(proxy.anthropicBaseUrl).toBe(proxy.url);
  });
});
