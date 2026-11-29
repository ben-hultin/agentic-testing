import type { ToolSink } from "@ae2e/proxy";
import { InvalidDefineToolError } from "./errors";

export type ToolHandler<TArgs, TResult> = (args: TArgs) => Promise<TResult> | TResult;

export type DefineToolOptions<TArgs, TResult> = {
  readonly name: string;
  readonly run: ToolHandler<TArgs, TResult>;
  readonly mock?: TResult;
  readonly mockFn?: ToolHandler<TArgs, TResult>;
};

export type DefinedTool<TArgs, TResult> = {
  readonly name: string;
  call: (args: TArgs, sink: ToolSink) => Promise<TResult>;
};

const readKey = (args: unknown): string | undefined => {
  if (typeof args !== "object" || args === null || Array.isArray(args)) {
    return undefined;
  }
  const key = (args as { idempotencyKey?: unknown }).idempotencyKey;
  return typeof key === "string" && key.trim() !== "" ? key : undefined;
};

const resolveResult = async <TArgs, TResult>(
  options: DefineToolOptions<TArgs, TResult>,
  args: TArgs,
): Promise<TResult> => {
  if (options.mockFn !== undefined) {
    return options.mockFn(args);
  }
  if (options.mock !== undefined) {
    return options.mock;
  }
  return options.run(args);
};

export const defineTool = <TArgs, TResult>(
  options: DefineToolOptions<TArgs, TResult>,
): DefinedTool<TArgs, TResult> => {
  if (typeof options.name !== "string" || options.name.trim() === "") {
    throw new InvalidDefineToolError("defineTool requires a non-empty name");
  }
  if (typeof options.run !== "function") {
    throw new InvalidDefineToolError("defineTool requires a run function");
  }
  return {
    name: options.name,
    call: async (args: TArgs, sink: ToolSink): Promise<TResult> => {
      const key = readKey(args);
      const started = Date.now();
      const result = await resolveResult(options, args);
      if (key === undefined) {
        sink.recordToolResult(options.name, args, result, Date.now() - started);
      } else {
        sink.recordToolResult(options.name, args, result, Date.now() - started, key);
      }
      return result;
    },
  };
};
