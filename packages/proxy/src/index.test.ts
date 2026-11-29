import * as proxy from "@ae2e/proxy";

describe("@ae2e/proxy public contract", () => {
  it("exports the Phase 1 proxy surface", () => {
    expect(typeof proxy.startProxy).toBe("function");
    expect(typeof proxy.InvalidProxyOptionsError).toBe("function");
    expect(typeof proxy.isUnknownProxyRouteError).toBe("function");
    expect(typeof proxy.isNoScriptedResponseError).toBe("function");
    expect("packageName" in proxy).toBe(false);
    expect("handleScripted" in proxy).toBe(false);
    expect("createUpstreamFetch" in proxy).toBe(false);
    expect("handleMcpRequest" in proxy).toBe(false);
    expect(typeof proxy.InvalidFaultSpecError).toBe("function");
    expect(typeof proxy.isInvalidFaultSpecError).toBe("function");
  });
});
