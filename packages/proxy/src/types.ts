import type { Trace } from "@ae2e/core";
import type { FaultInjector, ModelFaultInjectSpec, ToolFaultInjectSpec } from "@ae2e/faults";
import type { FetchLike } from "../services/upstream";
import type { HangRegistry } from "./hang.util";
import type { JsonRpcRequest } from "./mcp-jsonrpc.util";

export type ModelFaultSink = {
  inject: (spec: ModelFaultInjectSpec) => void;
};

export type ProxyMode = "passthrough" | "scripted";

export type ProviderName = "openai" | "anthropic";

export type RouteKind = "chat.completions" | "responses" | "messages";

export type {
  FetchHeadersLike,
  FetchLike,
  FetchRequestInitLike,
  FetchResponseLike,
} from "../services/upstream";

export type ScriptedResponse = {
  readonly status?: number;
  readonly body: Readonly<Record<string, unknown>>;
  readonly stream?: boolean;
  /** Exact route or alias, e.g. `/v1/chat/completions` or `/chat/completions`. */
  readonly path?: string;
  /** Substring that must appear in the raw JSON body for this script to match. */
  readonly match?: string;
};

export type MockTool = {
  readonly name: string;
  readonly result: unknown;
};

export type McpHttpServer = {
  readonly kind: "http";
  readonly url: string;
};

export type McpStdioServerOptions = {
  readonly kind: "stdio";
  readonly command: readonly string[];
  readonly cwd?: string;
};

export type McpStdioServer = McpStdioServerOptions;

export type McpServerOptions = McpStdioServerOptions | McpHttpServer;

export type McpProxyOptions = {
  readonly mocks?: readonly MockTool[];
  readonly server?: McpServerOptions;
};

export type McpTransport = {
  send: (request: JsonRpcRequest) => Promise<Record<string, unknown>>;
  close: () => void;
};

export type StartProxyOptions = {
  readonly mode: ProxyMode;
  readonly sessionId: string;
  readonly host?: string;
  readonly port?: number;
  readonly seed?: number;
  readonly scripts?: readonly ScriptedResponse[];
  readonly openaiUpstream?: string;
  readonly anthropicUpstream?: string;
  readonly fetchImpl?: FetchLike;
  readonly mcp?: McpProxyOptions;
  readonly loopThreshold?: number;
};

export type ToolSink = {
  recordToolRequest: (name: string, args: unknown, idempotencyKey?: string) => void;
  recordToolResult: (
    name: string,
    args: unknown,
    result: unknown,
    durationMs: number,
    idempotencyKey?: string,
  ) => void;
};

export type ProxyToolSink = ToolSink & {
  inject: (spec: ToolFaultInjectSpec) => void;
};

export type ProxyHandle = {
  readonly url: string;
  readonly openaiBaseUrl: string;
  readonly anthropicBaseUrl: string;
  readonly mcpUrl: string;
  readonly port: number;
  readonly host: string;
  readonly sessionId: string;
  readonly mode: ProxyMode;
  getTrace: () => Trace;
  readonly tools: ProxyToolSink;
  readonly model: ModelFaultSink;
  close: () => Promise<void>;
};

export type ProxyRoute = {
  readonly provider: ProviderName;
  readonly kind: RouteKind;
  readonly path: string;
};

export type ParsedProxyRequest = {
  readonly method: string;
  readonly urlPath: string;
  readonly rawBody: string;
  readonly json: Record<string, unknown>;
  readonly stream: boolean;
  readonly model: string;
  readonly forwardHeaders: Record<string, string>;
};

export type ProxyResult = {
  readonly status: number;
  readonly stream: boolean;
  readonly json: Record<string, unknown>;
  readonly text: string;
  readonly contentType: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly streamChunks?: AsyncIterable<string>;
};

export type ProxyContext = {
  readonly mode: ProxyMode;
  readonly sessionId: string;
  scripts: ScriptedResponse[];
  trace: Trace;
  readonly fetchImpl: FetchLike;
  readonly upstreams: Readonly<Record<ProviderName, string>>;
  readonly mcpMocks: readonly MockTool[];
  readonly mcpHasUpstream: boolean;
  mcpTransport: McpTransport;
  readonly faults: FaultInjector;
  readonly hanging: HangRegistry;
  readonly loopThreshold: number;
  loopStopped: boolean;
  loopMessage?: string;
  loopTool?: string;
  loopCount?: number;
  readonly inflightCalls: Map<string, number>;
};
