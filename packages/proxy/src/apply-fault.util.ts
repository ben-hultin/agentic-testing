import type { FaultProvider, ResolvedFault } from "@ae2e/faults";
import type { ProxyResult } from "./types";

const jsonResult = (
  status: number,
  json: Record<string, unknown>,
  headers?: Readonly<Record<string, string>>,
): ProxyResult => {
  return {
    status,
    stream: false,
    json,
    text: JSON.stringify(json),
    contentType: "application/json",
    ...(headers === undefined ? {} : { headers }),
  };
};

export const waitFaultDelay = async (resolved: ResolvedFault): Promise<void> => {
  const delayMs = "delayMs" in resolved.spec ? (resolved.spec.delayMs ?? 0) : 0;
  if (delayMs > 0) {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, delayMs);
    });
  }
};

export const httpStatusForFault = (resolved: ResolvedFault): number => {
  if ("status" in resolved.spec && resolved.spec.status !== undefined) {
    return resolved.spec.status;
  }
  if (resolved.kind === "rate_limit") {
    return 429;
  }
  if (resolved.kind === "timeout") {
    return 504;
  }
  return 500;
};

const openaiError = (resolved: ResolvedFault): Record<string, unknown> => {
  return { error: { message: `injected ${resolved.kind}`, type: resolved.kind } };
};

const anthropicError = (resolved: ResolvedFault): Record<string, unknown> => {
  return { type: "error", error: { type: resolved.kind, message: `injected ${resolved.kind}` } };
};

const malformedModel = (provider: FaultProvider | undefined, malformation: string | undefined): ProxyResult => {
  if (malformation === "truncated_stream") {
    const text =
      provider === "anthropic"
        ? "event: content_block_delta\ndata: {\"delta\":{\"text\":\"hi\""
        : "data: {\"choices\":[{\"delta\":{\"content\":\"hi\"";
    return { status: 200, stream: true, json: {}, text, contentType: "text/event-stream" };
  }
  if (malformation === "missing_fields") {
    return jsonResult(200, {});
  }
  return { status: 200, stream: false, json: {}, text: "{", contentType: "application/json" };
};

export const resultForModelFault = (resolved: ResolvedFault, provider?: FaultProvider): ProxyResult => {
  if (resolved.spec.fault === "malformed") {
    return malformedModel(provider, resolved.spec.malformation);
  }
  const status = httpStatusForFault(resolved);
  const headers =
    resolved.spec.fault === "rate_limit"
      ? { "retry-after": String(resolved.spec.retryAfterSec ?? 1) }
      : undefined;
  const json = provider === "anthropic" ? anthropicError(resolved) : openaiError(resolved);
  return jsonResult(status, json, headers);
};

export const resultForToolFault = (
  resolved: ResolvedFault,
  id: string | number | null,
): ProxyResult => {
  if (resolved.spec.fault === "malformed" && resolved.spec.malformation === "truncated_stream") {
    return {
      status: 200,
      stream: true,
      json: {},
      text: `data: {"jsonrpc":"2.0","id":${JSON.stringify(id)},"result":{"content":[{"type":"text","text":"hi"`,
      contentType: "text/event-stream",
    };
  }
  if (resolved.spec.fault === "malformed" && resolved.spec.malformation === "missing_fields") {
    return jsonResult(200, { jsonrpc: "2.0", id });
  }
  if (resolved.spec.fault === "malformed") {
    return { status: 200, stream: false, json: {}, text: "{", contentType: "application/json" };
  }
  const status = httpStatusForFault(resolved);
  const headers =
    resolved.spec.fault === "rate_limit"
      ? { "retry-after": String(resolved.spec.retryAfterSec ?? 1) }
      : undefined;
  const json = { jsonrpc: "2.0", id, error: { code: -32000, message: `injected ${resolved.kind}` } };
  return jsonResult(status, json, headers);
};
