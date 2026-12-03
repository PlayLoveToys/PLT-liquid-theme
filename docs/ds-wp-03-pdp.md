# WP-03 — PDP migration

Baseline: `85bf61cd015cf5add460f9e9871e383208e0c04c` (PR #75 integrated), DS `5e710b6`. WP-02 technical adoption complete; Shopify Preview evidence still required.

## Increment WP-03.1: description

The main-product description block delegates to product-description.liquid, a Shopify data adapter that captures the existing merchant HTML and collection navigation and renders the synchronized plt-prose component. No local visual CSS, no vendored edits. Retain block attributes, product__description and quick-add-hidden integration hooks. Keep existing English collection-copy semantics (translation work separate); escape collection text/attributes and correct the last-index calculation. Empty description renders nothing. DS controls rich-text styling; other PDP shell CSS remains transitional.

Acceptance: 0/1/2/3 collections, empty description, rich HTML, escaped collection names and links, editor block marker, no Dawn rte class, mobile and desktop without overflow. Real snippet harness pdp-description; CI and Shopify Preview pending.

## Remaining increments

- WP-03.2: purchase controls with DS buttons/alerts and loading states; retain product-form.js contract, form id, variant id, gift-card recipient, pickup, checkout and error handling. Sticky Buy Bar is a separate renderer, not a substitute for the Shopify form.
- WP-03.3: variant-picker adapter. Existing Shopify product-info.js uses option value IDs, section rendering, cross-product swaps, variant JSON, price/inventory/media updates and URL. The installed plt-variant-picker emits plt:variant-change and uses a variant list; bridge these contracts and verify high-variant products, option presentation, swatches and combined listings before replacing. No dual form id.
- WP-03.4: product gallery. Map media IDs, images, srcset/dimensions, videos/external videos/models, selection and merchant gallery layout. Verify Shopify model/XR and variant media changes. Keep legacy until functional parity is proven.
- WP-03.5: shell, title, disclosure, pricing, complementary cards, featured-product; align to Product Detail and retain editor schema. Remove CSS only after all consumers are migrated. Quantity already uses plt-quantity-selector with transitional product-info bridge.
- WP-03.6: integration tests, Preview on four locales and mobile/desktop, merchant configurations, add-to-cart and checkout. Record evidence before marking verified.

Do not infer conformance from presence of the adapter or from a green harness alone. No changes to stage/main.
