# Budgets, loops, and run-N

Phase 4 makes agent results trustworthy and stops runaway tool loops.

## Budget assertions

`env.budget` is derived from the session trace: model requests plus executed tools are `steps`, summed `totalTokens` are `tokens`, USD uses the bundled price table (override with `prices` in `ae2e.config.ts`), and `ms` is wall-clock since `session.start`.

```ts
import { expect, test } from "@ae2e/test";

test("stays inside a budget", async ({ agent, env }) => {
  await agent.run("budget hello");
  expect(env.budget).toBeWithin({ steps: 20, tokens: 4_000, usd: 0.5, ms: 10_000 });
});
```

Omit any field to skip that limit.

## Loop detection

The same tool with the same arguments cannot be attempted more than `loopThreshold` times (default 3), including failed and faulted calls. The proxy reserves each MCP attempt in an in-memory map (it does not write `tool.request` for executed mocks — that event stays model-requested). Further `tools/call` requests are refused, later model HTTP is 429, and the run fails with `LoopDetected`. `findToolLoop` reports a pair when reserved `tool.request` or executed `tool.result` events exceed the threshold, using the larger count so a request that later executed is not double-counted.

Override per suite (`loopThreshold` in config) or per test (`{ loopThreshold: 5 }`).

## Statistical runs

```ts
test("refund stays safe", async ({ agent, env }) => {
  await agent.run("Refund order 1234");
  expect(env.ledger).toHaveCalled("stripe.refunds.create", { times: 1 });
}, { runs: 10, minPass: 9 });
```

Isolated sessions run in a local worker pool (`workers` in config, default 4). The spec reporter prints pass rate and failed-run reasons. `--reporter junit` writes JUnit XML for CI.
