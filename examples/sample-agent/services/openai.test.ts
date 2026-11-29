import { MissingApiKeyError, ProviderResponseError } from "@ae2e/sample-agent";
import type { OpenAiChatClient } from "./openai";
import { createOpenAiCompleter, createOpenAiSdkClient } from "./openai";
import { readOpenAiText } from "./openai.util";

const createClient = (response: unknown): OpenAiChatClient => ({
  chat: {
    completions: {
      create: async () => response,
    },
  },
});

describe("OpenAI service", () => {
  it("reads text from a chat completion", async () => {
    const completer = createOpenAiCompleter(
      createClient({ choices: [{ message: { content: "ok" } }] }),
      "gpt-4o-mini",
    );
    expect(completer.provider).toBe("openai");
    await expect(completer.complete("hi")).resolves.toEqual({ text: "ok", toolCalls: [] });
    expect(readOpenAiText({ choices: [{ message: { content: "ok" } }] })).toBe("ok");
    expect(() => readOpenAiText({ choices: [] })).toThrow(ProviderResponseError);
  });

  it("assembles streaming tool calls", async () => {
    const args: unknown[] = [];
    const completer = createOpenAiCompleter(
      {
        chat: {
          completions: {
            create: async (request) => {
              args.push(request);
              return {
                async *[Symbol.asyncIterator]() {
                  yield {
                    choices: [
                      {
                        delta: {
                          tool_calls: [{ index: 0, function: { name: "lookup_user", arguments: "{\"id\":" } }],
                        },
                      },
                    ],
                  };
                  yield {
                    choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: "\"1\"}" } }] } }],
                  };
                },
              };
            },
          },
        },
      },
      "gpt-4o-mini",
    );
    await expect(completer.complete("lookup")).resolves.toEqual({
      text: "",
      toolCalls: [{ name: "lookup_user", args: { id: "1" } }],
    });
    expect(args[0]).toMatchObject({ stream: true });
  });

  it("reads JSON tool calls and honors OPENAI_BASE_URL", async () => {
    const jsonTools = createOpenAiCompleter(
      createClient({
        choices: [
          {
            message: {
              tool_calls: [
                { function: { name: "lookup_user", arguments: "{\"id\":\"1\"}" } },
                { function: { name: "", arguments: "{" } },
              ],
            },
          },
        ],
      }),
      "gpt-4o-mini",
    );
    await expect(jsonTools.complete("lookup")).resolves.toEqual({
      text: "",
      toolCalls: [{ name: "lookup_user", args: { id: "1" } }],
    });
    const client = createOpenAiSdkClient("sk-test", { OPENAI_BASE_URL: "http://proxy.test/v1" });
    expect(client.baseURL).toContain("proxy.test");
  });

  it("rejects malformed streamed tool arguments", async () => {
    const completer = createOpenAiCompleter(
      {
        chat: {
          completions: {
            create: async () => ({
              async *[Symbol.asyncIterator]() {
                yield {
                  choices: [{ delta: { tool_calls: [{ index: 0, function: { name: "lookup_user", arguments: "{" } }] } }],
                };
              },
            }),
          },
        },
      },
      "gpt-4o-mini",
    );
    await expect(completer.complete("lookup")).rejects.toThrow(ProviderResponseError);
  });

  it("throws when the completion is empty", async () => {
    const completer = createOpenAiCompleter(createClient({ choices: [] }), "gpt-4o-mini");
    await expect(completer.complete("hi")).rejects.toThrow(ProviderResponseError);
  });

  it("wraps client failures as ProviderResponseError", async () => {
    const completer = createOpenAiCompleter(
      {
        chat: {
          completions: {
            create: async () => {
              throw new Error("boom");
            },
          },
        },
      },
      "gpt-4o-mini",
    );
    await expect(completer.complete("hi")).rejects.toMatchObject({
      name: "ProviderResponseError",
      message: "openai: boom",
      cause: expect.objectContaining({ message: "boom" }),
    });
  });

  it("wraps non-Error client failures", async () => {
    const completer = createOpenAiCompleter(
      {
        chat: {
          completions: {
            create: async () => {
              throw "nope";
            },
          },
        },
      },
      "gpt-4o-mini",
    );
    await expect(completer.complete("hi")).rejects.toMatchObject({
      name: "ProviderResponseError",
      message: "openai: unknown error",
      cause: "nope",
    });
  });

  it("constructs an SDK client and rejects an empty key", () => {
    expect(() => createOpenAiSdkClient("")).toThrow(MissingApiKeyError);
    const client = createOpenAiSdkClient("sk-test");
    expect(typeof client.chat.completions.create).toBe("function");
  });
});
