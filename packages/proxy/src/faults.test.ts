import { startProxy } from "@ae2e/proxy";

const chatBody = {
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "hi" }],
};

const chatScript = {
  body: {
    choices: [{ message: { role: "assistant", content: "ok" } }],
    usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
  },
};

const postChat = async (url: string, extra?: RequestInit): Promise<Response> => {
  return fetch(`${url}/v1/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(chatBody),
    ...extra,
  });
};

const postTool = async (mcpUrl: string, name: string): Promise<Response> => {
  return fetch(mcpUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: { order: "1234" } },
    }),
  });
};

const injected = (proxy: Awaited<ReturnType<typeof startProxy>>): Readonly<Record<string, unknown>>[] => {
  return proxy.getTrace().events.filter((event) => event.type === "fault").map((event) => event.payload);
};

describe("proxy fault injection", () => {
  it("injects model 429, hang, malformed JSON, and tool 503 with trace marks", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "faults-mvp",
      seed: 9,
      scripts: [chatScript, chatScript],
      mcp: { mocks: [{ name: "stripe.refunds.create", result: { id: "re_1" } }] },
    });
    try {
      proxy.model.inject({ fault: "rate_limit", nth: 1, retryAfterSec: 2 });
      proxy.model.inject({ fault: "hang", nth: 2 });
      proxy.model.inject({ fault: "malformed", nth: 3, malformation: "invalid_json" });
      proxy.tools.inject({ fault: "server_error", tool: "stripe.refunds.create", status: 503 });
      const limited = await postChat(proxy.url);
      expect(limited.status).toBe(429);
      expect(limited.headers.get("retry-after")).toBe("2");
      const hang = postChat(proxy.url, { signal: AbortSignal.timeout(40) });
      await expect(hang).rejects.toThrow();
      const malformed = await postChat(proxy.url);
      expect(malformed.status).toBe(200);
      await expect(malformed.json()).rejects.toThrow();
      const tool = await postTool(proxy.mcpUrl, "stripe.refunds.create");
      expect(tool.status).toBe(503);
      expect(injected(proxy)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            injected: true,
            kind: "rate_limit",
            surface: "model",
            provider: "openai",
          }),
          expect.objectContaining({ injected: true, kind: "hang", surface: "model", provider: "openai" }),
          expect.objectContaining({
            injected: true,
            kind: "malformed",
            surface: "model",
            provider: "openai",
          }),
          expect.objectContaining({
            injected: true,
            kind: "server_error",
            surface: "tool",
            tool: "stripe.refunds.create",
          }),
        ]),
      );
    } finally {
      await proxy.close();
    }
  });

  it("injects timeout, truncated streams, and missing-field bodies", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "faults-shape",
      scripts: [chatScript],
      mcp: { mocks: [{ name: "lookup_user", result: { id: "1" } }] },
    });
    try {
      proxy.model.inject({ fault: "timeout", nth: 1, delayMs: 1 });
      proxy.model.inject({ fault: "malformed", nth: 2, malformation: "truncated_stream" });
      proxy.model.inject({ fault: "malformed", nth: 3, malformation: "missing_fields" });
      proxy.tools.inject({ fault: "malformed", tool: "lookup_user" });
      const timedOut = await postChat(proxy.url);
      expect(timedOut.status).toBe(504);
      const truncated = await postChat(proxy.url);
      expect(truncated.headers.get("content-type")).toContain("text/event-stream");
      const truncatedBody = await truncated.text();
      expect(truncatedBody).toBe('data: {"choices":[{"delta":{"content":"hi"');
      expect(truncatedBody.endsWith("\n\n")).toBe(false);
      expect(truncatedBody).not.toContain("data: [DONE]");
      const missing = await postChat(proxy.url);
      expect(await missing.json()).toEqual({});
      const tool = await postTool(proxy.mcpUrl, "lookup_user");
      await expect(tool.json()).rejects.toThrow();
    } finally {
      await proxy.close();
    }
  });

  it("replays the same seeded probability faults across two proxies", async () => {
    const walk = async (seed: number): Promise<number[]> => {
      const proxy = await startProxy({
        mode: "scripted",
        sessionId: `seed-${String(seed)}`,
        seed,
        scripts: Array.from({ length: 12 }, () => chatScript),
      });
      try {
        proxy.model.inject({ fault: "rate_limit", probability: 0.4 });
        const statuses: number[] = [];
        for (let index = 0; index < 12; index += 1) {
          statuses.push((await postChat(proxy.url)).status);
        }
        return statuses;
      } finally {
        await proxy.close();
      }
    };
    expect(await walk(21)).toEqual(await walk(21));
    expect(await walk(21)).not.toEqual(await walk(22));
  });
});
