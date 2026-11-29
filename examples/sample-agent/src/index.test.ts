import * as sampleAgent from "@ae2e/sample-agent";

describe("@ae2e/sample-agent public contract", () => {
  it("exports the runnable agent surface without SDK constructors", () => {
    expect(typeof sampleAgent.runSampleAgent).toBe("function");
    expect(typeof sampleAgent.callMcpTool).toBe("function");
    expect("inferSampleTool" in sampleAgent).toBe(false);
    expect(typeof sampleAgent.runCli).toBe("function");
    expect("createOpenAiSdkClient" in sampleAgent).toBe(false);
    expect("createAnthropicSdkClient" in sampleAgent).toBe(false);
    expect("createProductionFactories" in sampleAgent).toBe(false);
  });

  it("exposes catchable branded errors across the public surface", () => {
    expect(new sampleAgent.UnsupportedProviderError("gemini")).toBeInstanceOf(
      sampleAgent.UnsupportedProviderError,
    );
    expect(new sampleAgent.MissingCompleterError("openai")).toBeInstanceOf(
      sampleAgent.MissingCompleterError,
    );
    expect(new sampleAgent.InvalidPromptError()).toBeInstanceOf(sampleAgent.InvalidPromptError);
  });
});
