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

## WP-03.5 — Title and price (cycle C13a)

`main-product` delegates its `title` and `price` blocks to two Shopify data adapters; schema, block types and settings are unchanged.

- `snippets/product-detail-title.liquid`: the h1 and the linked h2 both use the DS ProductDetail title style (`theme-headline-lg`, replacing the Dawn `h1` element/class sizes). The `product__title` wrapper and the h1/link pair are kept because they are the quick-add contract (`quick-add.css` hides the h1 and shows the link inside `quick-add-modal`); its spacing and link hiding still come from `section-main-product.css` until Quick View (C32) and the shell spacing move.
- `snippets/product-detail-price.liquid`: the selected variant mapped to the ProductDetail price markup (`plt-product-detail__price`, `plt-product-detail__compare`), DS badges (`d-badge` sold out, `d-badge-secondary` sale), unit price, volume-pricing range and note, and the taxes/duties/shipping note in `theme-meta` (the shipping link from the translation gets `d-link`). No Dawn `price*`, `caption*` or `rte` classes, so `component-price.css` cannot touch it; the section no longer loads that sheet. Screen-reader labels now say "Sale price" for the current price and "Regular price" for the compare-at price (Dawn labelled both "Regular price"). Dawn rules kept: no sale state with volume pricing, no compare-at price when only compare-at prices vary, `money_with_currency` when `settings.currency_code_enabled`.
- Shopify contracts kept: `#price-<section>` with `role="status"` (swapped by `product-info.js` from the Section Rendering response and hidden for unavailable combinations), `#Volume-Note-<section>`, and the `#product-form-installment-<section>` form with its variant id input and `payment_terms` (Shopify installments stay a third-party surface).

Bug fixed on the way: `component-price.css` (loaded by `main-product`, and site-wide by the header when predictive search is on) has `.price--on-sale .price__regular { display: none }`, and the current `snippets/price.liquid` puts the selling price inside `.price__regular`, so an on-sale PDP price rendered at zero width. The same rule still applies to cards, predictive search, `featured-product` and `glossary-related-products`, which keep `snippets/price.liquid` (noted on the `product-card` record for C30; `featured-product` moves in C13d).

Harness `pdp-title-price` renders both adapters with the Dawn PDP sheets loaded unlayered and checks at 375 and 1440 px: DS accent font and primary colour on the price, sale price visible, compare struck through, badges, labels, unit price, volume range and note, currency code, tax note in `theme-meta` with a `d-link`, installment form id and payment terms, DS display font and size on the title, the quick-add toggle; then runs VariantSelects + `product-info.js` Section Rendering (sold out → unavailable → regular) and checks the price swap, the hidden price for a missing combination and the installment variant id. `snippets/product-detail-price.liquid` is added to `GUARDED_FILES`.

Not verified: Shopify Preview; real Shop Pay installments rendering; markets with duties.

## WP-03.5 — Collapsible tab (cycle C13b)

`main-product` delegates its `collapsible_tab` block to the Shopify data adapter `snippets/product-detail-disclosure.liquid`; schema, block type and settings (`heading`, `icon`, `content`, `page`) are unchanged.

- Markup: the DS Faq / product-details disclosure anatomy (`renderers/liquid/faq.liquid`, `patterns.css` "FAQ / product details"): `.plt-faq` wrapper, native `<details class="d-collapse d-collapse-arrow theme-bordered">`, `<summary class="d-collapse-title">`, `<div class="d-collapse-content">` with the body in `plt-prose` (rich text, then the page content, as before). The heading stays an `h2` (falling back to the page title, escaped) with the DS `theme-label-bold` style; the daisyUI arrow replaces `icon-caret.svg`. The merchant icon (`icon-accordion`) keeps its 20 px box and gets `fill="currentColor"` and `aria-hidden` on the SVG, so it follows the text colour without the Dawn `.accordion .svg-wrapper` fill. No Dawn `accordion`, `summary__title`, `h4` or `rte` classes; only DS classes and utilities already in `theme.css` (no CSS rebuild).
- Shopify contracts kept: `Details-<block>-<section>` on the `<details>` and `ProductAccordion-<block>-<section>` on the panel right after the summary, so `global.js` still gives the summary `role="button"`, `aria-expanded` and `aria-controls` and closes it on Escape (`onKeyUpEscape`); `quick-add-hidden` and the editor attributes on the wrapper.
- `component-accordion.css` and `.product__accordion` rules in `section-main-product.css` stay loaded: the complementary-products block still uses them for its collapsible row (C13c).

