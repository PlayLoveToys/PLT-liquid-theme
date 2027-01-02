## Why

The home section "Adult Toys Luxury Brands" renders its heading but no brand cards. Commit `1cad12c`
("Update from Shopify for theme PLT-liquid-theme/main", 2026-11-13) left all 13 column blocks of
`templates/index.json` without their `image` setting. `snippets/ds-multicolumn.liquid` draws a column
only from its image, title, text or link label, so each card is empty. The image files are still in Shopify.

## What Changes

- Restore the 13 `image` references from the initial commit `f5446a9`. Links, order and section settings are unchanged.
- Add a CI check (`check:home-images`) and a browser harness case (`home-brands`) for desktop and mobile.
- No Liquid, CSS or Design System changes.

## Impact

- `templates/index.json`, CI, snippet harness. The one template serves EN-CA, FR-CA, EN-US and ES-US.
- The same commit removed the logo of `a-logo-motto` and the three "Our Values" icons; both are restored too.
