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


## WP-03.2 — Purchase controls (first increment)

PR #76 merged at `ddaaaa840d20f5147565a067e854f7a3738e5045`, [CI](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47185491930) PASS. Description Preview remains pending.

Buy-buttons now uses DS d-btn/d-btn-primary/d-btn-outline and d-alert/d-alert-error. Existing product-form, product submit ID, name=id, quantity rules, Shopify form, recipient and dynamic checkout contracts are preserved. Quantity-rule soldout is calculated before rendering the form and button. AJAX integration keeps legacy quick-add selector fallback, prevents disabled submissions, and sets aria-busy during the request. Error wrapper is a data hook, not Dawn error presentation. The existing loading spinner remains temporarily, with in-flow placement; product-form__submit/buttons layout, pickup availability and recipient styles are still transitional. No vendored or local CSS changes. Sticky Buy Bar is not substituted for a Shopify product form.

Harness tests available/soldout/minimum/backorder/unavailable/placeholder/express states and mocked cart submit success/error, duplicate prevention, busy state, and responsive overflow. Mocked payment button and cart are not live Shopify evidence. Gift-card/checkout/pickup and real stock/market tests remain required in Preview. WP-03.2 remains partial until shared loading presentation and remaining dependencies are verified.

### Harness correction — PR #77

The first purchase harness run rendered an empty form (42/43 cases passed). LiquidJS 10.30.1's renderTemplates without an emitter creates its own buffer and returns it; the old Shopify form shim discarded that return value. The shim also read a nonexistent tagToken.hash, losing form IDs/classes. Fix the shared harness to render nested templates into the existing emitter and evaluate named Shopify form attributes in context. Add a regression probe and assert real form IDs/data-type in the purchase test. No production Liquid, JS or CSS changes in this correction. The stronger harness may expose previously masked cases; retain all assertions and investigate any CI failures. Full CI pending.


## WP-03.3a — Plain variant dropdown

PR #77 merged at `17c16b07fdda18fe75e52ac3518593c5926ccc7a`; [CI](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47187004428) PASS (43/43 harness cases, Theme Check 5/362). The corrected harness preserves Shopify form bodies.

Replace plain dropdown's Dawn select/label/extra caret with d-select w-full and theme-label-bold. Preserve variant-selects, product-form association, data-option-value-id, data-product-url, selected state, unavailable options and selected-variant JSON. Escape option names and labels; use normalized option value name. Keep swatch dropdown and pill modes on existing markup until shared contracts cover their behavior. No changes to generated CSS or vendor files. New harness renders real snippets and executes production VariantSelects class with mocked publish to verify multiple option IDs, cross-product URL, responsive layout and single-variant fallback. Shopify Section Rendering and high-variant behavior remain unverified in Preview. Do not declare full Variant Picker migrated. Next increments: swatch/pill states and accessible labels; bridge server-authoritative option selections to upstream DS contract, including combined listings.

The available browser Preview was readable as text only; no computed CSS, interaction or deployed commit identity could be established.


## WP-03.3b — Native DS radio pills

PR #78 merged at `7d4e2355f9d8f469bf001dd2302f327422bb0abb`; [CI](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47187772460) PASS (44/44 harness, Theme Check 5/362). Replace Dawn pill label visuals with daisyUI d-btn native radio inputs, using the installed DS's checked state and aria-label presentation. Preserve fieldset grouping, names, option IDs, product URLs, form association and checked state. Unavailable option labels use the existing Shopify translation; do not disable these inputs because server-authoritative option selection may resolve another combination. Narrow the existing legacy clipping selector to exclude d-btn radios; no new local visual styling or generated CSS changes. Retain old pill rules until consumer inventory confirms safe removal.

Harness renders the real snippet and exercises production VariantSelects, keyboard selection, unavailable option selection, selected style difference, cross-product URL, mobile/desktop overflow. CI pending; no live Section Rendering or Preview verification. Swatch modes and full shared WC bridge remain open.

### Correction of nested Liquid render scope — PR #79

[CI 47188419368](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47188419368) passed all static gates, but harness 44/45 failed: radio option IDs lost the section prefix and form IDs became product-form-. Nested render isolates its local variables in LiquidJS, and the old options snippet reconstructed the form ID from an implicit section object. Pass section_id and the caller's actual product_form_id explicitly to all three option rendering paths. Keep a fallback for old direct consumers. Tests now assert unique prefixed IDs and real browser form association for radio controls, plus dropdown option IDs. No change to the DS styles or CI limits. Full CI pending.

