import {
  MissingApiKeyError,
  MissingCompleterError,
  runCli,
  UnsupportedProviderError,
} from "@ae2e/sample-agent";

const createIo = (): {
  write: (text: string) => void;
  writeError: (text: string) => void;
  writes: string[];
  errors: string[];
} => {
  const writes: string[] = [];
  const errors: string[] = [];
  return {
    writes,
    errors,
    write: (text: string): void => {
      writes.push(text);
    },
    writeError: (text: string): void => {
      errors.push(text);
    },
  };
};

describe("runCli", () => {
  it("runs the OpenAI path when a key is present", async () => {
    const io = createIo();
    const code = await runCli(
      { OPENAI_API_KEY: "sk-test" },
      ["Refund", "order", "1234"],
      io,
      {
        openai: () => ({
          provider: "openai",
          complete: async (prompt: string) => ({ text: `openai:${prompt}`, toolCalls: [] }),
        }),
        anthropic: () => ({
          provider: "anthropic",
          complete: async () => ({ text: "unused", toolCalls: [] }),
        }),
      },
    );
    expect(code).toBe(0);
    expect(io.writes).toEqual(["openai: openai:Refund order 1234\n"]);
  });

  it("runs the Anthropic path when AE2E_PROVIDER is anthropic", async () => {
    const io = createIo();
    const code = await runCli(
      { AE2E_PROVIDER: "anthropic", ANTHROPIC_API_KEY: "ak-test" },
      [],
      io,
      {
        openai: () => ({
          provider: "openai",
          complete: async () => ({ text: "unused", toolCalls: [] }),
        }),
        anthropic: () => ({
          provider: "anthropic",
          complete: async () => ({ text: "bonjour", toolCalls: [] }),
        }),
      },
    );
    expect(code).toBe(0);
    expect(io.writes).toEqual(["anthropic: bonjour\n"]);
  });

  it("returns 1 when the API key is missing", async () => {
    const io = createIo();
    const code = await runCli({}, ["hi"], io, {
      openai: () => ({
        provider: "openai",
        complete: async () => ({ text: "unused", toolCalls: [] }),
      }),
      anthropic: () => ({
        provider: "anthropic",
        complete: async () => ({ text: "unused", toolCalls: [] }),
      }),
    });
    expect(code).toBe(1);
    expect(io.errors[0]).toContain(new MissingApiKeyError("openai").message);
  });

  it("returns 1 when the API key is only whitespace", async () => {
    const io = createIo();
    const code = await runCli({ OPENAI_API_KEY: "   " }, ["hi"], io, {
      openai: () => ({
        provider: "openai",
        complete: async () => ({ text: "unused", toolCalls: [] }),
      }),
    });
    expect(code).toBe(1);
    expect(io.errors[0]).toContain(new MissingApiKeyError("openai").message);
  });

  it("returns 1 when a factory throws a non-Error", async () => {
    const io = createIo();
    const code = await runCli({ OPENAI_API_KEY: "sk-test" }, ["hi"], io, {
      openai: () => {
        throw "nope";
      },
    });
    expect(code).toBe(1);
    expect(io.errors).toEqual(["unknown error\n"]);
  });

  it("returns 1 for an unsupported provider", async () => {
    const io = createIo();
    const code = await runCli({ AE2E_PROVIDER: "gemini" }, ["hi"], io, {
      openai: () => ({
        provider: "openai",
        complete: async () => ({ text: "unused", toolCalls: [] }),
      }),
      anthropic: () => ({
        provider: "anthropic",
        complete: async () => ({ text: "unused", toolCalls: [] }),
      }),
    });
    expect(code).toBe(1);
    expect(io.errors[0]).toContain(new UnsupportedProviderError("gemini").message);
  });

  it("trims surrounding whitespace from API keys", async () => {
    const io = createIo();
    const keys: string[] = [];
    const code = await runCli(
      { OPENAI_API_KEY: "  sk-test  " },
      ["hi"],
      io,
      {
        openai: (apiKey: string) => {
          keys.push(apiKey);
          return {
            provider: "openai",
            complete: async () => ({ text: "ok", toolCalls: [] }),
          };
        },
      },
    );
    expect(code).toBe(0);
    expect(keys).toEqual(["sk-test"]);
    expect(io.writes).toEqual(["openai: ok\n"]);
  });

  it("returns 1 when the selected factory is missing", async () => {
    const io = createIo();
    const code = await runCli(
      { OPENAI_API_KEY: "sk-test" },
      ["hi"],
      io,
      {
        anthropic: () => ({
          provider: "anthropic",
          complete: async () => ({ text: "unused", toolCalls: [] }),
        }),
      },
    );
    expect(code).toBe(1);
    expect(io.errors[0]).toContain(new MissingCompleterError("openai").message);
  });
});
