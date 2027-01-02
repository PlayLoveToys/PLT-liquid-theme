---
id: plt-ds-adapters
type: module-design
title: PLT Design System adapters
status: draft
parent: plt-theme-architecture
depends-on:
  - plt-presentation-architecture
tags:
  - design-system
  - adapters
---

# Responsibility

Normalize Shopify data and theme context into the contracts of PLT Design System primitives, web components, and patterns.

## Boundary

Adapters may expose Liquid attributes, slots, event hooks, and no-JavaScript fallbacks required by Shopify. They may not become a second visual authority or hard-code local replacements for missing reusable Design System capabilities. Missing shared capability is upstream work in PLT-design-system.

Synchronized `plt-*` Liquid snippets, the pinned web-component bundle, and shared Design System CSS are treated as one upstream contract. `scripts/sync-plt.mjs` is the synchronization boundary; consumers use the resulting artifacts rather than importing the external package directly at runtime.

Adapters depend on the Liquid composition layer for Shopify data and on the browser runtime for interactive event/bridge behavior.
