---
id: plt-storefront-runtime
type: module-design
title: Storefront browser runtime
status: draft
parent: plt-theme-architecture
tags:
  - javascript
  - shopify
---

# Responsibility

Provide browser-side behavior that connects Shopify-rendered markup and section endpoints to interactive theme features and PLT web components.

## Boundary

The runtime owns deferred theme scripts, cart and predictive-search bridges, custom-element loading, carousel support, section navigation, and progressive enhancement. It may call Shopify storefront endpoints and dispatch the theme's documented events. It must preserve server-rendered and no-JavaScript behavior and must not duplicate presentation logic that belongs to the Design System.

The runtime coexists with residual Dawn scripts while migration is incomplete. Cart mutations remain Shopify-backed; bridges synchronize resulting state with the rendered drawer and other consumers.
