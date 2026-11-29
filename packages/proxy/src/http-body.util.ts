import type { IncomingMessage } from "node:http";
import { InvalidProxyRequestError } from "./errors";

const FORWARD_HEADERS = [
  "authorization",
  "content-type",
  "anthropic-version",
  "x-api-key",
  "openai-beta",
] as const;

export const readHttpBody = (req: IncomingMessage): Promise<string> => {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });
    req.on("end", () => {
      resolve(Buffer.concat(chunks).toString("utf8"));
    });
    req.on("error", reject);
  });
};

export const pickForwardHeaders = (req: IncomingMessage): Record<string, string> => {
  const headers: Record<string, string> = {};
  for (const name of FORWARD_HEADERS) {
    const value = req.headers[name];
    if (typeof value === "string" && value.trim() !== "") {
      headers[name] = value;
    }
  }
  return headers;
};

export const parseJsonObject = (raw: string): Record<string, unknown> => {
  if (raw.trim() === "") {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new InvalidProxyRequestError("request body must be a JSON object");
    }
    return parsed as Record<string, unknown>;
  } catch (error) {
    if (error instanceof InvalidProxyRequestError) {
      throw error;
    }
    throw new InvalidProxyRequestError("request body must be valid JSON");
  }
};

export const parseJsonObjectOrEmpty = (raw: string): Record<string, unknown> => {
  try {
    return parseJsonObject(raw);
  } catch {
    return {};
  }
};
