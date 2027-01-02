---
id: plt-liquid-composition
type: module-design
title: Liquid storefront composition
status: draft
parent: plt-theme-architecture
tags:
  - liquid
  - shopify
---

# Responsibility

Compose Shopify storefront pages from JSON templates, sections, blocks, snippets, layouts, and merchant settings while preserving Shopify's editor and commerce contracts.

## Boundary

This module owns Liquid structure, data mapping, schema, content ordering, URLs, localization hooks, accessibility attributes, and no-JavaScript fallbacks. It may consume Shopify objects and render Design System adapters; it must not redefine Design System visual tokens or component variants.

Templates select sections. Sections own page-level behavior and schema. Shared snippets own reusable composition and Shopify-to-component data shaping. The section wrapper centralizes common surface, background, spacing, and editor-preview composition for custom sections.

Product, collection/search, cart, account, editorial, form, navigation, and password flows remain functionally Shopify-driven even where their visual renderer is being migrated incrementally.
