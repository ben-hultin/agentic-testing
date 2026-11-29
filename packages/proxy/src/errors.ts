const namedError = (value: unknown, name: string): boolean => {
  return value instanceof Error && value.name === name;
};

export class InvalidProxyRequestError extends Error {
  public override readonly name = "InvalidProxyRequestError";

  public constructor(message: string) {
    super(message);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return namedError(value, "InvalidProxyRequestError");
  }
}

export class UnknownProxyRouteError extends Error {
  public override readonly name = "UnknownProxyRouteError";
  public readonly method: string;
  public readonly urlPath: string;

  public constructor(method: string, urlPath: string) {
    super(`Unsupported proxy route: ${method} ${urlPath}`);
    this.method = method;
    this.urlPath = urlPath;
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return namedError(value, "UnknownProxyRouteError");
  }
}

export class NoScriptedResponseError extends Error {
  public override readonly name = "NoScriptedResponseError";

  public constructor(sessionId: string) {
    super(`No scripted response remaining for session ${sessionId}`);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return namedError(value, "NoScriptedResponseError");
  }
}

export class InvalidProxyOptionsError extends Error {
  public override readonly name = "InvalidProxyOptionsError";

  public constructor(message: string) {
    super(message);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return namedError(value, "InvalidProxyOptionsError");
  }
}

export class ProxyBindError extends Error {
  public override readonly name = "ProxyBindError";

  public constructor(message: string) {
    super(message);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return namedError(value, "ProxyBindError");
  }
}

export const isInvalidProxyRequestError = (value: unknown): value is InvalidProxyRequestError => {
  return value instanceof InvalidProxyRequestError;
};

export const isUnknownProxyRouteError = (value: unknown): value is UnknownProxyRouteError => {
  return value instanceof UnknownProxyRouteError;
};

export const isNoScriptedResponseError = (value: unknown): value is NoScriptedResponseError => {
  return value instanceof NoScriptedResponseError;
};

export const isInvalidProxyOptionsError = (value: unknown): value is InvalidProxyOptionsError => {
  return value instanceof InvalidProxyOptionsError;
};

export const isProxyBindError = (value: unknown): value is ProxyBindError => {
  return value instanceof ProxyBindError;
};
