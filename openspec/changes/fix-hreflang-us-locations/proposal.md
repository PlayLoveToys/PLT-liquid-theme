## Why

A live review on 2026-12-16 found that the hreflang tags are wrong on three kinds of page:

- **US city pages** (`local_page`, served at `/pages/location/<handle>`): every alternate points to
  `/pages/en-us/<handle>`, which returns 404. Each city also has two independent entries,
  `en-us-<city>` (English) and `es-us-<city>` (Spanish), and Shopify serves both under `/` and `/es`,
  so every city has four indexable URLs on playlovetoys.com, two of them with the wrong language.
  Four cities have only a Spanish entry (Akron, Glendale, Montgomery, Newport News, per a second
  audit of the sitemaps).
- **Locale home pages**: the alternates are `https://playlovetoys.com/es/` and
  `https://playlovetoys.ca/fr/`, but the canonicals have no trailing slash.
- **Paginated listings** (page 2+): the canonical is `?page=N`, but the alternates point to page 1
  (finding INT-02 in `docs/seo-technical-audit.md`).

## What Changes

- `snippets/_theme-hreflang.liquid`: US city pages pair `en-us-<city>` (`en-US`, `x-default`) with
  `es-us-<city>` (`es-US`) under `/pages/location/`, emitting only the entries that exist. An entry
  served under the other language's prefix gets no alternates. Locale home alternates drop the
  trailing slash. Page 2+ alternates carry `?page=N`.
- New `snippets/local-page-locale-guard.liquid` (rendered in `layout/theme.liquid`, modelled on
  `glossary-locale-guard`): on playlovetoys.com, an entry served under the other language's prefix
  gets `noindex, follow` and a redirect to the same city in the storefront language, or to the entry
  in its own language when that city has no entry in the storefront language.
- Harness cases `us-location-hreflang` and `home-pagination-hreflang`.

## Impact

- Head tags only; no visible change except the redirect of mismatched-language city URLs.
- Off playlovetoys.com, US city pages keep `noindex, follow` (unchanged).
- Not addressed: Shopify still lists the mismatched-language and other-market metaobject URLs in its
  sitemaps; the theme cannot remove single entries from them.
