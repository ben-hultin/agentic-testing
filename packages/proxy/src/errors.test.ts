import {
  InvalidProxyOptionsError,
  InvalidProxyRequestError,
  isInvalidProxyOptionsError,
  isInvalidProxyRequestError,
  isNoScriptedResponseError,
  isProxyBindError,
  isUnknownProxyRouteError,
  NoScriptedResponseError,
  ProxyBindError,
  UnknownProxyRouteError,
} from "@ae2e/proxy";

describe("proxy errors", () => {
  it("is catchable by constructor and name-based guards", () => {
    const request = new InvalidProxyRequestError("bad json");
    const route = new UnknownProxyRouteError("GET", "/nope");
    const script = new NoScriptedResponseError("s1");
    const options = new InvalidProxyOptionsError("bad mode");
    const bind = new ProxyBindError("eaddrinuse");
    expect(request).toBeInstanceOf(InvalidProxyRequestError);
    expect(route).toBeInstanceOf(UnknownProxyRouteError);
    expect(script).toBeInstanceOf(NoScriptedResponseError);
    expect(options).toBeInstanceOf(InvalidProxyOptionsError);
    expect(isInvalidProxyRequestError(request)).toBe(true);
    expect(isUnknownProxyRouteError(route)).toBe(true);
    expect(isNoScriptedResponseError(script)).toBe(true);
    expect(isInvalidProxyOptionsError(options)).toBe(true);
    expect(isProxyBindError(bind)).toBe(true);
    expect(isInvalidProxyRequestError({ name: "InvalidProxyRequestError" })).toBe(false);
  });
});
