import { createFaultInjector, InvalidFaultSpecError } from "@ae2e/faults";

describe("assertFaultSpec", () => {
  it("rejects invalid delay, retry-after, malformation, provider, and tool surface fields", () => {
    const injector = createFaultInjector(1);
    expect(() => injector.inject("model", { fault: "timeout", delayMs: -1 })).toThrow(InvalidFaultSpecError);
    expect(() => injector.inject("model", { fault: "rate_limit", retryAfterSec: Number.NaN })).toThrow(
      InvalidFaultSpecError,
    );
    const unsafe = injector.inject as (surface: "model" | "tool", spec: object) => void;
    expect(() => unsafe("model", { fault: "malformed", malformation: "nope" })).toThrow(InvalidFaultSpecError);
    expect(() => unsafe("model", { fault: "rate_limit", provider: "gemini" })).toThrow(InvalidFaultSpecError);
    expect(() => unsafe("tool", { fault: "hang", tool: "" })).toThrow(InvalidFaultSpecError);
    expect(() => unsafe("tool", { fault: "hang", provider: "openai" })).toThrow(InvalidFaultSpecError);
  });
});
