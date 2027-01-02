# Store branches

The theme in this repository is neutral, so any store can install it. Each store
that runs it live has its own branch, `store/<name>`, connected to that store's
theme through Shopify's GitHub integration.

## What lives where

| Kind | Files | Source of truth |
| --- | --- | --- |
| Theme code | everything else (Liquid, assets, `config/settings_schema.json`, `locales/*.schema.json`, scripts) | `main` (via `dev-ai` → `stage` → `main`) |
| Store data | `templates/**/*.json`, `sections/*.json`, `config/settings_data.json` | the store branch (theme editor saves land there) |
| Locale strings | `locales/*.json` | `main`, except strings the store edited and those listed in `tooling/store-sync/locale-overrides.json` on the store branch |

Store-specific copies can also be kept in a content repository and copied onto
the store branch.

## Shipping code to a store

1. Promote the change to `main` as usual.
2. The **Sync store branches** workflow (`.github/workflows/sync-store-branches.yml`)
   merges `main` into every `store/*` branch with `scripts/sync-store-branch.mjs`
   and opens or updates a pull request `sync/main-to-<name>` → `store/<name>`.
   The pull request lists the store files kept and any new templates that
   arrive from `main`.
3. Review and merge that pull request. The store's live theme updates through
   the Shopify sync.

Run it by hand for one branch from the Actions tab (`store_branch` input), or
locally from a checkout of the store branch:

```sh
node scripts/sync-store-branch.mjs --source origin/main --no-commit
```

## Adding a store

1. Create `store/<name>` from the commit the store's current theme was built
   from, and connect an unpublished theme to it in Shopify.
2. Compare it with the live theme (`theme-compare/**`, see
   `scripts/compare-theme-pages.mjs`) and copy any missing translations.
3. Publish it. From then on it receives `main` through the sync pull requests.
