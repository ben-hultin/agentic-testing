export type ProviderName = "openai" | "anthropic";

export type ProcessEnvMap = Record<string, string | undefined>;

export type SampleToolCall = {
  readonly name: string;
  readonly args: Record<string, unknown>;
};

export type CompletionTurn = {
  readonly text: string;
  readonly toolCalls: readonly SampleToolCall[];
};

export type Completer = {
  readonly provider: ProviderName;
  complete: (prompt: string) => Promise<CompletionTurn>;
};

export type AgentResult = {
  readonly provider: ProviderName;
  readonly text: string;
};

export type CompleterFactories = Partial<Record<ProviderName, (apiKey: string) => Completer>>;

const isNamedError = (value: unknown, name: string): boolean => {
  return value instanceof Error && value.name === name;
};

export class MissingApiKeyError extends Error {
  public override readonly name = "MissingApiKeyError";
  public readonly provider: ProviderName;

  public constructor(provider: ProviderName) {
    super(`Missing API key for ${provider}`);
    this.provider = provider;
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return isNamedError(value, "MissingApiKeyError");
  }
}

export class UnsupportedProviderError extends Error {
  public override readonly name = "UnsupportedProviderError";

  public constructor(provider: string) {
    super(`Unsupported provider: ${provider}`);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return isNamedError(value, "UnsupportedProviderError");
  }
}

export class MissingCompleterError extends Error {
  public override readonly name = "MissingCompleterError";
  public readonly provider: ProviderName;

  public constructor(provider: ProviderName) {
    super(`No completer factory registered for ${provider}`);
    this.provider = provider;
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return isNamedError(value, "MissingCompleterError");
  }
}

export class McpToolError extends Error {
  public override readonly name = "McpToolError";

  public constructor(message: string) {
    super(message);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return isNamedError(value, "McpToolError");
  }
}

export class ProviderResponseError extends Error {
  public override readonly name = "ProviderResponseError";
  public readonly provider: ProviderName;

  public constructor(provider: ProviderName, message: string, cause?: unknown) {
    super(`${provider}: ${message}`, cause === undefined ? undefined : { cause });
    this.provider = provider;
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return isNamedError(value, "ProviderResponseError");
  }
}
