import { createSeededRng } from "@ae2e/core";
import { assertFaultSpec, assertSurfaceSpec, matchesFaultFilters } from "./spec.util";
import type {
  FaultCallContext,
  FaultInjectSpec,
  FaultInjector,
  FaultSurface,
  ModelFaultInjectSpec,
  ResolvedFault,
  StoredFault,
  ToolFaultInjectSpec,
} from "./types";

const freezeSpec = (spec: FaultInjectSpec): FaultInjectSpec => {
  return Object.freeze({ ...spec });
};

const shouldApply = (
  stored: StoredFault,
  count: number,
  draw: () => number,
): boolean => {
  if (stored.spec.nth !== undefined && count !== stored.spec.nth) {
    return false;
  }
  return stored.spec.probability === undefined || draw() < stored.spec.probability;
};

export const createFaultInjector = (seed: number): FaultInjector => {
  const rng = createSeededRng(seed);
  const stored: StoredFault[] = [];
  const counts: number[] = [];

  const inject = (surface: FaultSurface, spec: ModelFaultInjectSpec | ToolFaultInjectSpec): void => {
    assertFaultSpec(spec);
    assertSurfaceSpec(surface, spec);
    stored.push(Object.freeze({ surface, spec: freezeSpec(spec) }));
    counts.push(0);
  };

  const resolve = (ctx: FaultCallContext): ResolvedFault | undefined => {
    let chosen: ResolvedFault | undefined;
    for (const [index, item] of stored.entries()) {
      if (!matchesFaultFilters(item, ctx)) {
        continue;
      }
      counts[index] = (counts[index] ?? 0) + 1;
      if (chosen !== undefined || !shouldApply(item, counts[index] ?? 0, rng.next)) {
        continue;
      }
      chosen = Object.freeze({ kind: item.spec.fault, surface: item.surface, spec: item.spec }) as ResolvedFault;
    }
    return chosen;
  };

  return Object.freeze({ inject, resolve });
};
