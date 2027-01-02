---
id: plt-theme-tooling
type: module-design
title: Theme build and verification tooling
status: draft
parent: plt-theme-architecture
tags:
  - tooling
  - quality
---

# Responsibility

Build the theme's CSS and synchronized upstream artifacts, and provide repeatable checks for Shopify compatibility, migration safety, templates, schemas, Liquid rendering, and branch flow.

## Boundary

Tooling reads the theme and pinned dependencies, produces generated assets where the repository contract requires them, and reports drift or violations. It does not own storefront behavior or replace Shopify Preview evidence.

The quality boundary includes Design System artifact synchronization, Tailwind compilation and post-processing, theme/schema checks, template validation, snippet harness cases, legacy-ratchet checks, and CI gate orchestration. Baselines documented by the repository are intentional contracts; a clean zero-warning result is not assumed.

Checks must trace literal, deferred, imported, and dynamic references before removing legacy assets or styles. Preview, merchant data, and external SEO operations remain outside this module's verification authority.