Harness `pdp-disclosure` renders the adapter for three blocks (heading + icon + rich text; page-title fallback without icon; rich text + page content with an escaped heading) next to the unlayered Dawn PDP sheets and checks at 375 and 1440 px: DS label font/size/tracking/transform on the heading, plt-faq bottom rule, zero title inset, arrow, icon in the text colour, closed panel out of rendering; then runs the production `global.js` wiring and checks pointer toggle, Enter/Space, Escape with focus return, `aria-expanded`/`aria-controls`, the prose body and no overflow. `snippets/product-detail-disclosure.liquid` is added to `GUARDED_FILES`.

Not verified: Shopify Preview; the complementary-products collapsible row (C13c) and the `collapsible-content` section (C61) keep the Dawn accordion.

## WP-03.5 — Complementary products (cycle C13c)

`main-product` delegates its `complementary` block to the Shopify data adapter `snippets/product-detail-complementary.liquid` when the recommendations fit on one page (`recommendations.products_count` ≤ `products_per_page`, so one slide in Dawn terms). Both live templates (`product.lingerie-product`, `product.promocional-product`: collapsible row, 3 products, 3 per page, quick add) take this path. Schema, block type and settings are unchanged. Longer lists moved to the DS Carousel in C13e (below).

- Markup: the `aside` (complementary-products label, editor attributes) holds either the DS Faq / product-details disclosure of C13b (`.plt-faq`, `<details class="d-collapse d-collapse-arrow theme-bordered" open>`, `theme-label-bold` h2, merchant icon with `fill="currentColor"`) or, without the collapsible row, a `theme-headline-sm` h2. The products are `card-product` ProductCards in a DS ProductGrid (`plt-product-grid` with the column hint `--cols-2|3|4` from the number of products shown); the grid steps down in narrow columns (3-up in the desktop info column, one per row on phones as the DS 3-up grid does). The cards no longer get `horizontal_class`/`horizontal_quick_add`: those only hooked rules of the retired Dawn horizontal card, so the cards and their quick add now render like every other product grid. No Dawn slider, `complementary-*`, `accordion`, `h3`/`h4` or `list-unstyled` classes; only DS classes and utilities already in `theme.css` (no CSS rebuild).
- Shopify contracts kept: the `<product-recommendations>` host (classes, `data-url` with `limit` and `intent=complementary`, `data-section-id`, `data-product-id`), `Details-<block>-<section>` open by default and `ProductAccordion-<block>-<section>` on the panel, `image_ratio`, quick add (`quick-add.css`/`quick-add.js`) and `component-card.css` for the card (C30). `ProductRecommendations` in `global.js` kept the block only if the response contained a `slideshow-component`; it now looks for the `data-complementary-products` hook that both the DS and the legacy `aside` carry, so an empty response still removes the block.
- Legacy kept: a list longer than one page keeps the Dawn `slideshow-component` with `pagination_style` (dots/counter/numbers) and loads `component-complementary-products.css` only in that branch. The DS Carousel is a shell with prev/next buttons and no page indicator; inventing one locally would be a second visual system, so the gap is proposed as upstream card U4 (cycles plan).

Harness `pdp-complementary` renders the real `when 'complementary'` branch of the section with the real `card-product` for the live setup, a plain heading with two products and no quick add, a five-product list at two per page (legacy) and the first render before recommendations are performed; at 375 and 1440 px it checks DS label/headline typography, the open disclosure and its click/Enter toggle, the list reset, ProductGrid columns and rows, cards inside the column, quick add per setting and no overflow, then runs the production `ProductRecommendations` against those Section Rendering responses (DS and legacy kept, empty removed). `snippets/product-detail-complementary.liquid` is added to `GUARDED_FILES`.

Not verified: Shopify Preview; real recommendations from Shopify Search & Discovery; the card's quick add modal (C32); the legacy multi-page slideshow; `global.js` still wires `[id^="Details-"]` summaries only at page load, so the complementary summary (loaded later) relies on native `<details>` semantics as before.

## WP-03.5 — Complementary products over several pages (cycle C13e)

The multi-page list leaves the Dawn `slideshow-component`: every recommendation list now renders `snippets/product-detail-complementary.liquid`, and `assets/component-complementary-products.css` is deleted. Schema, block type and settings are unchanged. The live templates (3 products, 3 per page) still fit on one page and look as before.

- Markup: a list longer than `products_per_page` is the theme's DS Carousel shell (`snippets/ds-carousel.liquid`) with one full-width `plt-product-grid` per page (column hint from the page size, 2–4), previous/next buttons with chevron icons and the DS page indicator for `pagination_style` (`dots`, `counter`, `numbers`; the hooks of the DS Carousel contract, U4). Cards are the same vertical ProductCards as the one-page list, no longer Dawn's horizontal ones.
- Shopify contracts kept: the `<product-recommendations>` host, `component-card.css`, the quick view bridge, `Details-<block>-<section>`, `ProductAccordion-<block>-<section>`, the `Slide-<block>-<page>` ids with `role="group"`, `aria-roledescription` and "n of m" labels, and the translated labels (`general.slider.*`, `sections.slideshow.load_slide`). The old `Slider-<block>` id on the track is gone; nothing referenced it.
- Behaviour (`assets/plt-carousel.js`): the DS leaves paging to the consumer. Page buttons scroll to their page; scrolling updates `aria-current` or the counter; on a paged carousel one swipe turns one page. Previous/next wrap, as Dawn's slideshow did. `window.PltCarousel.scan(element)` wires carousels inserted after load and `ProductRecommendations` (global.js) calls it after Section Rendering; a carousel is wired once.

