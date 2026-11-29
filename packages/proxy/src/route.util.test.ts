import { joinUpstreamUrl, matchRoute, normalizeProviderPath, readModelName } from "./route.util";

describe("proxy routes", () => {
  it("normalizes SDK base URL paths", () => {
    expect(normalizeProviderPath("/chat/completions?x=1")).toBe("/v1/chat/completions");
    expect(normalizeProviderPath("/responses")).toBe("/v1/responses");
    expect(normalizeProviderPath("/messages")).toBe("/v1/messages");
    expect(normalizeProviderPath("/v1/chat/completions")).toBe("/v1/chat/completions");
  });

  it("matches POST provider routes only", () => {
    expect(matchRoute("GET", "/v1/chat/completions")).toBeUndefined();
    expect(matchRoute("POST", "/v1/chat/completions")).toEqual({
      provider: "openai",
      kind: "chat.completions",
      path: "/v1/chat/completions",
    });
    expect(matchRoute("POST", "/v1/responses")?.kind).toBe("responses");
    expect(matchRoute("POST", "/v1/messages")?.provider).toBe("anthropic");
    expect(matchRoute("POST", "/v1/unknown")).toBeUndefined();
  });

  it("joins upstream origins and reads model names", () => {
    expect(joinUpstreamUrl("https://api.openai.com/", "/v1/chat/completions")).toBe(
      "https://api.openai.com/v1/chat/completions",
    );
    expect(joinUpstreamUrl("https://api.openai.com/v1", "/v1/chat/completions")).toBe(
      "https://api.openai.com/v1/chat/completions",
    );
    expect(readModelName({ model: "gpt-4o-mini" })).toBe("gpt-4o-mini");
    expect(readModelName({})).toBe("unknown");
  });
});
