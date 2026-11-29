import type { IncomingMessage, ServerResponse } from "node:http";
import { modelFaultOutcome, takeInjectedFault, type FaultOutcome } from "./apply-fault";
import { UnknownProxyRouteError } from "./errors";
import { writeProxyError, writeProxyResult } from "./http-response.util";
import { handleMcpRequest } from "./mcp-handle";
import { isMcpPath } from "./mcp-jsonrpc.util";
import { parseIncomingRequest } from "./parse-request";
import { handlePassthrough } from "./passthrough";
import { isLoopBlocked, loopStopMessage } from "./loop.util";
import { recordExchange, recordFault } from "./record";
import { recordRequestedTools } from "./record-tools";
import { matchRoute } from "./route.util";
import { handleScripted } from "./scripted";
import type { ParsedProxyRequest, ProxyContext, ProxyResult, ProxyRoute } from "./types";

const dispatch = async (
  ctx: ProxyContext,
  parsed: ParsedProxyRequest,
): Promise<{ route: ProxyRoute; result: ProxyResult }> => {
  const route = matchRoute(parsed.method, parsed.urlPath);
  if (route === undefined) {
    throw new UnknownProxyRouteError(parsed.method, parsed.urlPath);
  }
  const result =
    ctx.mode === "scripted"
      ? handleScripted(ctx, route, parsed)
      : await handlePassthrough(ctx, route, parsed);
  return { route, result };
};

const writeFaultOutcome = async (
  ctx: ProxyContext,
  res: ServerResponse,
  outcome: FaultOutcome,
): Promise<boolean> => {
  if (outcome.kind === "none") {
    return false;
  }
  if (outcome.kind === "hang") {
    ctx.hanging.add(res);
    return true;
  }
  await writeProxyResult(res, outcome.result);
  return true;
};

const writeModelResult = async (
  ctx: ProxyContext,
  parsed: ParsedProxyRequest,
  res: ServerResponse,
): Promise<void> => {
  const startedAt = Date.now();
  const route = matchRoute(parsed.method, parsed.urlPath);
  if (route !== undefined) {
    const resolved = await takeInjectedFault(ctx, { surface: "model", provider: route.provider });
    const outcome = modelFaultOutcome(resolved, route.provider);
    if (outcome.kind === "result") {
      await writeProxyResult(res, outcome.result);
      return;
    }
    if (await writeFaultOutcome(ctx, res, outcome)) {
      return;
    }
  }
  const dispatched = await dispatch(ctx, parsed);
  const written = await writeProxyResult(res, dispatched.result);
  recordExchange(ctx, dispatched.route, parsed, written, Date.now() - startedAt);
  recordRequestedTools(ctx, written);
};

export const handleProxyRequest = async (
  ctx: ProxyContext,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> => {
  let parsed: ParsedProxyRequest | undefined;
  try {
    parsed = await parseIncomingRequest(req);
    if (isMcpPath(parsed.urlPath)) {
      const mcp = await handleMcpRequest(ctx, parsed);
      if (mcp.hang) {
        ctx.hanging.add(res);
        return;
      }
      await writeProxyResult(res, mcp.result);
      return;
    }
    if (isLoopBlocked(ctx)) {
      const message = loopStopMessage(ctx);
      await writeProxyResult(res, {
        status: 429,
        stream: false,
        json: { error: { message } },
        text: JSON.stringify({ error: { message } }),
        contentType: "application/json",
      });
      return;
    }
    await writeModelResult(ctx, parsed, res);
  } catch (error) {
    recordFault(ctx, error, parsed);
    if (!res.headersSent) {
      writeProxyError(res, error);
      return;
    }
    if (!res.writableEnded) {
      res.end();
    }
  }
};
