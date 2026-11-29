import { isTrace } from "@ae2e/core";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, test } from "@ae2e/test";
import { runWithIsolatedRuntime } from "./run";

const chatScript = {
  body: {
    choices: [{ message: { content: "canned" } }],
    usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
    model: "gpt-4o-mini",
  },
};

const fetchChat = async (openaiBaseUrl: string): Promise<string> => {
  const response = await fetch(`${openaiBaseUrl}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model: "gpt-4o-mini", messages: [{ role: "user", content: "hi" }] }),
  });
  return response.text();
};

describe("runWithIsolatedRuntime", () => {
  it("runs scripted tests, hooks, grep, and writes traces", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-run-"));
    const resultsDir = path.join(dir, "ae2e-results");
    let hooked = 0;
    const { summary, exitCode } = await runWithIsolatedRuntime(
      () => {
        beforeEach(() => {
          hooked += 1;
        });
        describe("agent", () => {
          test("scripted chat", async ({ agent, env }) => {
            const result = await agent.run("hi");
            expect(result.exitCode).toBe(0);
            expect(result.stdout).toContain("canned");
            expect(isTrace(env.getTrace())).toBe(true);
          });
          test("filtered out", async () => {
            throw new Error("should not run");
          });
        });
      },
      {
        cwd: dir,
        grep: "scripted chat",
        io: { write: (): void => undefined, writeError: (): void => undefined },
        config: {
          seed: 11,
          resultsDir,
          proxy: { mode: "scripted", scripts: [chatScript] },
          agent: {
            run: async ({ env }) => ({
              stdout: await fetchChat(env.OPENAI_BASE_URL ?? ""),
              stderr: "",
              exitCode: 0,
            }),
          },
        },
      },
    );
    expect(exitCode).toBe(0);
    expect(hooked).toBe(1);
    expect(summary.passed).toBe(1);
    expect(summary.failed).toBe(0);
    expect(summary.skipped).toBe(1);
    expect(summary.tests.find((result) => result.status === "skipped")?.sessionId).toBeUndefined();
    const traceFile = summary.tests[0]?.tracePath;
    expect(traceFile).toBeDefined();
    expect(isTrace(JSON.parse(await readFile(traceFile as string, "utf8")))).toBe(true);
  });

  it("runs afterEach and skips test.skip without executing the body", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-skip-"));
    const order: string[] = [];
    const { summary, exitCode } = await runWithIsolatedRuntime(
      () => {
        afterEach(() => {
          order.push("after");
        });
        test.skip("not yet", () => {
          order.push("skipped-body");
        });
        test("runs", () => {
          order.push("run");
        });
      },
      {
        cwd: dir,
        io: { write: (): void => undefined, writeError: (): void => undefined },
        config: { resultsDir: path.join(dir, "ae2e-results") },
      },
    );
    expect(exitCode).toBe(0);
    expect(summary.skipped).toBe(1);
    expect(summary.passed).toBe(1);
    expect(order).toEqual(["run", "after"]);
  });

  it("fails when grep matches no tests", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-grep-miss-"));
    const { summary, exitCode } = await runWithIsolatedRuntime(
      () => {
        test("hello", () => undefined);
      },
      {
        cwd: dir,
        grep: "does-not-match",
        io: { write: (): void => undefined, writeError: (): void => undefined },
        config: { resultsDir: path.join(dir, "ae2e-results") },
      },
    );
    expect(exitCode).toBe(1);
    expect(summary.passed).toBe(0);
    expect(summary.failed).toBe(0);
    expect(summary.skipped).toBe(1);
  });

  it("fails tests that throw and records the error", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-fail-"));
    const { summary, exitCode } = await runWithIsolatedRuntime(
      () => {
        test("boom", async () => {
          throw new Error("nope");
        });
      },
      {
        cwd: dir,
        io: { write: (): void => undefined, writeError: (): void => undefined },
        config: { resultsDir: path.join(dir, "ae2e-results") },
      },
    );
    expect(exitCode).toBe(1);
    expect(summary.failed).toBe(1);
    expect(summary.tests[0]?.error).toBe("nope");
  });

  it("fails the test when the trace file cannot be written", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-trace-fail-"));
    const blocked = path.join(dir, "ae2e-results");
    await writeFile(blocked, "not-a-directory");
    const { summary, exitCode } = await runWithIsolatedRuntime(
      () => {
        test("ok", () => undefined);
      },
      {
        cwd: dir,
        io: { write: (): void => undefined, writeError: (): void => undefined },
        config: { resultsDir: blocked },
      },
    );
    expect(exitCode).toBe(1);
    expect(summary.failed).toBe(1);
    expect(summary.tests[0]?.error).toBeDefined();
  });
});
