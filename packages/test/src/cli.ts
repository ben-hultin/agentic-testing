import { InvalidCliArgsError } from "./errors";
import { parseCliArgs } from "./cli-args";
import { discoverAe2eFiles } from "./discover";
import { activateRuntime } from "./api";
import { loadFilesIntoRuntime } from "./load-tests";
import { createTestRuntime } from "./registry";
import { run } from "./run";
import type { CliIo } from "./types";

const HELP = `ae2e run [--grep pattern] [--reporter spec|json|junit] [--config path]\n`;

export const runCli = async (argv: string[], cwd: string, io: CliIo): Promise<number> => {
  try {
    const args = parseCliArgs(argv);
    if (args.command === "help") {
      io.write(HELP);
      return 0;
    }
    const files = await discoverAe2eFiles(cwd);
    await loadFilesIntoRuntime(files, createTestRuntime(), activateRuntime);
    const result = await run({
      cwd,
      io,
      reporter: args.reporter,
      ...(args.grep === undefined ? {} : { grep: args.grep }),
      ...(args.configPath === undefined ? {} : { configPath: args.configPath }),
    });
    return result.exitCode;
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    io.writeError(`${message}\n`);
    return error instanceof InvalidCliArgsError ? 2 : 1;
  }
};
