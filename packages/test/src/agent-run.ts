import { spawn } from "node:child_process";
import { AgentTimeoutError, MissingAgentError } from "./errors";
import type { AgentRunResult, ResolvedAe2eTestConfig } from "./types";

const DEFAULT_TIMEOUT_MS = 30_000;

export const runSpawnedCommand = (
  command: readonly string[],
  prompt: string,
  env: Record<string, string>,
  cwd: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<AgentRunResult> => {
  const file = command[0];
  if (file === undefined) {
    throw new MissingAgentError();
  }
  const args = [...command.slice(1), prompt];
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, { cwd, env: { ...process.env, ...env } });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new AgentTimeoutError(timeoutMs));
    }, timeoutMs);
    child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({
        stdout: Buffer.concat(stdout).toString("utf8"),
        stderr: Buffer.concat(stderr).toString("utf8"),
        exitCode: code ?? 1,
      });
    });
  });
};

const withTimeout = async (
  work: Promise<AgentRunResult>,
  timeoutMs: number,
): Promise<AgentRunResult> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<AgentRunResult>((_, reject) => {
    timer = setTimeout(() => reject(new AgentTimeoutError(timeoutMs)), timeoutMs);
  });
  void work.catch(() => undefined);
  try {
    return await Promise.race([work, timeout]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
};

export const runConfiguredAgent = async (
  config: ResolvedAe2eTestConfig,
  prompt: string,
  env: Record<string, string>,
  cwd: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<AgentRunResult> => {
  if (config.run !== undefined) {
    return withTimeout(config.run({ prompt, env }), timeoutMs);
  }
  if (config.command !== undefined) {
    return runSpawnedCommand(config.command, prompt, env, cwd, timeoutMs);
  }
  throw new MissingAgentError();
};
