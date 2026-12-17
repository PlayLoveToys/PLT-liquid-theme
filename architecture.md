---
id: plt-theme-architecture
type: architecture-design
title: Shopify theme system architecture
status: draft
parent: plt-liquid-theme-goal
depends-on:
  - plt-presentation-architecture
tags:
  - shopify
  - architecture
---

# Topology

The theme is a Shopify Online Store 2.0 composition system. JSON templates select sections and blocks; sections own page-level composition and Shopify schemas; snippets provide reusable render functions and adapters; layouts establish the document shell; assets and synchronized Design System artifacts provide browser-side styling and behavior.

The main shell is `layout/theme.liquid`. It establishes locale, fonts, merchant variables, Design System tokens, CSS layers, global scripts, web components, header/footer groups, and the cart drawer. `layout/password.liquid` is an alternate shell with a parallel but only partially migrated bootstrap.

## Boundaries and edges

- Shopify templates and section graphs feed the Liquid composition layer.
- Liquid composition delegates reusable visual contracts to Design System adapters.
- The browser runtime connects Shopify section rendering and cart operations to synchronized web components and theme assets.
- Tooling synchronizes upstream artifacts, builds CSS, and verifies the theme without becoming a runtime dependency.
- Shopify data/configuration and the external PLT Design System remain outside this repository's ownership.

## Invariants

- The PLT Design System is the visual source of truth; local code must not create a competing token or variant system.
- Shopify schemas, content, commerce behavior, stable IDs, URLs, localization, accessibility wiring, and no-JavaScript fallbacks remain intact unless an explicit compatible migration says otherwise.
- New upstream adapters and bundles are synchronized from the pinned dependency; generated copies are not hand-edited.
- Dawn is a transitional compatibility layer. Its remaining reach must be traced and ratcheted down rather than removed by filename assumptions.
- A merged change is not equivalent to publication in Shopify or visual verification in Preview.

## State labels

The repository distinguishes confirmed transitional constraints (Dawn legacy, the EX-4 root scale, and deferred Tailwind Preflight), unverified evidence (Shopify Preview), and concerns external to the repository (merchant data and SEO configuration). The imported architecture documents own the detailed rationale and exceptions.
