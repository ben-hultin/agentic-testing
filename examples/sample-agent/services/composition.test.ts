import { runCli } from "@ae2e/sample-agent";
import { createProductionFactories, DEFAULT_ANTHROPIC_MODEL, DEFAULT_OPENAI_MODEL } from "./composition";

const createIo = (): { write: (text: string) => void; writeError: (text: string) => void; writes: string[] } => {
  const writes: string[] = [];
  return {
    writes,
    write: (text: string): void => {
      writes.push(text);
    },
    writeError: (): void => undefined,
  };
};

describe("createProductionFactories", () => {
  it("wires an injected OpenAI client through runCli and omits live Anthropic", async () => {
    const io = createIo();
    const models: string[] = [];
    const factories = createProductionFactories({
      openai: () => ({
        chat: {
          completions: {
            create: async (args) => {
              models.push(args.model);
              return { choices: [{ message: { content: "wired" } }] };
            },
          },
        },
      }),
    });
    expect(factories.anthropic).toBeUndefined();
    const code = await runCli({ OPENAI_API_KEY: "sk-test" }, ["hello"], io, factories);
    expect(code).toBe(0);
    expect(io.writes).toEqual(["openai: wired\n"]);
    expect(models).toEqual([DEFAULT_OPENAI_MODEL]);
  });

  it("wires an injected Anthropic client through runCli", async () => {
    const io = createIo();
    const models: string[] = [];
    const factories = createProductionFactories({
      anthropic: () => ({
        messages: {
          create: async (args) => {
            models.push(args.model);
            return { content: [{ type: "text", text: "bonjour" }] };
          },
        },
      }),
    });
    const code = await runCli(
      { AE2E_PROVIDER: " anthropic ", ANTHROPIC_API_KEY: "ak-test" },
      ["hello"],
      io,
      factories,
    );
    expect(code).toBe(0);
    expect(io.writes).toEqual(["anthropic: bonjour\n"]);
    expect(models).toEqual([DEFAULT_ANTHROPIC_MODEL]);
  });

  it("registers live SDK factories when no clients are injected", () => {
    const factories = createProductionFactories();
    expect(typeof factories.openai).toBe("function");
    expect(typeof factories.anthropic).toBe("function");
    expect(factories.openai?.("sk-test").provider).toBe("openai");
    expect(factories.anthropic?.("ak-test").provider).toBe("anthropic");
  });
});
