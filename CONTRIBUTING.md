# Contributing to ae2e

## Requirements

- Node.js 20 or newer (`nvm use` reads `.nvmrc`)
- npm 10+ (this is an npm workspaces monorepo; do not add pnpm or Turborepo)

## Setup

```bash
npm install
```

## Checks

Run these from the repository root. Each script fans out with `npm run <script> --workspaces --if-present`.

```bash
npm run lint
npm run typecheck
npm run test:coverage
npm run build
./harness-loop.sh
```

## Layout

Published libraries live under `packages/`. The sample agent under `examples/sample-agent` is the later-phase test target and is not published.

Follow `.cursorrules`: named exports only, files under 500 lines, functions under 50 lines, colocated Jest tests, and cloud SDK calls only inside `services/`.

Jest is the repo test runner (colocated `*.test.ts`). This is an explicit divergence from the original Phase 0 Vitest line — do not migrate packages to Vitest.

Ledger matcher `args` use exact canonical JSON equality. `{ args: { id: "1" } }` does not match a call that also has `idempotencyKey` or any other extra field.

`/mcp` is a JSON-RPC POST facade. It can talk to scripted mocks, stdio, or Streamable HTTP upstreams. Full Streamable HTTP (GET SSE, DELETE session) is out of scope until a later phase.

`env.model.inject` / `env.tools.inject` apply seeded faults on model HTTP and MCP `tools/call`. Same `seed` in `ae2e.config` replays the same fault sequence.

`expect(env.budget).toBeWithin({ steps, tokens, usd, ms })` reads the session trace. Bundled USD prices live in `@ae2e/core` (`DEFAULT_MODEL_PRICES`) and can be overridden with `prices` in `ae2e.config`. Repeated tool+args past `loopThreshold` fail the run. `test(name, fn, { runs, minPass })` uses a local worker pool; `--reporter junit` emits JUnit XML.

An optional secrets-gated nightly workflow (`nightly-providers.yml`) starts the sample agent once per provider. It is not part of pull-request CI.

Trace files under `ae2e-results/` record request and response bodies. Known secret headers and JSON keys are redacted, but traces can still contain prompts and other sensitive data — do not commit or publish them.

## Versioning

This repo uses [Changesets](https://github.com/changesets/changesets). After a user-facing change:

```bash
npx changeset
```

CI runs lint, typecheck, and tests on every pull request. The release workflow publishes from `main` when a changeset is present; do not publish from a development machine unless a maintainer asks.
