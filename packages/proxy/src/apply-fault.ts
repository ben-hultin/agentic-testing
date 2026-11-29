import type { FaultCallContext, FaultProvider, ResolvedFault } from "@ae2e/faults";
import { resultForModelFault, resultForToolFault, waitFaultDelay } from "./apply-fault.util";
import { recordInjectedFault } from "./record";
import type { ProxyContext, ProxyResult } from "./types";

export type FaultOutcome =
  | { readonly kind: "none" }
  | { readonly kind: "hang" }
  | { readonly kind: "result"; readonly result: ProxyResult };

const toOutcome = (resolved: ResolvedFault, result: ProxyResult): FaultOutcome => {
  if (resolved.kind === "hang") {
    return { kind: "hang" };
  }
  return { kind: "result", result };
};

export const takeInjectedFault = async (
  ctx: ProxyContext,
  call: FaultCallContext,
): Promise<ResolvedFault | undefined> => {
  const resolved = ctx.faults.resolve(call);
  if (resolved === undefined) {
    return undefined;
  }
  recordInjectedFault(ctx, resolved, call.tool, call.provider);
  await waitFaultDelay(resolved);
  return resolved;
};

export const modelFaultOutcome = (
  resolved: ResolvedFault | undefined,
  provider?: FaultProvider,
): FaultOutcome => {
  if (resolved === undefined) {
    return { kind: "none" };
  }
  return toOutcome(resolved, resultForModelFault(resolved, provider));
};

export const toolFaultOutcome = (
  resolved: ResolvedFault | undefined,
  id: string | number | null,
): FaultOutcome => {
  if (resolved === undefined) {
    return { kind: "none" };
  }
  return toOutcome(resolved, resultForToolFault(resolved, id));
};
