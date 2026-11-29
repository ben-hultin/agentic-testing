import { createUpstreamFetch } from "./upstream";

describe("upstream fetch", () => {
  it("uses an injected fetch implementation", async () => {
    const fetchImpl = jest.fn(async () => ({
      status: 200,
      headers: { get: (): string | null => "text/plain" },
      text: async () => "ok",
    }));
    const client = createUpstreamFetch(fetchImpl);
    const response = await client("https://example.test", { method: "POST" });
    expect(await response.text()).toBe("ok");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(response.readBody).toBeUndefined();
  });

  it("falls back to global fetch", async () => {
    const original = globalThis.fetch;
    const fetchImpl = jest.fn(async () => new Response("global"));
    globalThis.fetch = fetchImpl;
    try {
      const client = createUpstreamFetch();
      const response = await client("https://example.test");
      expect(await response.text()).toBe("global");
    } finally {
      globalThis.fetch = original;
    }
  });

  it("streams native response bodies", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = jest.fn(async () => new Response("chunked"));
    try {
      const client = createUpstreamFetch();
      const response = await client("https://example.test");
      let text = "";
      const body = response.readBody;
      expect(body).toBeDefined();
      if (body !== undefined) {
        for await (const chunk of body()) {
          text += chunk;
        }
      }
      expect(text).toBe("chunked");
    } finally {
      globalThis.fetch = original;
    }
  });
});
