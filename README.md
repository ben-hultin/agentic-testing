# ae2e

Open-source TypeScript framework for testing agents on your machine and in CI.

Phase 4 (0.1 alpha) adds budget assertions, tool-loop detection, and `{ runs, minPass }` statistical runs with a local worker pool. Spec output includes flake rates; `--reporter junit` is for CI. Twins and replay come later.

## Requirements

- Node.js 20+
- npm 10+

## Workspace

| Package | Responsibility |
| --- | --- |
| `@ae2e/core` | Trace JSON Schema, side-effect ledger, budgets, loop detection, seeded RNG, shared config |
| `@ae2e/proxy` | OpenAI/Anthropic HTTP proxy and MCP JSON-RPC POST facade (`/mcp`) |
| `@ae2e/test` | `test`/`afterEach`/`test.skip`, `expect` (ledger + budget), run-N, fixtures, and `ae2e run` |
| `@ae2e/faults` | Fault kinds, targeting (`nth`, tool, provider, probability), seeded injector |
| `@ae2e/twins` | Placeholder for API twins |
| `@ae2e/record` | Placeholder for record/replay |
| `@ae2e/report` | Placeholder for the static HTML report |
| `@ae2e/sample-agent` | Example agent (not published) |

## Scripts

```bash
npm install
npm run lint
npm run typecheck
npm run test:coverage
npm run build
```

Each command runs across workspaces with `npm run <script> --workspaces --if-present`.

## Sample agent

The example talks to OpenAI or Anthropic when API keys are present. Completers honor `OPENAI_BASE_URL` / `ANTHROPIC_BASE_URL` and stream. Tests never call live providers. Run scripted E2E with `npx ae2e run` from `examples/sample-agent` (zero provider HTTP).

Example tests: `sample.ae2e.ts` (ledger), `budget.ae2e.ts` (cost/latency), `statistical.ae2e.ts` (`runs`/`minPass`), and `loop.ae2e.ts` (a looping tool is stopped and reported as a failure). See [docs/budgets.md](docs/budgets.md).

`/mcp` is a JSON-RPC POST facade (stdio or Streamable HTTP upstreams). GET SSE and DELETE session are later-phase work. Matcher `args` are exact JSON equality.

```bash
export OPENAI_API_KEY=sk-...
npm start --workspace @ae2e/sample-agent -- "Refund order 1234"

export AE2E_PROVIDER=anthropic
export ANTHROPIC_API_KEY=sk-ant-...
npm start --workspace @ae2e/sample-agent -- "Refund order 1234"
```

## License

Apache-2.0. See [CONTRIBUTING.md](CONTRIBUTING.md) to develop locally.
