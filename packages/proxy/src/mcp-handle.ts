import { takeInjectedFault, toolFaultOutcome } from "./apply-fault";
import { InvalidProxyRequestError } from "./errors";
import { jsonRpcError, parseJsonRpcRequest, readToolCall } from "./mcp-jsonrpc.util";
import type { JsonRpcRequest } from "./mcp-jsonrpc.util";
import { findMockTool, scriptedToolCall } from "./mcp-scripted";
import { beginToolCall } from "./loop.util";
import { recordFault, recordLoopFault } from "./record";
import { recordToolResult } from "./record-tools";
import type { ParsedProxyRequest, ProxyContext, ProxyResult } from "./types";

export type McpHandleResult = {
  readonly hang: boolean;
  readonly result: ProxyResult;
};

const callKey = (args: Record<string, unknown>): string | undefined => {
  const key = args.idempotencyKey;
  return typeof key === "string" && key.trim() !== "" ? key : undefined;
};

const asProxyResult = (body: Record<string, unknown>): ProxyResult => {
  return {
    status: 200,
    stream: false,
    json: body,
    text: JSON.stringify(body),
    contentType: "application/json",
  };
};

const emptyResult = (): ProxyResult => asProxyResult({});

const recordCallOutcome = (
  ctx: ProxyContext,
  request: JsonRpcRequest,
  body: Record<string, unknown>,
  started: number,
): void => {
  const call = readToolCall(request.params);
  if (body.error !== undefined) {
    recordFault(ctx, new Error(String((body.error as { message?: unknown }).message ?? "MCP tool error")), {
      urlPath: "/mcp",
      model: call.name,
    });
    return;
  }
  recordToolResult(ctx, call.name, call.args, body.result ?? null, Date.now() - started, callKey(call.args));
};

const dispatchToolCall = async (
  ctx: ProxyContext,
  request: JsonRpcRequest,
): Promise<Record<string, unknown>> => {
  const call = readToolCall(request.params);
  const mock = findMockTool(ctx.mcpMocks, call.name);
  const started = Date.now();
  if (mock !== undefined) {
    recordToolResult(ctx, call.name, call.args, mock.result, Date.now() - started, callKey(call.args));
    return scriptedToolCall(request, mock);
  }
  if (!ctx.mcpHasUpstream) {
    throw new InvalidProxyRequestError(`Unknown MCP tool: ${call.name}`);
  }
  const body = await ctx.mcpTransport.send(request);
  recordCallOutcome(ctx, request, body, started);
  return body;
};

const applyToolFault = async (
  ctx: ProxyContext,
  request: JsonRpcRequest,
): Promise<McpHandleResult | undefined> => {
  const call = readToolCall(request.params);
  const outcome = toolFaultOutcome(await takeInjectedFault(ctx, { surface: "tool", tool: call.name }), request.id);
  if (outcome.kind === "none") {
    return undefined;
  }
  if (outcome.kind === "hang") {
    return { hang: true, result: emptyResult() };
  }
  return { hang: false, result: outcome.result };
};

export const handleMcpRequest = async (
  ctx: ProxyContext,
  parsed: ParsedProxyRequest,
): Promise<McpHandleResult> => {
  if (parsed.method !== "POST") {
    throw new InvalidProxyRequestError("MCP Streamable HTTP accepts POST only");
  }
  const request = parseJsonRpcRequest(parsed.json);
  try {
    if (request.method !== "tools/call") {
      return { hang: false, result: asProxyResult(await ctx.mcpTransport.send(request)) };
    }
    const call = readToolCall(request.params);
    const blocked = beginToolCall(ctx, call.name, call.args);
    if (blocked !== undefined) {
      recordLoopFault(ctx, blocked, ctx.loopTool ?? call.name);
      return { hang: false, result: asProxyResult(jsonRpcError(request.id, blocked)) };
    }
    const faulted = await applyToolFault(ctx, request);
    if (faulted !== undefined) {
      return faulted;
    }
    return { hang: false, result: asProxyResult(await dispatchToolCall(ctx, request)) };
  } catch (error) {
    const message = error instanceof Error ? error.message : "MCP error";
    recordFault(ctx, error instanceof Error ? error : new Error(message), {
      urlPath: "/mcp",
      model: request.method,
    });
    return { hang: false, result: asProxyResult(jsonRpcError(request.id, message)) };
  }
};
