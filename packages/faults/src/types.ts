export const FAULT_KINDS = Object.freeze([
  "timeout",
  "hang",
  "rate_limit",
  "server_error",
  "malformed",
] as const);

export type FaultKind = (typeof FAULT_KINDS)[number];

export type FaultSurface = "model" | "tool";

export type FaultProvider = "openai" | "anthropic";

export type FaultMalformation = "invalid_json" | "truncated_stream" | "missing_fields";

type SharedTarget = {
  readonly nth?: number | undefined;
  readonly probability?: number | undefined;
};

type ModelTarget = SharedTarget & {
  readonly provider?: FaultProvider | undefined;
  readonly tool?: never;
};

type ToolTarget = SharedTarget & {
  readonly tool?: string | undefined;
  readonly provider?: never;
};

type KindFields =
  | { readonly fault: "timeout"; readonly delayMs?: number | undefined }
  | { readonly fault: "hang"; readonly delayMs?: number | undefined }
  | { readonly fault: "rate_limit"; readonly status?: number | undefined; readonly retryAfterSec?: number | undefined }
  | { readonly fault: "server_error"; readonly status?: number | undefined }
  | { readonly fault: "malformed"; readonly malformation?: FaultMalformation | undefined };

export type ModelFaultInjectSpec = KindFields & ModelTarget;

export type ToolFaultInjectSpec = KindFields & ToolTarget;

export type FaultInjectSpec = ModelFaultInjectSpec | ToolFaultInjectSpec;

export type TimeoutFaultSpec = Extract<ModelFaultInjectSpec, { fault: "timeout" }>;
export type HangFaultSpec = Extract<ModelFaultInjectSpec, { fault: "hang" }>;
export type RateLimitFaultSpec = Extract<ModelFaultInjectSpec, { fault: "rate_limit" }>;
export type ServerErrorFaultSpec = Extract<ModelFaultInjectSpec, { fault: "server_error" }>;
export type MalformedFaultSpec = Extract<ModelFaultInjectSpec, { fault: "malformed" }>;

export type FaultCallContext =
  | { readonly surface: "model"; readonly provider?: FaultProvider; readonly tool?: never }
  | { readonly surface: "tool"; readonly tool?: string; readonly provider?: never };

export type StoredFault = {
  readonly surface: FaultSurface;
  readonly spec: FaultInjectSpec;
};

export type ResolvedFault = {
  [Kind in FaultKind]: {
    readonly kind: Kind;
    readonly surface: FaultSurface;
    readonly spec: Extract<FaultInjectSpec, { fault: Kind }>;
  };
}[FaultKind];

export type FaultInjector = {
  inject: {
    (surface: "model", spec: ModelFaultInjectSpec): void;
    (surface: "tool", spec: ToolFaultInjectSpec): void;
  };
  resolve: (ctx: FaultCallContext) => ResolvedFault | undefined;
};
