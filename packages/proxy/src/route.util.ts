import type { ProxyRoute, RouteKind } from "./types";

const PATH_ALIASES: Record<string, string> = {
  "/chat/completions": "/v1/chat/completions",
  "/responses": "/v1/responses",
  "/messages": "/v1/messages",
};

const ROUTES: Record<string, ProxyRoute> = {
  "/v1/chat/completions": { provider: "openai", kind: "chat.completions", path: "/v1/chat/completions" },
  "/v1/responses": { provider: "openai", kind: "responses", path: "/v1/responses" },
  "/v1/messages": { provider: "anthropic", kind: "messages", path: "/v1/messages" },
};

const stripQuery = (urlPath: string): string => {
  const q = urlPath.indexOf("?");
  return q === -1 ? urlPath : urlPath.slice(0, q);
};

export const normalizeProviderPath = (urlPath: string): string => {
  const path = stripQuery(urlPath);
  return PATH_ALIASES[path] ?? path;
};

export const matchRoute = (method: string, urlPath: string): ProxyRoute | undefined => {
  if (method !== "POST") {
    return undefined;
  }
  return ROUTES[normalizeProviderPath(urlPath)];
};

export const joinUpstreamUrl = (origin: string, path: string): string => {
  const trimmed = origin.replace(/\/+$/, "").replace(/\/v1$/i, "");
  return `${trimmed}${path}`;
};

export const readModelName = (body: Record<string, unknown>): string => {
  return typeof body.model === "string" && body.model.trim() !== "" ? body.model : "unknown";
};

export const isStreamRequested = (body: Record<string, unknown>): boolean => {
  return body.stream === true;
};

export type { RouteKind };
