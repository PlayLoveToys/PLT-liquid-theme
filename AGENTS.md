# Agent / Cloud Agent workflow

This repo uses a three-branch promotion line. **Do not open pull requests directly to `main`** for theme port work.

## Branch flow

```text
feature/cursor-*  →  dev-ai  →  stage  →  main
     (PR)              (PR)        (PR)
```

| Step | Base branch | Head branch | Who may merge |
|------|-------------|-------------|----------------|
| Integration | `dev-ai` | Any work branch (`cursor/…`, `feature/…`) | AGOS Core via the scoped executor once verified; otherwise an authorized human maintainer |
| Staging / QA | `stage` | **`dev-ai` only** | **Alejandro must approve** merges into `stage` |
| Production | `main` | **`stage` only** | **Alejandro must approve** merges into `main` |

## Integration authority

AGOS Core is the designated decision owner for integration to `dev-ai` only. Automated merges stay disabled until AGOS verifies the Core instance, the exact `PlayLoveToys/PLT-liquid-theme` / `dev-ai` grant, a scoped GitHub executor, and required CI on the exact head SHA. Neither a Core model verdict nor a passing CI run grants write authority. Until then, a human maintainer with existing repository permissions may integrate through GitHub. Do not create an alternate automated role.

## Rules for agents

1. **Branch from `origin/dev-ai`** for new theme work (fetch first; `dev-ai` moves after integration PRs).
2. **Target `dev-ai`** as the PR base for feature, integration, and port stack PRs.
3. Do **not** merge to `stage` or `main` unless the user explicitly requests promotion and approval is in place.
4. Do **not** force-push shared branches (`dev-ai`, `stage`, `main`).
5. Run local gates before push (`CONTRIBUTING.md`). CI enforces the same plus `check:branch-flow` on pull requests.

## Promotion PRs (human-driven)

- **`dev-ai` → `stage`:** one consolidation PR after integration/testing on `dev-ai` (e.g. post–port stack).
- **`stage` → `main`:** release after QA on `stage`.

See `CONTRIBUTING.md` and `docs/branch-protection.md` (proposed GitHub settings).