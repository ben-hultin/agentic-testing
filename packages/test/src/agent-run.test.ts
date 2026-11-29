import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { AgentTimeoutError, MissingAgentError } from "@ae2e/test";
import { runConfiguredAgent, runSpawnedCommand } from "./agent-run";
import { resolveConfig } from "./config";

describe("agent runners", () => {
  it("runs an in-process function", async () => {
    const result = await runConfiguredAgent(
      resolveConfig({
        agent: {
          run: async ({ prompt, env }) => ({
            stdout: `${prompt}:${env.OPENAI_BASE_URL}`,
            stderr: "",
            exitCode: 0,
          }),
        },
      }),
      "hello",
      { OPENAI_BASE_URL: "http://proxy" },
      process.cwd(),
    );
    expect(result.stdout).toBe("hello:http://proxy");
  });

  it("spawns a command with the prompt and env", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-agent-"));
    const script = path.join(dir, "agent.cjs");
    await writeFile(
      script,
      "process.stdout.write(JSON.stringify({ url: process.env.OPENAI_BASE_URL, prompt: process.argv[2] }));\n",
    );
    const result = await runSpawnedCommand(
      [process.execPath, script],
      "ping",
      { OPENAI_BASE_URL: "http://127.0.0.1:9/v1" },
      dir,
    );
    expect(JSON.parse(result.stdout)).toEqual({ url: "http://127.0.0.1:9/v1", prompt: "ping" });
    expect(result.exitCode).toBe(0);
  });

  it("throws when no agent is configured and times out hung commands", async () => {
    await expect(runConfiguredAgent(resolveConfig({}), "x", {}, process.cwd())).rejects.toThrow(MissingAgentError);
    const hung = path.join(await mkdtemp(path.join(tmpdir(), "ae2e-hang-")), "hang.cjs");
    await writeFile(hung, "setTimeout(() => {}, 60_000);\n");
    await expect(runSpawnedCommand([process.execPath, hung], "x", {}, process.cwd(), 50)).rejects.toThrow(
      AgentTimeoutError,
    );
  });

  it("does not leak unhandled rejections when an in-process agent times out", async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown): void => {
      unhandled.push(reason);
    };
    process.on("unhandledRejection", onUnhandled);
    let rejectLate: ((error: Error) => void) | undefined;
    try {
      await expect(
        runConfiguredAgent(
          resolveConfig({
            agent: {
              run: async () =>
                new Promise<never>((_, reject) => {
                  rejectLate = reject;
                }),
            },
          }),
          "x",
          {},
          process.cwd(),
          50,
        ),
      ).rejects.toThrow(AgentTimeoutError);
      rejectLate?.(new Error("proxy closed"));
      await new Promise<void>((resolve) => {
        setImmediate(resolve);
      });
      expect(unhandled).toEqual([]);
    } finally {
      process.off("unhandledRejection", onUnhandled);
    }
  });
});