## WP-03.3c — Radio swatch migration and DS adoption

PR #79 merged at `ef01cfd53eb4782494e6905a1017178020087fe6`; [CI post-merge](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47189182026) PASS. DS [PR #28](https://github.com/PlayLoveToys/PLT-design-system/pull/28) merged at `1eb678e2996e4d9edcb086f7f687fea6a922e07d` (tested tree identical). The current theme pin remains 5e710b6 until generated adoption commit. Temporary workflow restricted to feature/wp-03-swatch-adoption builds the approved pin in isolation, validates all gates and publishes only generated package/adapter/CSS changes to that feature branch. Remove the workflow and obtain ordinary CI on the resulting head before ready/merge. No production deployment.

Radio swatches use shared plt-swatch plus existing DS variant-picker/button classes. Map Shopify image dimensions, normalized focal percentages, shape, accessible labels and selected/unavailable state. Preserve native inputs, form association and option IDs/URLs; do not disable unavailable choices. JS updates the selection presentation and publishes the existing Shopify event. Missing swatch media falls back to text. The swatch dropdown retains legacy presentation until its live preview update is migrated. Shared server-authoritative WC bridge remains pending. New harness tests actual Liquid, computed shape/focal CSS, keyboard, cross-product selection, form association and responsive overflow. Pending CI and live Preview; do not mark verified or change baselines.

### Adoption CI correction — PR #80

Initial candidate [run 47190917994](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47190917994) compiled/synchronized DS 1eb678e and passed Theme Check (5 errors / 362 warnings) and all static gates. Harness 45/46 failed because the no-swatch branch rendered an empty swatch: comparing nil to blank is not portable between Shopify Liquid and LiquidJS. Track an explicit boolean set only by a real image or color; pass empty strings for optional presentation fields. Preserve the text-only choice and strengthen browser assertions for color-only, image and missing swatch. Ordinary [run 47190917811](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47190917811) used old pin 5e710b6 and reported exactly three UnrecognizedRenderSnippetArguments warnings (shape, image_focal_x, image_focal_y); candidate with new pin passes unchanged baseline. Do not raise baseline or waive these checks. Publish generated pin only after candidate tests pass; remove temporary workflow and rerun ordinary CI before merge. Preview remains pending.

### Canonical selected-value typography — PR #80

Candidate [run 47266203529](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47266203529) passed all static gates (Theme Check 5/362) and previous missing/colour/image swatch assertions; harness 45/46 now fails at the last selected-value assertion on mobile (rendered OTHER instead of Other). The label inherited the uppercase theme-label-bold transform because the integration omitted the canonical DS plt-variant-picker__current class (text-transform:none, font-weight:400). Apply the existing DS class; keep the visible-text assertion and add exact DOM value and computed text-transform assertions. No local CSS, no lowered thresholds, no skip. Ordinary CI remains blocked by the old pin until candidate passes and publish succeeds.

### WP-03.3c integration and workflow cleanup

