import type { IncomingMessage } from "node:http";
import { pickForwardHeaders, parseJsonObject, readHttpBody } from "./http-body.util";
import { isStreamRequested, readModelName } from "./route.util";
import type { ParsedProxyRequest } from "./types";

export const parseIncomingRequest = async (req: IncomingMessage): Promise<ParsedProxyRequest> => {
  const rawBody = await readHttpBody(req);
  const json = parseJsonObject(rawBody);
  return {
    method: req.method ?? "GET",
    urlPath: req.url ?? "/",
    rawBody,
    json,
    stream: isStreamRequested(json),
    model: readModelName(json),
    forwardHeaders: pickForwardHeaders(req),
  };
};
