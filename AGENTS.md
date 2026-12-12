# Agent / Cloud Agent workflow

This repo uses a three-branch promotion line. **Do not open pull requests directly to `main`** for theme port work.

## Branch flow

```text
feature/cursor-*  →  dev-ai  →  stage  →  main
     (PR)              (PR)        (PR)
```

| Step | Base branch | Head branch | Who may merge |
|------|-------------|-------------|----------------|
| Integration | `dev-ai` and its sub-branches | Any work branch (`agent/…`, `cursor/…`, `feature/…`) | **Agents may merge** (automation allowed) once CI is green on the exact head SHA; a human maintainer may also merge |
| Staging / QA | `stage` | **`dev-ai` only** | **Alejandro must approve** merges into `stage` |
| Production | `main` | **`stage` only** | **Alejandro must approve** merges into `main` |

## Integration authority

`dev-ai` and its sub-branches (every branch cut from `dev-ai`: `agent/…`, `cursor/…`, `feature/…`) are AI-assisted development branches. **Merge automation is allowed there:** an agent may merge its own pull requests into `dev-ai` or into one of its sub-branches, without waiting for a human, when all of these hold:

- the PR is not a draft and its base is `dev-ai` or a sub-branch of `dev-ai`;
- every required CI check (`gates`, `branch-flow`) is green on the exact head SHA being merged;
- the PR has no merge conflict and no unresolved review comment asking for changes;
- the merge does not skip, weaken or re-baseline a gate to get green.

A human maintainer with repository permissions may also merge. Merge automation does **not** extend to `stage` or `main` (see the table above), nor to other repositories such as `PlayLoveToys/PLT-design-system`, which follow their own rules.

## Rules for agents

1. **Branch from `origin/dev-ai`** for new theme work (fetch first; `dev-ai` moves after integration PRs).
2. **Target `dev-ai`** as the PR base for feature, integration, and port stack PRs.
3. **Merge** your PR into `dev-ai` (or the `dev-ai` sub-branch it targets) once the conditions in *Integration authority* hold. Do **not** merge to `stage` or `main` unless the user explicitly requests promotion and approval is in place.
4. Do **not** force-push shared branches (`dev-ai`, `stage`, `main`).
5. Run local gates before push (`CONTRIBUTING.md`). CI enforces the same plus `check:branch-flow` on pull requests.

## Promotion PRs (human-driven)

- **`dev-ai` → `stage`:** one consolidation PR after integration/testing on `dev-ai` (e.g. post–port stack).
- **`stage` → `main`:** release after QA on `stage`.

See `CONTRIBUTING.md` and `docs/branch-protection.md` (proposed GitHub settings).