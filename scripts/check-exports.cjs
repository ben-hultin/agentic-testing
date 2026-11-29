const assert = require("node:assert/strict");
const path = require("node:path");

const packages = ["core", "proxy", "test", "faults", "twins", "record", "report"];

for (const name of packages) {
  const cjsPath = path.join(__dirname, "..", "packages", name, "dist", "index.cjs");
  const cjs = require(cjsPath);
  assert.ok(cjs, `${name} CJS export missing`);
  assert.equal(cjs.default, undefined, `${name} should not invent a CJS default export`);
  if (name === "core") {
    assert.equal(typeof cjs.createSeededRng, "function");
    assert.equal(typeof cjs.createTrace, "function");
    assert.equal(typeof cjs.appendTraceEvent, "function");
    assert.equal(typeof cjs.createAe2eConfig, "function");
    assert.equal(typeof cjs.createLedger, "function");
    assert.equal(typeof cjs.createBudget, "function");
    assert.equal(typeof cjs.isBudget, "function");
    assert.equal(typeof cjs.findToolLoop, "function");
    assert.equal(typeof cjs.findLoopFault, "function");
    assert.equal(typeof cjs.lookupModelPrice, "function");
    assert.equal(typeof cjs.stableJsonKey, "function");
    assert.equal(typeof cjs.LoopDetectedError, "function");
    assert.equal(cjs.hasLoopFault, undefined);
    assert.equal(cjs.countExecutedTool, undefined);
    assert.equal(typeof cjs.isLoopDetectedError, "function");
    assert.equal(typeof cjs.isInvalidLedgerError, "function");
    assert.equal(typeof cjs.isSideEffectLedger, "function");
    assert.equal(typeof cjs.assertTraceMatchesSchema, "function");
    assert.equal(typeof cjs.validateTraceSchema, "function");
    assert.equal(cjs.TRACE_JSON_SCHEMA.title, "Ae2eTrace");
    const schema = require(path.join(__dirname, "..", "packages", "core", "schema", "trace.schema.json"));
    assert.equal(schema.title, "Ae2eTrace");
    const seedError = new cjs.InvalidSeedError(Number.NaN);
    assert.equal(seedError instanceof cjs.InvalidSeedError, true);
    assert.equal(cjs.isInvalidSeedError(seedError), true);
    assert.equal(cjs.isInvalidSeedError({ name: "InvalidSeedError" }), false);
  } else if (name === "proxy") {
    assert.equal(typeof cjs.startProxy, "function");
    assert.equal(typeof cjs.isInvalidProxyOptionsError, "function");
    assert.equal(typeof cjs.isUnknownProxyRouteError, "function");
    assert.equal(typeof cjs.InvalidFaultSpecError, "function");
    assert.equal(typeof cjs.isInvalidFaultSpecError, "function");
    assert.equal(cjs.packageName, undefined);
    const optionsError = new cjs.InvalidProxyOptionsError("bad");
    assert.equal(optionsError instanceof cjs.InvalidProxyOptionsError, true);
  } else if (name === "test") {
    assert.equal(typeof cjs.test, "function");
    assert.equal(typeof cjs.describe, "function");
    assert.equal(typeof cjs.beforeEach, "function");
    assert.equal(typeof cjs.afterEach, "function");
    assert.equal(typeof cjs.test.skip, "function");
    assert.equal(typeof cjs.run, "function");
    assert.equal(typeof cjs.runCli, "function");
    assert.equal(typeof cjs.defineConfig, "function");
    assert.equal(typeof cjs.expect, "function");
    assert.equal(typeof cjs.expectLedger, "function");
    assert.equal(typeof cjs.createBudget, "function");
    assert.equal(typeof cjs.findToolLoop, "function");
    assert.equal(typeof cjs.findLoopFault, "function");
    assert.equal(typeof cjs.DEFAULT_MODEL_PRICES, "object");
    assert.equal(typeof cjs.LoopDetectedError, "function");
    assert.equal(typeof cjs.isLoopDetectedError, "function");
    assert.equal(typeof cjs.defineTool, "function");
    assert.equal(typeof cjs.createLedger, "function");
    assert.equal(typeof cjs.isInvalidLedgerError, "function");
    assert.equal(typeof cjs.isAgentTimeoutError, "function");
    assert.equal(typeof cjs.InvalidFaultSpecError, "function");
    assert.equal(typeof cjs.isInvalidFaultSpecError, "function");
    assert.equal(cjs.parseCliArgs, undefined);
    assert.equal(cjs.createTestRuntime, undefined);
    assert.equal(cjs.packageName, undefined);
  } else if (name === "faults") {
    assert.equal(typeof cjs.createFaultInjector, "function");
    assert.equal(typeof cjs.isInvalidFaultSpecError, "function");
    assert.equal(typeof cjs.isInvalidSeedError, "function");
    assert.deepEqual(cjs.FAULT_KINDS, ["timeout", "hang", "rate_limit", "server_error", "malformed"]);
    assert.equal(cjs.packageName, undefined);
    const specError = new cjs.InvalidFaultSpecError("bad");
    assert.equal(specError instanceof cjs.InvalidFaultSpecError, true);
    assert.equal(cjs.isInvalidFaultSpecError(specError), true);
  } else {
    assert.equal(cjs.packageName, `@ae2e/${name}`);
  }
}

process.stdout.write("exports contract ok\n");