**Visible changes** (lists over several pages only): DS square buttons on the left with the indicator centred below them, instead of Dawn's single centred row; vertical cards; DS heading typography.

Harness `pdp-complementary` covers three paged setups (dots in the disclosure, counter under a plain heading, numbers at one per page) at 375 and 1440 px: page width, buttons, wrap, keyboard, page buttons, native scroll, swipe, and the carousel inserted by `ProductRecommendations`. `check-no-legacy` retires the sheet and bans the slideshow classes in `main-product`.

Not verified: Shopify Preview; real recommendations; a real touch device (the swipe is simulated with synthetic touch events); screen reader output; the quick view of a card on a page other than the first.

## WP-03.5 — Featured product (cycle C13d)

`featured-product` reuses the C13a price adapter and moves its view-details link to the DS; schema, block types and settings are unchanged.

- Price block: `snippets/product-detail-price.liquid` replaces `snippets/price.liquid`, the Dawn volume-pricing note and the `product__tax caption rte` note. The section no longer loads `component-price.css`, so the on-sale price is no longer hidden by `.price--on-sale .price__regular` (the bug C13a fixed on the PDP). The adapter gains a `placeholder` parameter for the editor without a product: Dawn's sample price (1999), no badge, unit price or installment form. The installment form now gets `id="product-form-installment-<section>"`, so `product-info.js` `updateVariantInputs` updates its variant id on every selection (the Dawn form had no id and kept the first variant for Shop Pay installments).
- View full details: `d-link d-link-hover theme-label-bold` with the inline `icon-arrow.svg` at `size-4` (`aria-hidden`), replacing Dawn `link product__view-details animate-arrow`. Kept: `href` to the product, `role="link"` + `aria-disabled` without a product. Layout change: Dawn floated the link right of a preceding share button and centred it in the no-media layout; the DS link follows the column flow (shell work, WP-03.5).
- Tax note: the adapter dropped the space between the taxes sentence and the shipping sentence ("Taxes included.Shipping …", also on `main-product` since C13a); fixed and asserted in both harness cases.
- Not moved: the `title` block keeps `heading_size` (`h2`/`h1`/`h0`/`hxl`/`hxxl`) on Dawn heading classes. Mapping five heading sizes to the DS scale is upstream card U1; flattening them to the ProductDetail title would drop an editor setting. `text`, `sku`, `share`, `rating` and `icon-with-text` stay Dawn, as on `main-product` (no C13 card yet). The section stays `partial`; `check-no-legacy` gets a narrow guard (no `component-price.css`, no `render 'price'`, no Dawn view-details or tax-note classes).

Harness `featured-product-price` renders the real info column of the section (block loop and view-details link) with `text`/`title`/`price`/`sku`/`variant_picker` blocks next to the unlayered Dawn sheets (section-main-product, section-featured-product, component-volume-pricing, and component-price.css as loaded by the header) and checks at 375 and 1440 px: sale price visible, compare struck through, DS badge, accent font and primary colour, tax note in `theme-meta` with a `d-link` and the sentence space, installment form id and payment terms; the editor placeholder (sample price, no badge, no installment form, disabled link); the view-details link against a DS link probe (colour, font, weight, underline, hover) with a 16 px arrow inside the column; then VariantSelects + `product-info.js` Section Rendering (sold out → unavailable → regular): price swap, hidden price for a missing combination, installment variant id following the selection, no overflow.

Not verified: Shopify Preview; real Shop Pay installments; the section with a 3D model or several media (C12b covers the gallery); the no-media layout.

## Status — reviewed at `376fbbd`

Implementation includes 3.1, 3.2, 3.3a–e (C10/C11 variant bridge), the quantity frame, gallery adapter and media handling (C12a–c), title and price (C13a), disclosure (C13b), complementary products (C13c/C13e), and featured-product price and details link (C13d). C12c maps stacked/columns and mobile hide/columns to the DS gallery; C13e moves multi-page recommendations to the DS Carousel. The earlier C12b and C13c descriptions above record their historical intermediate state, not the current switch-over.

The pin in `package.json` and `package-lock.json` at this revision is `00b5c04a9b173d457ea778d7756bc96bb3660a40`. Remaining PDP blocks, shell, merchant settings and legacy dependencies require consumer-by-consumer review against current code; earlier cycle notes are not a current exhaustive inventory. No PDP component is `verified`; Shopify Preview mapped to the integrated revision and real commerce/media interactions remain required.

