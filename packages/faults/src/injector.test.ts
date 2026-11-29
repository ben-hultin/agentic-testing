import { InvalidSeedError } from "@ae2e/core";
import { createFaultInjector, InvalidFaultSpecError } from "@ae2e/faults";

const modelCtx = { surface: "model" as const, provider: "openai" as const };
const toolCtx = { surface: "tool" as const, tool: "stripe.refunds.create" };

describe("createFaultInjector", () => {
  it("targets nth, tool, and provider and rejects invalid specs", () => {
    const injector = createFaultInjector(7);
    injector.inject("model", { fault: "rate_limit", nth: 2, provider: "openai" });
    injector.inject("tool", { fault: "server_error", tool: "stripe.refunds.create", status: 503 });
    expect(injector.resolve(modelCtx)).toBeUndefined();
    expect(injector.resolve(modelCtx)?.kind).toBe("rate_limit");
    expect(injector.resolve({ surface: "model", provider: "anthropic" })).toBeUndefined();
    expect(injector.resolve({ surface: "tool", tool: "lookup_user" })).toBeUndefined();
    expect(injector.resolve(toolCtx)?.kind).toBe("server_error");
    expect(() => createFaultInjector(7).inject("model", { fault: "rate_limit", nth: 0 })).toThrow(
      InvalidFaultSpecError,
    );
    expect(() => createFaultInjector(7).inject("model", { fault: "rate_limit", probability: 2 })).toThrow(
      InvalidFaultSpecError,
    );
    const unsafeInject = createFaultInjector(7).inject as (surface: "model", spec: object) => void;
    expect(() => unsafeInject("model", { fault: "hang", tool: " " })).toThrow(InvalidFaultSpecError);
    expect(() => createFaultInjector(7).inject("model", { fault: "rate_limit", status: 0 })).toThrow(
      InvalidFaultSpecError,
    );
    expect(() => unsafeInject("model", { fault: "hang", tool: "refund" })).toThrow(InvalidFaultSpecError);
    expect(() => createFaultInjector(-1)).toThrow(InvalidSeedError);
  });

  it("applies stacked nth faults on the same surface call stream", () => {
    const injector = createFaultInjector(3);
    injector.inject("model", { fault: "rate_limit", nth: 1 });
    injector.inject("model", { fault: "hang", nth: 2 });
    expect(injector.resolve(modelCtx)?.kind).toBe("rate_limit");
    expect(injector.resolve(modelCtx)?.kind).toBe("hang");
    const firstWins = createFaultInjector(4);
    firstWins.inject("model", { fault: "timeout", nth: 1, delayMs: 0 });
    firstWins.inject("model", { fault: "rate_limit", nth: 1 });
    expect(firstWins.resolve(modelCtx)?.kind).toBe("timeout");
  });

  it("replays the same probability sequence for the same seed", () => {
    const walk = (seed: number): string[] => {
      const injector = createFaultInjector(seed);
      injector.inject("model", { fault: "malformed", probability: 0.5, malformation: "invalid_json" });
      return Array.from({ length: 16 }, () => injector.resolve(modelCtx)?.kind ?? "ok");
    };
    expect(walk(42)).toEqual(walk(42));
    expect(walk(42)).not.toEqual(walk(43));
  });
});
