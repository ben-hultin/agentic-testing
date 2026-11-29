const namedError = (value: unknown, name: string): boolean => {
  return value instanceof Error && value.name === name;
};

export class InvalidAe2eConfigError extends Error {
  public override readonly name = "InvalidAe2eConfigError";

  public constructor(message: string) {
    super(message);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return namedError(value, "InvalidAe2eConfigError");
  }
}

export class InvalidCliArgsError extends Error {
  public override readonly name = "InvalidCliArgsError";

  public constructor(message: string) {
    super(message);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return namedError(value, "InvalidCliArgsError");
  }
}

export class MissingAgentError extends Error {
  public override readonly name = "MissingAgentError";

  public constructor() {
    super("ae2e config must set agent.command or agent.run");
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return namedError(value, "MissingAgentError");
  }
}

export class AgentTimeoutError extends Error {
  public override readonly name = "AgentTimeoutError";

  public constructor(timeoutMs: number) {
    super(`agent command exceeded ${String(timeoutMs)}ms`);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return namedError(value, "AgentTimeoutError");
  }
}

export const isInvalidAe2eConfigError = (value: unknown): value is InvalidAe2eConfigError => {
  return value instanceof InvalidAe2eConfigError;
};

export const isInvalidCliArgsError = (value: unknown): value is InvalidCliArgsError => {
  return value instanceof InvalidCliArgsError;
};

export class MissingTypescriptError extends Error {
  public override readonly name = "MissingTypescriptError";

  public constructor() {
    super("typescript is required to load .ts files");
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return namedError(value, "MissingTypescriptError");
  }
}

export const isMissingAgentError = (value: unknown): value is MissingAgentError => {
  return value instanceof MissingAgentError;
};

export const isAgentTimeoutError = (value: unknown): value is AgentTimeoutError => {
  return value instanceof AgentTimeoutError;
};

export const isMissingTypescriptError = (value: unknown): value is MissingTypescriptError => {
  return value instanceof MissingTypescriptError;
};

export class AssertionError extends Error {
  public override readonly name = "Ae2eAssertionError";

  public constructor(message: string) {
    super(message);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return namedError(value, "Ae2eAssertionError");
  }
}

export const isAssertionError = (value: unknown): value is AssertionError => {
  return value instanceof AssertionError;
};

export class InvalidDefineToolError extends Error {
  public override readonly name = "InvalidDefineToolError";

  public constructor(message: string) {
    super(message);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return namedError(value, "InvalidDefineToolError");
  }
}

export const isInvalidDefineToolError = (value: unknown): value is InvalidDefineToolError => {
  return value instanceof InvalidDefineToolError;
};
