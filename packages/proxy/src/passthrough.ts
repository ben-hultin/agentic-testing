import { parseJsonObjectOrEmpty } from "./http-body.util";
import { joinUpstreamUrl } from "./route.util";
import { isEventStreamResponse } from "./sse.util";
import { collectStreamText, iterateFetchBody } from "./stream-body.util";
import type { ParsedProxyRequest, ProxyContext, ProxyResult, ProxyRoute } from "./types";

export const handlePassthrough = async (
  ctx: ProxyContext,
  route: ProxyRoute,
  parsed: ParsedProxyRequest,
): Promise<ProxyResult> => {
  const url = joinUpstreamUrl(ctx.upstreams[route.provider], route.path);
  const response = await ctx.fetchImpl(url, {
    method: "POST",
    headers: parsed.forwardHeaders,
    body: parsed.rawBody,
  });
  const stream = isEventStreamResponse(response);
  const chunks = iterateFetchBody(response);
  if (stream) {
    return {
      status: response.status,
      stream: true,
      json: {},
      text: "",
      contentType: "text/event-stream",
      streamChunks: chunks,
    };
  }
  const text = await collectStreamText(chunks);
  return {
    status: response.status,
    stream: false,
    json: parseJsonObjectOrEmpty(text),
    text,
    contentType: response.headers.get("content-type") ?? "application/json",
  };
};
