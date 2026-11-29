import { createServer, type Server } from "node:http";
import { handleProxyRequest } from "./handle-request";
import { closeHttpServer, listenHttpServer } from "./http-server.util";
import { recordToolRequest, recordToolResult } from "./record-tools";
import { assertProxyOptions, createProxyContext } from "./start-proxy.util";
import type { ModelFaultInjectSpec, ToolFaultInjectSpec } from "@ae2e/faults";
import type { ProxyContext, ProxyHandle, StartProxyOptions } from "./types";

const bindHandle = (ctx: ProxyContext, httpServer: Server, url: string, port: number, host: string): ProxyHandle => {
  let closed = false;
  const close = async (): Promise<void> => {
    if (closed) {
      return;
    }
    closed = true;
    ctx.hanging.release();
    ctx.mcpTransport.close();
    await closeHttpServer(httpServer);
  };
  return {
    url,
    openaiBaseUrl: `${url}/v1`,
    anthropicBaseUrl: url,
    mcpUrl: `${url}/mcp`,
    port,
    host,
    sessionId: ctx.sessionId,
    mode: ctx.mode,
    getTrace: () => ctx.trace,
    model: {
      inject: (spec: ModelFaultInjectSpec): void => {
        ctx.faults.inject("model", spec);
      },
    },
    tools: {
      recordToolRequest: (name, args, idempotencyKey) => {
        recordToolRequest(ctx, name, args, idempotencyKey);
      },
      recordToolResult: (name, args, result, durationMs, idempotencyKey) => {
        recordToolResult(ctx, name, args, result, durationMs, idempotencyKey);
      },
      inject: (spec: ToolFaultInjectSpec): void => {
        ctx.faults.inject("tool", spec);
      },
    },
    close,
  };
};

export const startProxy = async (options: StartProxyOptions): Promise<ProxyHandle> => {
  assertProxyOptions(options);
  const ctx = createProxyContext(options);
  const host = options.host ?? "127.0.0.1";
  const httpServer = createServer((req, res) => {
    void handleProxyRequest(ctx, req, res);
  });
  try {
    const bound = await listenHttpServer(httpServer, host, options.port ?? 0);
    return bindHandle(ctx, httpServer, bound.url, bound.port, host);
  } catch (error) {
    ctx.mcpTransport.close();
    await closeHttpServer(httpServer);
    throw error;
  }
};