R11 (2026-12-07): `assets/component-show-more.css` deleted (no consumers). The "show more" button of the volume pricing list keeps `component-volume-pricing.css` and `show-more.js`; the `pdp-title-price` harness asserts the retirement.

R23 (2026-12-08): `assets/icon-copy.svg` deleted (no consumers). The share button keeps `share-hub-icon.svg`, also on its copy control; the `main-product-pdp-shell` harness asserts the retirement.

R24 (2026-12-08): `assets/icon-minus.svg` deleted (no consumers). Quantities render `plt-quantity-selector`, which draws its own buttons; the `main-product-quantity` harness asserts the retirement.

R27 (2026-12-08): `assets/icon-share.svg` deleted (no consumers). The share button keeps `share-hub-icon.svg`; the `main-product-pdp-shell` harness asserts the retirement.

R28 (2026-12-11): `assets/icon-3d-model.svg` deleted (no consumers since C12c removed the Dawn thumbnails). No icon setting offers `3d_model`; the `pdp-gallery-media` harness asserts the retirement.

R29 (2026-12-11): `assets/icon-zoom.svg` deleted (no consumers since C12c removed the Dawn media modal opener). No icon setting offers `zoom`; the same harness asserts the retirement.

C13e (2026-12-11): complementary products over several pages on the DS Carousel with the page indicator of `pagination_style`; `assets/component-complementary-products.css` deleted. Of 3.5, only the blocks and the PDP shell listed above remain.

## WP-03.4 — Layout modes and legacy gallery retirement (cycle C12c, 2026-12-11)

U3 (in the DS pin since #238) gives `<plt-product-gallery>` the `layout` (`thumbnail`, `thumbnail_slider`, `stacked`, `columns`) and `mobile-layout` (`show`, `hide`, `columns`) attributes, the same values as the section settings `gallery_layout` and `mobile_thumbnails`. The adapter passes them through, so `main-product` always renders it. Where every media is shown as a grid (desktop stacked/columns, mobile hide/columns) the selected variant's media is rendered first, as the Dawn gallery did, and a variant change takes the server-rendered gallery because the slide order differs. A single media always uses the default frame. `sizes` follow the number of columns.

Deleted: `snippets/product-media-gallery.liquid`, `product-thumbnail.liquid`, `product-media-modal.liquid`, `product-media.liquid`, `assets/media-gallery.js`, `product-modal.js`, `magnify.js`; the `component-slider.css` load of `main-product`; the legacy branch of `product-info.js` `updateMedia` and the modal / magnifier hooks of `theme-editor.js`. The `product-gallery` record is `migrated` and guarded. Schema and templates are unchanged.

Visible changes (`product.lingerie-product`, `product.promocional-product`): DS square frames and lightbox/hover zoom; the DS grid has no gap between tiles; on phones `mobile_thumbnails: hide` stacks every media instead of the Dawn swipe slider with counter; `media_fit`, `constrain_to_viewport` and the sticky media column of `enable_sticky_info` no longer apply (as already on `product.json`); the 3D "View in your space" button is offered once, for the first model.

Left for WP-10: the unreferenced `product__media-*` and thumbnail rules of `section-main-product.css` and `.media-modal` in `base.css`. Not verified: Shopify Preview; touch devices; real model viewer and XR; quick view of a grid-layout product.

## WP-03 — Section surfaces (cycle C80h, 2026-12-11)

`main-product`, `featured-product` (the section and the box it holds) and `quick-order-list` set `data-plt-surface` through `snippets/_plt-surface.liquid` on their `color-*` wrappers (C80a mapping; the class stays for gradients and the Dawn CSS until C80k, exception EX-1). The bulk quick add modal takes the surface on its content panel. In `buy-buttons` the error alert sits on a nested `base` surface, and `pickup-availability.js` copies `data-product-page-surface` to the drawer it moves to `<body>`.

The size guide and share triggers are Dawn link-styled controls that read the scheme link colour. On a solid surface (`inverse`, `accent`, `info`) they take `text-base-content`, the one ink of the surface (`_plt-surface` with `ink_class: true`); on `base` and `muted` they keep the merchant link colour.

Visible changes on the product templates in use (`scheme-1`, `scheme-2`): `muted` / `base` surface and no more Dawn 75 % text opacity. Found and left alone: the `scheme-1` link colour is about 3.4:1 on a light ground; the quick order list total bar keeps the scheme colour from 990 px (`quick-order-list.css`); the multi-variant bulk quick add never loads its list because the `bulk-quick-order-list` section that `global.js` fetches is not in the theme.

Harness: `product-page-surfaces` (new), `product-card-quick-add`. Not verified: Shopify Preview.
