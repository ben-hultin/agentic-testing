import { InvalidCliArgsError } from "./errors";
import type { CliArgs, ReporterName } from "./types";

const isReporter = (value: string): value is ReporterName => {
  return value === "spec" || value === "json" || value === "junit";
};

const readFlag = (args: string[], index: number, flag: string): { value: string; next: number } => {
  const value = args[index + 1];
  if (value === undefined || value.startsWith("--")) {
    throw new InvalidCliArgsError(`${flag} requires a value`);
  }
  return { value, next: index + 2 };
};

export const parseCliArgs = (argv: string[]): CliArgs => {
  const args = argv[0] === "run" || argv[0] === "help" ? argv : ["run", ...argv];
  const command = args[0] === "help" ? "help" : args[0] === "run" ? "run" : undefined;
  if (command === undefined) {
    throw new InvalidCliArgsError(`unknown command: ${args[0] ?? ""}`);
  }
  let grep: string | undefined;
  let reporter: ReporterName = "spec";
  let configPath: string | undefined;
  let i = 1;
  while (i < args.length) {
    const flag = args[i];
    if (flag === "--grep") {
      const read = readFlag(args, i, "--grep");
      grep = read.value;
      i = read.next;
      continue;
    }
    if (flag === "--reporter") {
      const read = readFlag(args, i, "--reporter");
      if (!isReporter(read.value)) {
        throw new InvalidCliArgsError("reporter must be spec, json, or junit");
      }
      reporter = read.value;
      i = read.next;
      continue;
    }
    if (flag === "--config") {
      const read = readFlag(args, i, "--config");
      configPath = read.value;
      i = read.next;
      continue;
    }
    throw new InvalidCliArgsError(`unknown argument: ${flag ?? ""}`);
  }
  return {
    command,
    reporter,
    ...(grep === undefined ? {} : { grep }),
    ...(configPath === undefined ? {} : { configPath }),
  };
};
