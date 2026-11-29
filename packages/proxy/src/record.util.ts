import type { ParsedProxyRequest, ProxyResult, ProxyRoute } from "./types";
import { cloneJsonValue, redactSecretHeaders, redactTextSecrets } from "./redact.util";

export const requestTracePayload = (
  sessionId: string,
  route: ProxyRoute,
  parsed: ParsedProxyRequest,
): Record<string, unknown> => {
  return {
    sessionId,
    provider: route.provider,
    path: route.path,
    model: parsed.model,
    stream: parsed.stream,
    body: cloneJsonValue(parsed.json),
    headers: redactSecretHeaders(parsed.forwardHeaders),
  };
};

export const responseTracePayload = (
  sessionId: string,
  route: ProxyRoute,
  parsed: ParsedProxyRequest,
  result: ProxyResult,
  durationMs: number,
): Record<string, unknown> => {
  return {
    sessionId,
    provider: route.provider,
    path: route.path,
    model: parsed.model,
    stream: result.stream,
    status: result.status,
    durationMs,
    body: result.stream ? redactTextSecrets(result.text) : cloneJsonValue(result.json),
  };
};
