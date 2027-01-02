---
id: plt-liquid-theme-goal
type: goal-and-requirements
title: PlayLoveToys Shopify storefront theme
status: draft
tags:
  - shopify
  - storefront
  - design-system
---

# Goal

Provide the PlayLoveToys storefront as a Shopify Online Store 2.0 theme. Shopify remains the source of commercial data, merchant configuration, content, localization, and checkout behavior; Liquid composes that data into pages and delegates visual presentation to the PLT Design System.

## Audience

The theme serves PlayLoveToys shoppers across the configured markets and locales, and merchants who manage content and functional settings through Shopify's theme editor.

## Capabilities

- Render Shopify templates, sections, blocks, snippets, product/catalog flows, cart, accounts, editorial content, forms, and password pages.
- Preserve Shopify commerce behavior, section and block schemas, stable IDs, URLs, localization, accessibility wiring, SEO hooks, and no-JavaScript fallbacks while visual implementations evolve.
- Adapt Shopify data to PLT Design System primitives, tokens, variants, and web components through synchronized Liquid adapters and browser bridges.
- Build and ship the theme's design-system CSS and synchronized upstream artifacts, with automated checks for drift, schema validity, legacy dependencies, template behavior, and representative Liquid rendering.

## Principles

- PLT Design System is the visual authority for color, typography, geometry, spacing, elevation, states, and reusable variants. A missing reusable visual capability belongs upstream rather than as a second local system.
- Merchant-editable content and functional settings remain configurable in Shopify. Presentation choices use approved Design System variants rather than arbitrary local token overrides.
- The current implementation is transitional: Dawn-derived CSS and JavaScript remain where migration is incomplete, and their compatibility constraints are documented by the architecture specs.

## Non-goals

- This repository is not the source of truth for PLT Design System components or tokens.
- It does not own Shopify's commercial data, market configuration, checkout service, or external SEO/content operations.
- It does not treat a green local harness or a merge into `dev-ai` as proof that a change is published or visually verified in a Shopify storefront.

## Operational boundary

The theme is developed through the repository's `dev-ai` integration branch and promoted to `stage` and `main` under the repository workflow. This is a delivery constraint, not a product capability.
