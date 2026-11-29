import { InvalidFaultSpecError } from "./errors";
import { FAULT_KINDS } from "./types";
import type {
  FaultCallContext,
  FaultInjectSpec,
  FaultKind,
  FaultMalformation,
  FaultSurface,
  StoredFault,
} from "./types";

const MALFORMATIONS: readonly FaultMalformation[] = ["invalid_json", "truncated_stream", "missing_fields"];

const isFaultKind = (value: unknown): value is FaultKind => {
  return typeof value === "string" && (FAULT_KINDS as readonly string[]).includes(value);
};

const assertOptionalNth = (nth: number | undefined): void => {
  if (nth !== undefined && (!Number.isInteger(nth) || nth < 1)) {
    throw new InvalidFaultSpecError("nth must be an integer >= 1");
  }
};

const assertOptionalProbability = (probability: number | undefined): void => {
  if (probability !== undefined && !(probability >= 0 && probability <= 1)) {
    throw new InvalidFaultSpecError("probability must be between 0 and 1 inclusive");
  }
};

const assertHttpStatus = (status: number | undefined): void => {
  if (status !== undefined && (!Number.isInteger(status) || status < 100 || status > 599)) {
    throw new InvalidFaultSpecError("status must be an HTTP status from 100 to 599");
  }
};

export const assertFaultSpec = (spec: FaultInjectSpec): void => {
  if (!isFaultKind(spec.fault)) {
    throw new InvalidFaultSpecError("fault must be a known MVP fault kind");
  }
  assertOptionalNth(spec.nth);
  assertOptionalProbability(spec.probability);
  if (spec.tool !== undefined && spec.tool.trim() === "") {
    throw new InvalidFaultSpecError("tool must be a non-empty string when set");
  }
  if ("delayMs" in spec && spec.delayMs !== undefined && (!Number.isFinite(spec.delayMs) || spec.delayMs < 0)) {
    throw new InvalidFaultSpecError("delayMs must be a finite number >= 0");
  }
  if (spec.provider !== undefined && spec.provider !== "openai" && spec.provider !== "anthropic") {
    throw new InvalidFaultSpecError("provider must be openai or anthropic");
  }
  assertKindFields(spec);
};

const assertKindFields = (spec: FaultInjectSpec): void => {
  if (spec.fault === "rate_limit" || spec.fault === "server_error") {
    assertHttpStatus(spec.status);
  }
  if (
    spec.fault === "rate_limit" &&
    spec.retryAfterSec !== undefined &&
    (!Number.isFinite(spec.retryAfterSec) || spec.retryAfterSec < 0)
  ) {
    throw new InvalidFaultSpecError("retryAfterSec must be a finite number >= 0");
  }
  if (spec.fault !== "malformed") {
    return;
  }
  if (spec.malformation !== undefined && !MALFORMATIONS.includes(spec.malformation)) {
    throw new InvalidFaultSpecError("malformation must be invalid_json, truncated_stream, or missing_fields");
  }
};

export const assertSurfaceSpec = (surface: FaultSurface, spec: FaultInjectSpec): void => {
  if (surface === "model" && spec.tool !== undefined) {
    throw new InvalidFaultSpecError("model faults cannot target a tool name");
  }
  if (surface === "tool" && spec.provider !== undefined) {
    throw new InvalidFaultSpecError("tool faults cannot target a model provider");
  }
};

export const matchesFaultFilters = (stored: StoredFault, ctx: FaultCallContext): boolean => {
  if (stored.surface !== ctx.surface) {
    return false;
  }
  if (stored.spec.tool !== undefined && stored.spec.tool !== ctx.tool) {
    return false;
  }
  return stored.spec.provider === undefined || stored.spec.provider === ctx.provider;
};
