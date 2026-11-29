# Harness Progress

## Goal

Phase 4 budgets and statistical runs: `env.budget` / `toBeWithin`, bundled overridable USD prices, loop detection, `{ runs, minPass }` worker pool, flake summary, JUnit reporter, sample examples, changeset toward 0.1.0.

## Mapped commands

- lint: `npm run lint`
- security: `npm audit --audit-level=high`
- tests: `npm run test:coverage`
- typecheck + build: `npm run typecheck && npm run build`

## Subagent gate

After `./harness-loop.sh` prints `Terminal state reached.`, launch Harness Critic, Security Review, Bugbot, and Package Contract in parallel. Medium or higher findings block terminal state.

## Iterations

1. Implemented Phase 4 (TDD). `./harness-loop.sh` printed `Terminal state reached.`
2. Subagents: Harness Critic, Security Review, Bugbot, Package Contract all VERDICT: pass (Medium+ loop/expect/price/attribution issues fixed first).
