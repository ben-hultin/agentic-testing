import type { ServerResponse } from "node:http";
import { parseJsonObjectOrEmpty } from "./http-body.util";
import type { ProxyResult } from "./types";

export const statusForError = (error: unknown): number => {
  if (error instanceof Error && error.name === "UnknownProxyRouteError") {
    return 404;
  }
  if (error instanceof Error && error.name === "NoScriptedResponseError") {
    return 409;
  }
  if (error instanceof Error && error.name === "InvalidProxyRequestError") {
    return 400;
  }
  return 500;
};

const sseFrames = (text: string): string[] => {
  if (!text.includes("\n\n")) {
    return [text];
  }
  const frames = text.split("\n\n").filter((frame) => frame !== "");
  return frames.length === 0 ? [text] : frames.map((frame) => `${frame}\n\n`);
};

const writeHead = (res: ServerResponse, result: ProxyResult): void => {
  res.writeHead(result.status, {
    "content-type": result.contentType,
    "cache-control": result.stream ? "no-cache" : "no-store",
    ...result.headers,
  });
};

const writeBufferedStream = (res: ServerResponse, text: string): void => {
  for (const frame of sseFrames(text)) {
    res.write(frame);
  }
  res.end();
};

const writeLiveStream = async (
  res: ServerResponse,
  result: ProxyResult,
  chunks: AsyncIterable<string>,
): Promise<ProxyResult> => {
  let text = "";
  for await (const chunk of chunks) {
    text += chunk;
    res.write(chunk);
  }
  res.end();
  return {
    status: result.status,
    stream: result.stream,
    json: parseJsonObjectOrEmpty(text),
    text,
    contentType: result.contentType,
  };
};

export const writeProxyResult = async (res: ServerResponse, result: ProxyResult): Promise<ProxyResult> => {
  writeHead(res, result);
  if (result.streamChunks !== undefined) {
    return writeLiveStream(res, result, result.streamChunks);
  }
  if (!result.stream) {
    res.end(result.text);
    return result;
  }
  writeBufferedStream(res, result.text);
  return result;
};

export const writeProxyError = (res: ServerResponse, error: unknown): void => {
  const status = statusForError(error);
  const message = error instanceof Error ? error.message : "proxy error";
  const name = error instanceof Error ? error.name : "Error";
  const body = { error: { message, type: "ae2e_proxy_error", name } };
  void writeProxyResult(res, {
    status,
    stream: false,
    json: body,
    text: JSON.stringify(body),
    contentType: "application/json",
  });
};
