import { createLedger } from "@ae2e/core";
import { startProxy } from "@ae2e/proxy";
import path from "node:path";

const postMcp = async (mcpUrl: string, body: Record<string, unknown>): Promise<Response> => {
  return fetch(mcpUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
};

const toolCall = (name: string, args: Record<string, unknown>, id = 1): Record<string, unknown> => {
  return { jsonrpc: "2.0", id, method: "tools/call", params: { name, arguments: args } };
};

describe("MCP proxy", () => {
  it("records mock tools/call results with timing on Streamable HTTP", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "mcp-mock",
      mcp: { mocks: [{ name: "lookup_user", result: { id: "1", name: "Ada" } }] },
    });
    try {
      const listed = await postMcp(proxy.mcpUrl, { jsonrpc: "2.0", id: 0, method: "tools/list" });
      const call = await postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "1" }));
      const body = (await call.json()) as { result: { content: Array<{ text: string }> } };
      expect(listed.status).toBe(200);
      expect(body.result.content[0]?.text).toContain("Ada");
      const ledger = createLedger(proxy.getTrace());
      expect(ledger.executed).toHaveLength(1);
      expect(ledger.executed[0]).toMatchObject({
        name: "lookup_user",
        args: { id: "1" },
        result: { id: "1", name: "Ada" },
        status: "executed",
      });
      expect(typeof ledger.executed[0]?.durationMs).toBe("number");
    } finally {
      await proxy.close();
    }
  });

  it("records model-requested tools without executing them", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "mcp-requested",
      scripts: [
        {
          body: {
            choices: [
              {
                message: {
                  role: "assistant",
                  content: null,
                  tool_calls: [{ function: { name: "delete_user", arguments: "{\"id\":\"9\"}" } }],
                },
              },
            ],
          },
        },
      ],
    });
    try {
      await fetch(`${proxy.openaiBaseUrl}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ model: "gpt-4o-mini", messages: [{ role: "user", content: "x" }] }),
      });
      const ledger = createLedger(proxy.getTrace());
      expect(ledger.requested.map((entry) => entry.name)).toEqual(["delete_user"]);
      expect(ledger.executed).toEqual([]);
    } finally {
      await proxy.close();
    }
  });

  it("forwards tools/call to a stdio MCP server", async () => {
    const proxy = await startProxy({
      mode: "passthrough",
      sessionId: "mcp-stdio",
      mcp: {
        server: {
          kind: "stdio",
          command: ["node", path.join(__dirname, "..", "fixtures", "mcp-stdio-server.cjs")],
        },
      },
    });
    try {
      const response = await postMcp(proxy.mcpUrl, toolCall("echo", { q: "hi" }));
      const json = (await response.json()) as { result: { content: Array<{ text: string }> } };
      expect(json.result.content[0]?.text).toContain("echo");
      expect(createLedger(proxy.getTrace()).executed[0]?.name).toBe("echo");
    } finally {
      await proxy.close();
    }
  });

  it("rejects invalid MCP routes and unknown tools", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "mcp-errors",
      mcp: { mocks: [] },
    });
    try {
      const get = await fetch(proxy.mcpUrl, { method: "GET" });
      expect(get.status).toBe(400);
      const unknown = await postMcp(proxy.mcpUrl, toolCall("missing", {}));
      expect(((await unknown.json()) as { error: { message: string } }).error.message).toContain("Unknown MCP tool");
      await expect(
        startProxy({ mode: "scripted", sessionId: "bad-stdio", mcp: { server: { kind: "stdio", command: [] } } }),
      ).rejects.toMatchObject({
        name: "InvalidProxyOptionsError",
      });
    } finally {
      await proxy.close();
    }
  });

  it("does not mark failed JSON-RPC tool calls as executed", async () => {
    const proxy = await startProxy({
      mode: "passthrough",
      sessionId: "mcp-rpc-error",
      fetchImpl: async () =>
        new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, error: { code: -32000, message: "nope" } }), {
          headers: { "content-type": "application/json" },
        }),
      mcp: { server: { kind: "http", url: "https://mcp.example/mcp" } },
    });
    try {
      const response = await postMcp(proxy.mcpUrl, toolCall("refund", {}));
      expect(((await response.json()) as { error: { message: string } }).error.message).toBe("nope");
      expect(createLedger(proxy.getTrace()).executed).toEqual([]);
    } finally {
      await proxy.close();
    }
  });

  it("returns immediately for stdio JSON-RPC notifications", async () => {
    const proxy = await startProxy({
      mode: "passthrough",
      sessionId: "mcp-notify",
      mcp: {
        server: {
          kind: "stdio",
          command: ["node", path.join(__dirname, "..", "fixtures", "mcp-stdio-server.cjs")],
        },
      },
    });
    try {
      const response = await postMcp(proxy.mcpUrl, {
        jsonrpc: "2.0",
        id: null,
        method: "notifications/initialized",
      });
      expect(response.status).toBe(200);
    } finally {
      await proxy.close();
    }
  });

  it("forwards tools/call to a Streamable HTTP upstream", async () => {
    const proxy = await startProxy({
      mode: "passthrough",
      sessionId: "mcp-http",
      fetchImpl: async () =>
        new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: { ok: true } }), {
          headers: { "content-type": "application/json" },
        }),
      mcp: { server: { kind: "http", url: "https://mcp.example/mcp" } },
    });
    try {
      const response = await postMcp(proxy.mcpUrl, toolCall("stripe.refunds.create", { order: "1" }));
      expect(((await response.json()) as { result: { ok: boolean } }).result.ok).toBe(true);
      expect(createLedger(proxy.getTrace()).executed[0]?.name).toBe("stripe.refunds.create");
    } finally {
      await proxy.close();
    }
  });

  it("forwards Streamable HTTP session, SSE, and notification responses", async () => {
    const seen: Array<{
      accept?: string | undefined;
      session?: string | undefined;
      method?: string | undefined;
    }> = [];
    const proxy = await startProxy({
      mode: "passthrough",
      sessionId: "mcp-http-stream",
      fetchImpl: async (_url, init) => {
        const body = JSON.parse(String(init?.body ?? "{}")) as { id: number; method: string };
        seen.push({
          accept: init?.headers?.accept,
          session: init?.headers?.["mcp-session-id"],
          method: body.method,
        });
        if (body.method === "initialize") {
          return new Response(`data: ${JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { ok: true } })}\n\n`, {
            headers: { "content-type": "text/event-stream", "mcp-session-id": "abc" },
          });
        }
        if (body.method.startsWith("notifications/")) {
          return new Response(null, { status: 202 });
        }
        return new Response(`data: ${JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { ok: true } })}\n\n`, {
          headers: { "content-type": "text/event-stream", "mcp-session-id": "abc" },
        });
      },
      mcp: { server: { kind: "http", url: "https://mcp.example/mcp" } },
    });
    try {
      const init = await postMcp(proxy.mcpUrl, { jsonrpc: "2.0", id: 0, method: "initialize" });
      const notify = await postMcp(proxy.mcpUrl, { jsonrpc: "2.0", id: null, method: "notifications/initialized" });
      const call = await postMcp(proxy.mcpUrl, toolCall("echo", { q: "hi" }));
      expect(init.status).toBe(200);
      expect(((await init.json()) as { result: { ok: boolean } }).result.ok).toBe(true);
      expect(notify.status).toBe(200);
      expect(((await call.json()) as { result: { ok: boolean } }).result.ok).toBe(true);
      expect(seen[0]?.accept).toContain("text/event-stream");
      expect(seen[1]?.session).toBe("abc");
      expect(seen[2]?.session).toBe("abc");
      expect(createLedger(proxy.getTrace()).executed[0]?.name).toBe("echo");
    } finally {
      await proxy.close();
    }
  });

  it("records streamed model tool calls from OpenAI deltas and Anthropic blocks", async () => {
    const openaiSse = [
      'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_1","function":{"name":"lookup_user","arguments":""}}]}}]}\n\n',
      'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"{\\"id\\":\\"1\\"}"}}]}}]}\n\n',
      "data: [DONE]\n\n",
    ].join("");
    const anthropicSse = [
      'data: {"type":"content_block_start","index":0,"content_block":{"type":"tool_use","id":"toolu_1","name":"delete_user","input":{}}}\n\n',
      'data: {"type":"content_block_delta","index":0,"delta":{"type":"input_json_delta","partial_json":"{\\"id\\":\\"2\\"}"}}\n\n',
    ].join("");
    const fetchImpl = async (url: string) => ({
      status: 200,
      headers: { get: (name: string): string | null => (name === "content-type" ? "text/event-stream" : null) },
      text: async () => "",
      readBody: async function* () {
        yield url.includes("/messages") ? anthropicSse : openaiSse;
      },
    });
    const proxy = await startProxy({ mode: "passthrough", sessionId: "mcp-stream-tools", fetchImpl });
    try {
      await fetch(`${proxy.openaiBaseUrl}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ model: "gpt-4o-mini", stream: true, messages: [{ role: "user", content: "x" }] }),
      });
      await fetch(`${proxy.anthropicBaseUrl}/v1/messages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ model: "claude-3-5-sonnet-latest", stream: true, messages: [] }),
      });
      expect(createLedger(proxy.getTrace()).requested.map((entry) => entry.name)).toEqual([
        "lookup_user",
        "delete_user",
      ]);
    } finally {
      await proxy.close();
    }
  });

  it("forwards overlapping stdio tools/call requests that reuse JSON-RPC id 1", async () => {
    const proxy = await startProxy({
      mode: "passthrough",
      sessionId: "mcp-stdio-parallel",
      mcp: {
        server: {
          kind: "stdio",
          command: ["node", path.join(__dirname, "..", "fixtures", "mcp-stdio-delay.cjs")],
        },
      },
    });
    try {
      const [first, second] = await Promise.all([
        postMcp(proxy.mcpUrl, toolCall("echo", { q: "a" })),
        postMcp(proxy.mcpUrl, toolCall("echo", { q: "b" })),
      ]);
      const firstJson = (await first.json()) as { result: { content: Array<{ text: string }> } };
      const secondJson = (await second.json()) as { result: { content: Array<{ text: string }> } };
      expect(firstJson.result.content[0]?.text).toContain("\"q\":\"a\"");
      expect(secondJson.result.content[0]?.text).toContain("\"q\":\"b\"");
      expect(createLedger(proxy.getTrace()).executed.map((entry) => (entry.args as { q?: string }).q).sort()).toEqual([
        "a",
        "b",
      ]);
    } finally {
      await proxy.close();
    }
  });

  it("refuses a repeated tool after the loop threshold", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "mcp-loop",
      loopThreshold: 2,
      mcp: { mocks: [{ name: "lookup_user", result: { ok: true } }] },
    });
    try {
      expect((await postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "1" }, 1))).status).toBe(200);
      expect((await postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "1" }, 2))).status).toBe(200);
      const blocked = await postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "1" }, 3));
      const body = (await blocked.json()) as { error?: { message?: string } };
      expect(body.error?.message).toMatch(/lookup_user/);
      const later = await postMcp(proxy.mcpUrl, toolCall("delete_user", { id: "1" }, 4));
      const laterBody = (await later.json()) as { error?: { message?: string } };
      expect(laterBody.error?.message).toMatch(/lookup_user/);
      expect(laterBody.error?.message).not.toMatch(/delete_user/);
      const loopFaults = proxy.getTrace().events.filter((event) => {
        return event.type === "fault" && event.payload.kind === "loop";
      });
      expect(loopFaults.every((event) => event.payload.tool === "lookup_user")).toBe(true);
      expect(createLedger(proxy.getTrace()).executed).toHaveLength(2);
      expect(proxy.getTrace().events.some((event) => event.type === "fault")).toBe(true);
    } finally {
      await proxy.close();
    }
  });

  it("counts faulted tool attempts toward the loop threshold", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "mcp-loop-fault",
      loopThreshold: 2,
      mcp: { mocks: [{ name: "lookup_user", result: { ok: true } }] },
    });
    try {
      proxy.tools.inject({ fault: "rate_limit", nth: 1 });
      proxy.tools.inject({ fault: "rate_limit", nth: 2 });
      await postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "1" }, 1));
      await postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "1" }, 2));
      const third = await postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "1" }, 3));
      expect(((await third.json()) as { error?: { message?: string } }).error?.message).toMatch(/loop/i);
      expect(createLedger(proxy.getTrace()).executed).toHaveLength(0);
    } finally {
      await proxy.close();
    }
  });

  it("caps concurrent identical tools/call at the loop threshold", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "mcp-loop-race",
      loopThreshold: 2,
      mcp: { mocks: [{ name: "lookup_user", result: { ok: true } }] },
    });
    try {
      const responses = await Promise.all([
        postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "1" }, 1)),
        postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "1" }, 2)),
        postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "1" }, 3)),
        postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "1" }, 4)),
      ]);
      const bodies = await Promise.all(responses.map((response) => response.json() as Promise<{ error?: unknown }>));
      expect(bodies.filter((body) => body.error !== undefined).length).toBeGreaterThanOrEqual(2);
      expect(createLedger(proxy.getTrace()).executed).toHaveLength(2);
    } finally {
      await proxy.close();
    }
  });

  it("still executes the same tool with different arguments before a loop trips", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "mcp-loop-args",
      loopThreshold: 2,
      mcp: { mocks: [{ name: "lookup_user", result: { ok: true } }] },
    });
    try {
      await postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "1" }, 1));
      await postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "1" }, 2));
      const other = await postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "2" }, 3));
      expect(((await other.json()) as { error?: unknown }).error).toBeUndefined();
      await postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "2" }, 4));
      const blockedOther = await postMcp(proxy.mcpUrl, toolCall("lookup_user", { id: "2" }, 5));
      expect(((await blockedOther.json()) as { error?: { message?: string } }).error?.message).toMatch(/loop/i);
      expect(createLedger(proxy.getTrace()).executed.map((entry) => (entry.args as { id?: string }).id).sort()).toEqual([
        "1",
        "1",
        "2",
        "2",
      ]);
    } finally {
      await proxy.close();
    }
  });
});
