# Contributing

## Git branch flow

All theme development converges on **`dev-ai`**. Staging and production are promoted in order:

1. **Work branches → `dev-ai`** — Create branches from `origin/dev-ai`. Open PRs with **base `dev-ai`**. `dev-ai` and its sub-branches are AI-assisted development branches: agents may merge their own PRs into them once required CI is green on the exact head SHA (see `AGENTS.md`); a human maintainer may also merge.
2. **`dev-ai` → `stage`** — Single promotion PR; **only `dev-ai`** may be the head branch. Testing and audit happen on `stage`. **Requires Alejandro’s approval** to merge.
3. **`stage` → `main`** — Release PR; **only `stage`** may be the head branch. **Requires Alejandro’s approval** to merge.

```bash
git fetch origin dev-ai stage main
git checkout -b cursor/my-change origin/dev-ai
# … commits …
git push -u origin cursor/my-change
# Open PR: base dev-ai, head cursor/my-change
```

CI job **`branch-flow`** fails pull requests that violate:

- base `stage` with head ≠ `dev-ai`
- base `main` with head ≠ `stage`

Feature PRs into `dev-ai` (any head) pass `branch-flow`.

## Quality gates (local)

From the repo root after `npm ci`:

| Command | Expectation |
|---------|-------------|
| `npx @shopify/cli@3.91.0 theme check -o json` | 6 errors / 362 warnings (or `npm run check:theme-check`) |
| `npm run check:plt` | OK |
| `npm run check:location-pages -- --self-test` | OK (without `--self-test` it checks the live city pages; run it after changing city content or head tags) |
| `npm run check:theme-css` | OK |
| `npm run check:tailwind-arbitrary` | OK (`--self-test` for fixtures) |
| `npm run check:theme-schemas` | OK |
| `npm run check:template-settings` | OK (range/number values in `templates/` and `sections/*.json` are numbers, inside min..max and on their step; `--self-test` for fixtures) |
| `npm run test:templates:ci` | 42/42, no allowlisted failures |
| `npm run test:harness` | All cases pass |
| `npm run check:no-legacy` | OK (`--self-test` available) |
| `npm run check:branch-flow -- --self-test` | OK |

## Docs

- `AGENTS.md` — Cloud Agent / automation rules.
- `docs/seo-technical-audit.md` — Technical SEO audit: results, open findings and progress (Spanish).
- `docs/sentry-monitoring-plan.md` — Plan for Sentry browser error monitoring: scope, filters, privacy and implementation cycles (Spanish; not implemented yet).
- `docs/branch-protection.md` — **Proposed** GitHub branch protection (not applied in-repo).
- `docs/ds-implementation-plan.md` — Current design-system migration plan (work packages, status, next work orders).
- `docs/ds-architecture.md` — Presentation contract and active visual exceptions.
- `docs/ds-migration-registry.json` — Per-component migration status. Update the entry in the same PR that migrates a component.
- `docs/ds-port-plan.md` — Historical port plan; not the current contract.