PR [#80](https://github.com/PlayLoveToys/PLT-liquid-theme/pull/80) integrated on `dev-ai` at `c8f191800b0ad9b9c7e5a21cca298b7d4a130fe2`; `package.json` and the lockfile both pin `1eb678e2996e4d9edcb086f7f687fea6a922e07d`. [Ordinary PR CI](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47268033049) passed, including the snippet harness. Remove the temporary adoption workflow and its write grant; ordinary CI remains unchanged. Shopify Preview is not verified; require a preview mapped to the integrated revision before recording a visual pass.

## Quantity selector frame (dev-ai Preview finding)

Desktop QA on the `dev-ai` Preview at `a17e293` showed a second, offset frame around the PDP quantity control. `main-product` added `class=\"quantity\"` to the `plt-quantity-selector` host, so Dawn's `.quantity` box and pseudo-element borders (plus the mirror rule in `section-main-product.css`) were drawn around the DS control. Remove the class, as `featured-product` already does, delete the mirror rule and guard the host attributes in `check:no-legacy`. The control keeps the DS height; no local CSS. `quantity-input.liquid` still uses the class for quick-order and bulk add, which have dependent Dawn CSS and no active template found; handle it separately. Merged in PR #94; Preview recheck pending.

## WP-03.3e — Variant Picker contract bridge (cycle C10)

The migrated Shopify option modes (radio swatches, native DS pills, dropdown and swatch dropdown) now publish the DS VariantPicker event. After product-info.js resolves a same-product selection through Section Rendering and has updated the picker, URL, form variant id, price and the Shopify `variantChange` pub/sub event, the live `<variant-selects>` dispatches `plt:variant-change` (bubbling, composed) with the contract payload `{ variantId, variant, available, selectedOptions, previousVariantId }`. `variant` is normalized to the contract shape `{ id, options, available, title }` from the server-rendered `data-selected-variant` JSON; ids are strings, an unavailable combination gives `variantId: null`, `variant: null`, `available: false`. `selectedOptions` (`[{ name, value }]`) comes from the server-rendered selection, read through a new `data-plt-option-name` hook on each option group. Prices, media and inventory stay on the Shopify event. No event on page load. Option value IDs, form association, URLs, schema and section/block IDs are unchanged; no CSS or synchronized artifact changes.

Harness `pdp-variant-bridge` runs the production VariantSelects and product-info.js against Section Rendering responses rendered from the real snippet: sold-out, non-existent and available combinations for both layouts, exact payloads, one DS event per selection, emission from the connected updated picker after the form id update, and the unchanged Shopify event order.

C11 extends the bridge to combined listings and high-variant products: when the selected option value belongs to a sibling product (`data-product-url`), `handleSwapProduct` swaps the section fragment (featured-product) or the whole `<main>` plus title and URL (main-product), and the swapped-in, connected `<variant-selects>` then emits `plt:variant-change` with the sibling product's resolved variant and the pre-swap `previousVariantId`. No Shopify `variantChange` is published on swaps (Dawn contract unchanged). Same-product selections on products with several option groups keep the C10 path, with `selectedOptions` in option order and every selected option value id in the `option_values` request parameter. Harness `pdp-variant-combined` covers full-page and section swaps in both directions and a 3-option, 192-combination product, including an unavailable combination.

Not covered: the opposite direction (a rendered `<plt-variant-picker>` driving VariantSelects needs an option-value-id mapping the contract does not carry; it belongs with the renderer replacement) and Shopify Preview.

## WP-03.4 — Product gallery adapter (cycle C12a)

New Shopify data adapter `snippets/product-gallery.liquid` renders the DS ProductDetail gallery: `<plt-product-gallery class="plt-product-detail__gallery">` with one `[data-plt-gallery-slide]` per media (`data-media-id` = Shopify media id) and one `[data-plt-gallery-thumb]` tab per slide, the thumbnail track and its prev/next buttons, the no-JS `[data-plt-fallback]` list and, unless zoom is `none`, the zoom opener and `dialog[data-plt-gallery-lightbox]`. The synchronized `plt-product-gallery` snippet takes normalized media objects that Shopify Liquid cannot build, so the adapter writes the contract markup and hooks itself from `product.media`, as the DS contract allows (media markup stays in the frontend; the element owns selection, zoom, lightbox and track). Only DS classes and existing utilities; no local CSS, no synchronized artifact changes.

Mapping: images with `srcset` (246–1946 px, capped at the source width, plus the source width), `sizes`, intrinsic `width`/`height`, alt falling back to the product title; Shopify video through `video_tag` (controls, `preload: metadata`, 1946 px poster, loop setting; Shopify writes the sources); external video through `external_video_url` (YouTube with `enablejsapi=1` so the element can pause it; loop adds `playlist`). The selected variant's featured media is selected (`selected-index`), otherwise the first non-model media. `hide_variants` drops other variants' images like the legacy gallery; `limit: 1` (featured-product) renders only the selected media. `image_zoom`: lightbox → opener + lightbox, hover → plus `[data-plt-gallery-zoom]`, none → plain image. Labels reuse existing translations (`products.product.media.*`, `general.slider.*`, `accessibility.close`).

Harness `pdp-gallery-media` renders the real snippet from Shopify-shaped media and drives the bundled element at 375 and 1440 px: initial selection, thumbnail click and Arrow/Home/End keys, `plt:gallery-change` with `mediaId`, `selectMedia(id)`, lightbox open/Escape/focus return, fallback retired after upgrade, square DS frame, no overflow, no page errors.

Not switched over yet: `main-product` and `featured-product` keep `product-media-gallery` until C12b proves parity — 3D models/XR (excluded from the adapter) and the variant media change (`product-info.js` `updateMedia` still targets `media-gallery`; the DS path is `selectMedia(featured_media.id)`). Open for C12b: the `stacked`/`columns` gallery layouts (used by `product.lingerie-product`) and `mobile_thumbnails: hide` have no DS Product Gallery variant; keep the legacy gallery for them or open a U card. Not verified: Shopify Preview.

## WP-03.4 — 3D models, variant media and switch-over (cycle C12b)

The adapter now renders 3D models. A model slide is a deferred `<product-model>` (the existing Shopify loader in `product-model.js` over `DeferredMedia` from `global.js`): the poster image plus a DS `d-btn` "3D" button (`Deferred-Poster-<gallery_id>-<media id>`, label `products.product.media.play_model`) and a `<template>` with Shopify's `media_tag` (`image_size: '1946x'`, `toggleable`, as before). On click the viewer is appended and focused, Shopify's `model-viewer-ui` feature loads, and `product-model.js` removes the poster pieces and lets the viewer fill the DS frame (`block w-full h-full`) — only inside `plt-product-gallery`; the legacy gallery is unchanged. Model thumbnails use `products.product.media.load_model`. One "View in your space" button (`d-btn d-btn-outline d-btn-block`, Shopify `data-shopify-xr` attributes for the first visible model) sits in a `[data-plt-xr]` wrapper that stays `hidden` until Shopify XR removes `data-shopify-xr-hidden` (AR-capable devices); `product-model.js` keeps it in sync with a MutationObserver. When no featured media exists the first non-model media is selected, else the first media (a model-only product now renders).

Variant media change: `product-info.js` `updateMedia` hands DS galleries to `updateDesignSystemGallery`. If the Section Rendering response has the same slide ids, the live gallery calls `selectMedia(featured_media.id)`; if the set differs (`hide_variants`, featured-product's single media) the server-rendered gallery replaces it (it already selects the variant's media), the XR wrapper is synced and `ShopifyXR.setupXRElements()` runs again. The legacy path is untouched.

Switch-over: `featured-product` always renders the adapter (`limit: 1`). `main-product` renders it when `gallery_layout` is `thumbnail`/`thumbnail_slider` and `mobile_thumbnails` is `show` (today `templates/product.json`); `sizes` follow `media_size`. With the DS gallery, the legacy media modal, `media-gallery.js` and `product-modal.js` are not rendered or loaded. Decision for the open layouts: keep the legacy gallery for `stacked`/`columns` (`product.lingerie-product`) and for mobile thumbnails `hide`/`columns` (`product.promocional-product`). The DS Product Gallery is one frame plus a thumbnail track, with no grid or thumbnail-less mobile variant; inventing one locally would be a second visual system, so the gap is proposed as upstream card U3 (see the cycles plan). Not carried to the DS path: `media_fit`, `constrain_to_viewport` (the DS frame governs) and the sticky media column of `enable_sticky_info` (shell work, WP-03.5).

Harness: `pdp-gallery-media` adds the model slide, poster → viewer through the production `product-model.js`, XR visibility and the switch-over rules (sections and the three product templates); `pdp-gallery-variant-media` runs VariantSelects + `product-info.js` Section Rendering at 375 and 1440 px for same slides (gallery kept, `selectMedia`), `hide_variants` (replaced, upgraded, thumbnails/model/XR working) and `limit: 1`.

Not verified: Shopify Preview; real `model-viewer`/Shopify XR on devices; quick add rendering the DS gallery inside its modal; combined-listing swaps (they replace the whole section, so the server-rendered gallery comes with it).

## Status — 2026-12-06

Done: 3.1, 3.2, 3.3a–d, 3.3e bridge (C10 + C11 combined listings and high-variant products), quantity frame, 3.4 gallery (C12a adapter, C12b models/XR, variant media and switch-over; stacked/columns and mobile hide/columns stay legacy pending U3). Current DS pin is `920198b`. Next: 3.5 (C13a–d). No PDP component is `verified`; a Preview mapped to the integrated revision is still required.
