import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { encodeMcpFrame, spawnStdioServer, type StdioCommand } from "./mcp-stdio-framing";
import {
  STDIO_TIMEOUT_MS,
  appendStdioBuffer,
  asError,
  findResponseById,
  isJsonRpcNotification,
  restoreJsonRpcId,
  stdioTimeoutError,
} from "./mcp-stdio-client.util";

export type JsonRpcLike = {
  readonly id: string | number | null;
  readonly method: string;
  readonly jsonrpc: "2.0";
  readonly params: Record<string, unknown>;
};

export type StdioMcpClient = {
  send: (request: JsonRpcLike) => Promise<Record<string, unknown>>;
  close: () => void;
};

type Pending = {
  resolve: (value: Record<string, unknown>) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
  originalId: string | number | null;
};

const attachReader = (child: ChildProcessWithoutNullStreams, pending: Map<number, Pending>): void => {
  let buffer: Buffer = Buffer.alloc(0);
  const failAll = (error: Error): void => {
    for (const waiter of pending.values()) {
      clearTimeout(waiter.timer);
      waiter.reject(error);
    }
    pending.clear();
  };
  child.stderr.on("data", () => undefined);
  child.stdout.on("data", (chunk: Buffer) => {
    try {
      const extracted = appendStdioBuffer(buffer, chunk);
      buffer = extracted.rest;
      for (const message of extracted.messages) {
        const rawId =
          typeof message === "object" && message !== null && "id" in message
            ? (message as { id: unknown }).id
            : undefined;
        const id = typeof rawId === "number" ? rawId : undefined;
        const waiter = id === undefined ? undefined : pending.get(id);
        if (waiter !== undefined && id !== undefined) {
          pending.delete(id);
          clearTimeout(waiter.timer);
          const body = findResponseById([message], id) ?? (message as Record<string, unknown>);
          waiter.resolve(restoreJsonRpcId(body, waiter.originalId));
        }
      }
    } catch (error) {
      failAll(asError(error));
    }
  });
  child.once("exit", () => {
    failAll(new Error("stdio MCP server exited"));
  });
  child.once("error", (error: Error) => {
    failAll(error);
  });
};

const enqueueStdioRequest = (
  child: ChildProcessWithoutNullStreams,
  pending: Map<number, Pending>,
  request: JsonRpcLike,
  wireId: number,
): Promise<Record<string, unknown>> => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(wireId);
      reject(stdioTimeoutError());
    }, STDIO_TIMEOUT_MS);
    pending.set(wireId, { resolve, reject, timer, originalId: request.id });
    child.stdin.write(encodeMcpFrame({ ...request, id: wireId }));
  });
};

export const createStdioMcpClient = (stdio: StdioCommand): StdioMcpClient => {
  const child = spawnStdioServer(stdio);
  const pending = new Map<number, Pending>();
  let nextId = 0;
  attachReader(child, pending);
  return {
    send: async (request: JsonRpcLike): Promise<Record<string, unknown>> => {
      if (isJsonRpcNotification(request)) {
        child.stdin.write(encodeMcpFrame(request));
        return {};
      }
      nextId += 1;
      return enqueueStdioRequest(child, pending, request, nextId);
    },
    close: (): void => {
      child.kill();
    },
  };
};
