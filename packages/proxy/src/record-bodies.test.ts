import { startProxy } from "@ae2e/proxy";

describe("proxy trace bodies", () => {
  it("records request JSON, response body, status, duration, and redacts secrets", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "bodies",
      scripts: [
        {
          body: {
            choices: [{ message: { content: "ok" } }],
            usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
          },
        },
      ],
    });
    try {
      const response = await fetch(`${proxy.url}/v1/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer sk-live-secret",
          "x-api-key": "super-secret",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          API_KEY: "sk-in-body",
          messages: [{ role: "user", content: "hello bodies" }],
        }),
      });
      expect(response.status).toBe(200);
      const requestEvent = proxy.getTrace().events.find((event) => event.type === "model.request");
      const responseEvent = proxy.getTrace().events.find((event) => event.type === "model.response");
      expect(requestEvent?.payload.body).toEqual({
        model: "gpt-4o-mini",
        API_KEY: "[REDACTED]",
        messages: [{ role: "user", content: "hello bodies" }],
      });
      expect(requestEvent?.payload.headers).toMatchObject({
        authorization: "[REDACTED]",
        "x-api-key": "[REDACTED]",
      });
      expect(JSON.stringify(requestEvent?.payload)).not.toContain("sk-live-secret");
      expect(JSON.stringify(requestEvent?.payload)).not.toContain("sk-in-body");
      expect(responseEvent?.payload.status).toBe(200);
      expect(typeof responseEvent?.payload.durationMs).toBe("number");
      expect((responseEvent?.payload.durationMs as number) >= 0).toBe(true);
      expect(responseEvent?.payload.body).toMatchObject({
        choices: [{ message: { content: "ok" } }],
      });
    } finally {
      await proxy.close();
    }
  });

  it("records assembled SSE text for streamed scripted responses", async () => {
    const proxy = await startProxy({
      mode: "scripted",
      sessionId: "sse-body",
      scripts: [
        {
          stream: true,
          body: {
            choices: [{ message: { content: "streamed-ok" } }],
          },
        },
      ],
    });
    try {
      await fetch(`${proxy.url}/v1/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ model: "gpt-4o-mini", stream: true, messages: [] }),
      });
      const responseEvent = proxy.getTrace().events.find((event) => event.type === "model.response");
      expect(typeof responseEvent?.payload.body).toBe("string");
      expect(String(responseEvent?.payload.body)).toContain("streamed-ok");
    } finally {
      await proxy.close();
    }
  });
});
