# WP-03.3d: Dropdown Swatches

The Shopify-owned native select keeps its label, form linkage, selected and unavailable values, option IDs, related-product URLs and existing Section Rendering event. Its visual presentation uses daisyUI's `d-select` and the pinned DS `plt-swatch` adapter. The selected swatch is rendered on the server for the initial page; subsequent selection swaps in the corresponding server-rendered fragment. A selection with no swatch stays text-only. The storefront continues to resolve variants, availability and related products.

Both radio and dropdown modes use `product-option-swatch-preview.liquid` to map Shopify colour, image dimensions, merchant shape and paired focal percentages. This mapper owns no visual styling. No generated files, dependency pins, baselines or checkout configuration are changed.

The harness exercises actual Liquid markup and production selection events: color, image, no-media and unavailable options, label and form association, related-product URL, keyboard focus, focal point, shape and responsive overflow. The mocked event is not live Section Rendering evidence. Shopify Preview remains unverified until a preview can be mapped to the exact tested revision. Full Variant Picker bridge (WP-03.3e), gallery and end-to-end PDP are outside this increment.
