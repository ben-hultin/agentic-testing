import { NoScriptedResponseError } from "./errors";
import { normalizeProviderPath } from "./route.util";
import { encodeScriptedSse } from "./sse.util";
import type { ParsedProxyRequest, ProxyContext, ProxyResult, ProxyRoute, ScriptedResponse } from "./types";

const matchesRoute = (script: ScriptedResponse, route: ProxyRoute, parsed: ParsedProxyRequest): boolean => {
  if (script.path !== undefined && normalizeProviderPath(script.path) !== route.path) {
    return false;
  }
  return script.match === undefined || parsed.rawBody.includes(script.match);
};

const takeScript = (ctx: ProxyContext, route: ProxyRoute, parsed: ParsedProxyRequest): ScriptedResponse => {
  const index = ctx.scripts.findIndex((script) => matchesRoute(script, route, parsed));
  if (index === -1) {
    throw new NoScriptedResponseError(ctx.sessionId);
  }
  const [script] = ctx.scripts.splice(index, 1);
  if (script === undefined) {
    throw new NoScriptedResponseError(ctx.sessionId);
  }
  return script;
};

export const handleScripted = (
  ctx: ProxyContext,
  route: ProxyRoute,
  parsed: ParsedProxyRequest,
): ProxyResult => {
  const script = takeScript(ctx, route, parsed);
  const json = { ...script.body };
  if (typeof json.model !== "string") {
    json.model = parsed.model;
  }
  const status = script.status ?? 200;
  const stream = script.stream === true || (parsed.stream && status < 400);
  const text = stream ? encodeScriptedSse(route, json) : JSON.stringify(json);
  return {
    status,
    stream,
    json,
    text,
    contentType: stream ? "text/event-stream" : "application/json",
  };
};
