import { MissingApiKeyError, ProviderResponseError } from "@ae2e/sample-agent";
import type { AnthropicMessageClient } from "./anthropic";
import { createAnthropicCompleter, createAnthropicSdkClient } from "./anthropic";
import { readAnthropicText } from "./anthropic.util";

const createClient = (response: unknown): AnthropicMessageClient => ({
  messages: {
    create: async () => response,
  },
});

describe("Anthropic service", () => {
  it("reads the first text block", async () => {
    const completer = createAnthropicCompleter(
      createClient({
        content: [
          { type: "tool_use" },
          { type: "text", text: "done" },
        ],
      }),
      "claude-3-5-haiku-latest",
    );
    expect(completer.provider).toBe("anthropic");
    await expect(completer.complete("hi")).resolves.toEqual({ text: "done", toolCalls: [] });
    expect(readAnthropicText({ content: [{ type: "text", text: "done" }] })).toBe("done");
    expect(() => readAnthropicText({ content: [] })).toThrow(ProviderResponseError);
  });

  it("assembles streaming tool_use and honors ANTHROPIC_BASE_URL", async () => {
    const completer = createAnthropicCompleter(
      {
        messages: {
          create: async () => ({
            async *[Symbol.asyncIterator]() {
              yield { type: "content_block_start", index: 0, content_block: { type: "tool_use", name: "delete_user" } };
              yield {
                type: "content_block_delta",
                index: 0,
                delta: { type: "input_json_delta", partial_json: "{\"id\":\"1\"}" },
              };
            },
          }),
        },
      },
      "claude-3-5-haiku-latest",
    );
    await expect(completer.complete("delete")).resolves.toEqual({
      text: "",
      toolCalls: [{ name: "delete_user", args: { id: "1" } }],
    });
    const client = createAnthropicSdkClient("ak-test", { ANTHROPIC_BASE_URL: "http://proxy.test" });
    expect(client.baseURL).toContain("proxy.test");
  });

  it("throws when no text block is present", async () => {
    const completer = createAnthropicCompleter(
      createClient({ content: [{ type: "text" }] }),
      "claude-3-5-haiku-latest",
    );
    await expect(completer.complete("hi")).rejects.toThrow(ProviderResponseError);
  });

  it("wraps client failures as ProviderResponseError", async () => {
    const completer = createAnthropicCompleter(
      {
        messages: {
          create: async () => {
            throw new Error("boom");
          },
        },
      },
      "claude-3-5-haiku-latest",
    );
    await expect(completer.complete("hi")).rejects.toMatchObject({
      name: "ProviderResponseError",
      message: "anthropic: boom",
      cause: expect.objectContaining({ message: "boom" }),
    });
  });

  it("constructs an SDK client and rejects an empty key", () => {
    expect(() => createAnthropicSdkClient("")).toThrow(MissingApiKeyError);
    const client = createAnthropicSdkClient("ak-test");
    expect(typeof client.messages.create).toBe("function");
  });
});
