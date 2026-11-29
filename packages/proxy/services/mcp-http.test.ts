import { forwardHttpMcp } from "./mcp-http";
import type { FetchLike } from "./upstream";

const request = {
  jsonrpc: "2.0" as const,
  id: 1,
  method: "tools/call",
  params: { name: "echo", arguments: { q: "hi" } },
};

describe("forwardHttpMcp", () => {
  it("sends Streamable HTTP accept and session headers and parses JSON, SSE, and 202", async () => {
    const session = { sessionId: "sess-1" };
    const calls: Array<{
      headers?: Record<string, string> | undefined;
      body?: string | undefined;
    }> = [];
    const fetchImpl: FetchLike = async (_url, init) => {
      calls.push({ headers: init?.headers, body: init?.body });
      return {
        status: 200,
        headers: { get: (name: string): string | null => (name === "mcp-session-id" ? "sess-2" : "application/json") },
        text: async () => JSON.stringify({ jsonrpc: "2.0", id: 1, result: { ok: true } }),
      };
    };
    const json = await forwardHttpMcp("https://mcp.example/mcp", fetchImpl, request, session);
    expect(calls[0]?.headers?.accept).toContain("application/json");
    expect(calls[0]?.headers?.accept).toContain("text/event-stream");
    expect(calls[0]?.headers?.["mcp-session-id"]).toBe("sess-1");
    expect(json).toEqual({ jsonrpc: "2.0", id: 1, result: { ok: true } });
    expect(session.sessionId).toBe("sess-2");

    const sse = await forwardHttpMcp("https://mcp.example/mcp", async () => ({
      status: 200,
      headers: {
        get: (name: string): string | null => (name === "content-type" ? "text/event-stream" : null),
      },
      text: async () =>
        `event: message\ndata: ${JSON.stringify({ jsonrpc: "2.0", id: 1, result: { streamed: true } })}\n\n`,
    }), request);
    expect(sse).toEqual({ jsonrpc: "2.0", id: 1, result: { streamed: true } });

    const accepted = await forwardHttpMcp("https://mcp.example/mcp", async () => ({
      status: 202,
      headers: { get: (): string | null => null },
      text: async () => "",
    }), { ...request, method: "notifications/initialized", id: null });
    expect(accepted).toEqual({});
  });

  it("rejects a missing URL and a non-object JSON body", async () => {
    const fetchImpl: FetchLike = async () => ({
      status: 200,
      headers: { get: (): string | null => "application/json" },
      text: async () => "[]",
    });
    await expect(forwardHttpMcp(" ", fetchImpl, request)).rejects.toThrow(/upstream/);
    await expect(forwardHttpMcp("https://mcp.example/mcp", fetchImpl, request)).rejects.toThrow(/JSON object/);
  });
});
