import {
  AgentTimeoutError,
  AssertionError,
  InvalidAe2eConfigError,
  InvalidCliArgsError,
  InvalidDefineToolError,
  isAgentTimeoutError,
  isAssertionError,
  isInvalidAe2eConfigError,
  isInvalidDefineToolError,
  isInvalidCliArgsError,
  isMissingAgentError,
  isLoopDetectedError,
  isMissingTypescriptError,
  LoopDetectedError,
  MissingAgentError,
  MissingTypescriptError,
} from "@ae2e/test";

describe("runner errors", () => {
  it("exposes branded constructors", () => {
    expect(new InvalidAe2eConfigError("x")).toBeInstanceOf(InvalidAe2eConfigError);
    expect(new InvalidCliArgsError("x")).toBeInstanceOf(InvalidCliArgsError);
    expect(new MissingAgentError()).toBeInstanceOf(MissingAgentError);
    expect(isInvalidAe2eConfigError(new InvalidAe2eConfigError("x"))).toBe(true);
    expect(isInvalidCliArgsError(new InvalidCliArgsError("x"))).toBe(true);
    expect(isMissingAgentError(new MissingAgentError())).toBe(true);
    expect(isAgentTimeoutError(new AgentTimeoutError(5))).toBe(true);
    expect(isMissingTypescriptError(new MissingTypescriptError())).toBe(true);
    expect(new AssertionError("nope")).toBeInstanceOf(AssertionError);
    expect(isAssertionError(new AssertionError("nope"))).toBe(true);
    expect(isAssertionError(Object.assign(new Error("x"), { name: "AssertionError" }))).toBe(false);
    expect(isInvalidDefineToolError(new InvalidDefineToolError("x"))).toBe(true);
    expect(isLoopDetectedError(new LoopDetectedError("loop"))).toBe(true);
    expect(isMissingAgentError({ name: "MissingAgentError" })).toBe(false);
  });
});
