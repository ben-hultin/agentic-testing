import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, expect as ae2eExpect, test } from "@ae2e/test";
import { runWithIsolatedRuntime } from "./run";

const silent = { write: (): void => undefined, writeError: (): void => undefined };

describe("statistical runs and loop stop", () => {
  it("passes when at least minPass isolated runs succeed", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-stat-"));
    let ticks = 0;
    const { summary, exitCode } = await runWithIsolatedRuntime(
      () => {
        test(
          "flaky enough",
          () => {
            ticks += 1;
            if (ticks === 2) {
              throw new Error("run two failed");
            }
          },
          { runs: 3, minPass: 2 },
        );
      },
      { cwd: dir, io: silent, config: { resultsDir: path.join(dir, "ae2e-results"), workers: 1 } },
    );
    expect(exitCode).toBe(0);
    expect(summary.passed).toBe(1);
    expect(summary.failed).toBe(0);
    expect(summary.tests[0]?.flake?.passRate).toBeCloseTo(2 / 3);
    expect(summary.tests[0]?.flake?.failures[0]?.error).toContain("run two failed");
    expect(new Set(summary.tests[0]?.flake?.runs.map((run) => run.sessionId)).size).toBe(3);
  });

  it("runs isolated sessions in a worker pool", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-pool-"));
    const { summary, exitCode } = await runWithIsolatedRuntime(
      () => {
        test("parallel ok", () => undefined, { runs: 4, minPass: 4 });
      },
      { cwd: dir, io: silent, config: { resultsDir: path.join(dir, "ae2e-results"), workers: 3 } },
    );
    expect(exitCode).toBe(0);
    expect(summary.passed).toBe(1);
    expect(new Set(summary.tests[0]?.flake?.runs.map((run) => run.sessionId)).size).toBe(4);
  });

  it("fails the test when passed runs are below minPass", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-minpass-"));
    const { summary, exitCode } = await runWithIsolatedRuntime(
      () => {
        test("always boom", () => {
          throw new Error("nope");
        }, { runs: 3, minPass: 2 });
      },
      { cwd: dir, io: silent, config: { resultsDir: path.join(dir, "ae2e-results") } },
    );
    expect(exitCode).toBe(1);
    expect(summary.failed).toBe(1);
    expect(summary.tests[0]?.error).toMatch(/pass rate/i);
  });

  it("stops a looping tool before more identical calls execute", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-loop-"));
    const { summary, exitCode } = await runWithIsolatedRuntime(
      () => {
        test("loop", async ({ env }) => {
          const body = (id: number) =>
            JSON.stringify({
              jsonrpc: "2.0",
              id,
              method: "tools/call",
              params: { name: "lookup_user", arguments: { id: "1" } },
            });
          for (let id = 1; id <= 6; id += 1) {
            await fetch(env.mcpUrl, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: body(id),
            });
          }
          expect(env.ledger.executed.length).toBeLessThan(6);
          ae2eExpect(env.getBudget()).toBeWithin({ steps: 20, usd: 1 });
          await fetch(`${env.openaiBaseUrl}/chat/completions`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ model: "gpt-4o-mini", messages: [{ role: "user", content: "hi" }] }),
          });
        });
      },
      {
        cwd: dir,
        io: silent,
        config: {
          resultsDir: path.join(dir, "ae2e-results"),
          loopThreshold: 3,
          proxy: { mode: "scripted", mcp: { mocks: [{ name: "lookup_user", result: { ok: true } }] } },
        },
      },
    );
    expect(exitCode).toBe(1);
    expect(summary.failed).toBe(1);
    expect(summary.tests[0]?.error).toMatch(/loop/i);
  });

  it("fails when afterEach trips a tool loop", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-after-loop-"));
    const { summary, exitCode } = await runWithIsolatedRuntime(
      () => {
        afterEach(async ({ env }) => {
          for (let id = 1; id <= 4; id += 1) {
            await fetch(env.mcpUrl, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                jsonrpc: "2.0",
                id,
                method: "tools/call",
                params: { name: "lookup_user", arguments: { id: "1" } },
              }),
            });
          }
        });
        test("body passes", () => undefined);
      },
      {
        cwd: dir,
        io: silent,
        config: {
          resultsDir: path.join(dir, "ae2e-results"),
          loopThreshold: 3,
          proxy: { mode: "scripted", mcp: { mocks: [{ name: "lookup_user", result: { ok: true } }] } },
        },
      },
    );
    expect(exitCode).toBe(1);
    expect(summary.failed).toBe(1);
    expect(summary.tests[0]?.error).toMatch(/lookup_user/);
  });
});
