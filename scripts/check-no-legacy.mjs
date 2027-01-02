#!/usr/bin/env node
/**
 * Anti-regression: retired Alpine cart assets, Alpine.store/$store, and (optionally) Bulma.
 *
 * Bulma markup rules when LEGACY_ENFORCE_BULMA=1 (on in CI after #38).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const RETIRED_ASSET_FILENAMES = [
  'cart-store.js',
  'alpine-product-card.js',
  'alpine-bundle.js',
  'b-style.css',
  'b-style.source.css',
  // R1: Dawn sheet of sections/rich-text.liquid, without consumers since C60b.
  'section-rich-text.css',
  // R2: Dawn sheet of image-with-text and multirow, without consumers since C43.
  'component-image-with-text.css',
  // R3: Dawn sheet of sections/contact-form.liquid, without consumers since C72.
  'section-contact-form.css',
  // R4: Dawn sheet of sections/slideshow.liquid, without consumers since C42.
  'component-slideshow.css',
  // R5: Dawn cart page sheet, without consumers (the cart page is on DS anatomy since C50).
  'component-cart.css',
  // R6: Dawn cart line sheet, without consumers (only a commented-out link in layout/theme.liquid named it).
  'component-cart-items.css',
  // R7: Dawn cart totals sheet, without consumers (totals are on the DS CartSummary since C50).
  'component-totals.css',
  // R8: Dawn cart discounts sheet, without consumers (discounts render inside the DS CartSummary since C50).
  'component-discounts.css',
  // R9: Dawn pagination sheet, without consumers (snippets/pagination.liquid delegates to plt-pagination).
  'component-pagination.css',
  // R10: Dawn progress bar sheet, without consumers (snippets/progress-bar.liquid is styled by the same rules in base.css).
  'component-progress-bar.css',
  // R11: Dawn "show more" button sheet, without consumers (the volume pricing list of the PDP is styled by component-volume-pricing.css).
  'component-show-more.css',
  // R12: Dawn payment icon list sheet, without consumers (the footer lists payment icons with utilities since #110).
  'component-list-payment.css',
  // R13: Dawn video modal sheet, without consumers (sections/video.liquid plays inline; R34 retired its video-section.css).
  'component-modal-video.css',
  // R14: image grid section sheet, without consumers (no section, block or template uses its image-grid classes).
  'section-image-grid.css',
  // R15: deprecated font loading sheet, without consumers (theme.liquid stopped loading it; no file adds the fonts-loaded class).
  'font-loading.css',
  // R16: Dawn multicolumn sheet, without consumers since C44b (both sections render snippets/ds-multicolumn.liquid).
  'section-multicolumn.css',
  // R17: Dawn quick add modal script, without consumers since C32 (`standard` uses plt-quick-view-bridge.js; `bulk` uses modal-dialog and quick-add-bulk.js).
  'quick-add.js',
  // R18: Dawn cart page script, without consumers (the lines are <plt-cart-line> and plt-cart-drawer-bridge.js owns the mutations).
  'cart.js',
  // R19: empty Dawn constants script, without consumers (snippets/_global-constants.liquid defines the constants inline).
  'constants.js',
  // R20: Dawn empty cart icon, without consumers (the header paints one inline bag glyph in every cart state).
  'icon-cart-empty.svg',
  // R21: Dawn filled cart icon, without consumers (same inline bag glyph).
  'icon-cart.svg',
  // R22: Dawn small close icon of the active facet pills, without consumers (filters render plt-filter-bar).
  'icon-close-small.svg',
  // R23: Dawn copy icon of the share button, without consumers (snippets/share-button.liquid paints share-hub-icon.svg).
  'icon-copy.svg',
  // R24: Dawn minus icon of the quantity buttons, without consumers (quantities render plt-quantity-selector).
  'icon-minus.svg',
  // R25: Dawn pause icon of the slideshow autoplay button, without consumers (sections/slideshow.liquid has no autoplay).
  'icon-pause.svg',
  // R26: Dawn plus icon of the quantity buttons, without consumers (quantities render plt-quantity-selector).
  'icon-plus.svg',
  // R27: Dawn share icon of the share button, without consumers (snippets/share-button.liquid paints share-hub-icon.svg).
  'icon-share.svg',
  // C13e: Dawn complementary products sheet, without consumers (every page renders product-detail-complementary).
  'component-complementary-products.css',
  // C12c: the Dawn PDP gallery (media-gallery, its media modal and hover magnifier); every gallery is snippets/product-gallery.liquid.
  'media-gallery.js',
  'product-modal.js',
  'magnify.js',
  // C22b: Dawn localization forms, without consumers (header, drawer and footer render ds-market-selector).
  'localization-form.js',
  'localization-country-flags.js',
  'component-localization-form.css',
  // R28: Dawn 3D model badge icon of the gallery thumbnails, without consumers since C12c.
  'icon-3d-model.svg',
  // R29: Dawn zoom icon of the media modal opener, without consumers since C12c.
  'icon-zoom.svg',
  // R30: Dawn list menu sheet, without consumers since C22da (the header menus are DS d-menu and plt-megamenu).
  'component-list-menu.css',
  // R31: Dawn customer pages sheet, without consumers since C73 (main-order was the last loader).
  'customer.css',
  // C22c: the Dawn header drawer sheet and its compat sheet (EX-2); the drawer is the DS Navbar modal drawer.
  'component-menu-drawer.css',
  'plt-header-nav-compat.css',
  // R32: overlay-nav parity sheet of the DS Carousel; rules moved to styles/global.css (EX-3 closed).
  'plt-carousel-compat.css',
  // C74: Dawn newsletter sheets; aa-newsletter / aa-email-signup / email-signup-banner are on the DS Newsletter
  // anatomy and no file loads these sheets anymore.
  'component-newsletter.css',
  'newsletter-section.css',
  'section-email-signup-banner.css',
  // R33: search orphans of C34, zero consumers (filename + main selectors grepped; search-form.js was the last
  // loader in _global-scripts-defer.liquid; the DS bundle styles its own predictive-search classes via theme.css).
  'component-search.css',
  'main-search.js',
  'search-form.js',
  'predictive-search.js',
  'component-predictive-search.css',
  // R34: sheets orphaned by C63 (main-article/page/video moved to the DS); zero consumers of the filename and of
  // their main selectors (video-section__*, page-title/page-placeholder/main-page-title, article-template__*).
  'video-section.css',
  'section-main-page.css',
  'section-blog-post.css',
  // R35: Dawn slider sheet, without consumers since C12c/C33a/C42 (the PDP gallery, featured-collection and
  // featured-blog render the DS Carousel); the .slider--* nowrap parity lives in styles/global.css (theme.css).
  'component-slider.css',
];

/** Retired non-asset files (sections); the `plt-` lookbehind keeps plt-predictive-search.* references valid. */
const RETIRED_FILES = [
  // R33: Dawn predictive-search section, not rendered since C34.
  'sections/predictive-search.liquid',
];

const SKIP_DIR_NAMES = new Set([
  'node_modules',
  '.git',
  'tools',
  'ci',
  'docs',
]);

const THEME_SCAN_DIRS = ['assets', 'blocks', 'layout', 'sections', 'snippets', 'templates'];

const ALPINE_STORE_PATTERNS = [
  /\bAlpine\.store\b/,
  /\$store\./,
  /\$store\[/,
];

/**
 * Migration ratchet: add a file here once it is migrated to the design system.
 * Each pattern describes what must never come back.
 */
const DAWN_IN_MIGRATED = /(?:section|component)-[\w-]+\.css|multicolumn-card|class="button\b/;
// C44a: multicolumn on the DS Carousel (ds-carousel, plt-carousel--grid-lg) and the five-size headline scale; no
// Dawn SliderComponent, page-width, scroll animations, rte / inline-richtext, Dawn heading sizes or aria-disabled links.
const DAWN_IN_MULTICOLUMN = new RegExp(
  `${DAWN_IN_MIGRATED.source}|<slider-component|slider-counter|aria-disabled|class="[^"]*(?<![\\w-])(?:page-width|scroll-trigger|animate--[\\w-]+|rte|inline-richtext|h0|hxl|hxxl)(?=[\\s"])`,
);
const GUARDED_FILES = {
  // C22b: country and language selectors on ds-market-selector. C22da: no Dawn sheet or menu CSS in the section.
  // C22db: cart bubble and search drawer on DS classes. C22dc: grid and logo in utilities; no raw <style>, Dawn
  // page-width / heading / visibility classes or header BEM modifiers.
  'sections/header.liquid':
    /<localization-form\b|render\s+['"](?:country|language)-localization['"]|<link\s[^>]*rel="stylesheet"|stylesheet_tag|<style\b|(?<![\w-])(?:\.list-menu|cart-count-bubble|page-width|header__heading[\w-]*|header--[a-z][\w-]*|drawer-menu|small-hide|medium-hide|large-up-hide|visually-hidden|focus-inset|motion-reduce|(?<![<\/])h[0-6](?=["' ]))(?![\w-])/,
  'snippets/header-search.liquid': /search-modal__|modal__(?:content|toggle|close-button)(?![\w-])|(?:section|component)-[\w-]+\.css/,
  // C22c: DS Navbar modal drawer and d-menu, never the Dawn drawer classes.
  'snippets/header-drawer.liquid': /<localization-form\b|render\s+['"](?:country|language)-localization['"]|<menu-drawer\b|menu-drawer__|list-menu|(?<![\w-])link--text(?![\w-])|(?:section|component)-[\w-]+\.css/,
  'sections/footer.liquid': /(?:section-footer|component-(?:newsletter|list-menu|list-social|list-payment))\.css|field__|list-menu__item|plt-gradient-background|<localization-form\b|render\s+['"](?:country|language)-localization['"]/,
  'snippets/social-icons.liquid': /list-social/,
  // C12c: the DS Product Gallery adapter, never the Dawn gallery or media classes.
  'snippets/product-gallery.liquid': /<(?:media-gallery|slider-component|modal-opener|deferred-media)\b|global-media-settings|product__media|class="button\b|(?:section|component)-[\w-]+\.css/,
  // C44a, C44b: multicolumn and multicolumn-2x2 share snippets/ds-multicolumn.liquid.
  'sections/multicolumn.liquid': DAWN_IN_MULTICOLUMN,
  'sections/multicolumn-2x2.liquid': DAWN_IN_MULTICOLUMN,
  'snippets/ds-multicolumn.liquid': DAWN_IN_MULTICOLUMN,
  // C63: main-article on the DS (plt-container, theme-headline-*, plt-prose, d-alert, d-label + d-input /
  // d-textarea, d-btn, d-link) with the comment-form contracts (ids, aria, pagination, anchors) unchanged; no Dawn
  // blog-post sheet, article-template__ / form__message / form-status / svg-wrapper / status icons, Dawn heading,
  // page-width, rte, scroll animations or alert/button/field classes. The padding {% style %} of sibling sections stays.
  'sections/main-article.liquid':
    /(?:section|component)-[\w-]+\.css|article-template__|form__(?:message|status)|form-status|svg-wrapper|icon-(?:error|success)\.svg|circle-divider|caption-with-letter-spacing|background-secondary|class="alert|field__(?:input|label)|class="button\b|class="[^"]*(?<![\w-])(?:page-width[\w-]*|rte|scroll-trigger|animate--[\w-]+|h[0-6])(?=[\s"])/,
  // C63: page on the DS narrow container + headline scale + plt-prose (mirror of main-page C60a); the padding
  // {% style %} stays. No Dawn page sheet, page-width, rte, page-title / page-placeholder, scroll animations or
  // heading-size classes.
  'sections/page.liquid':
    /(?:section|component)-[\w-]+\.css|<style\b|class="[^"]*(?<![\w-])(?:page-width[\w-]*|h[0-6]|rte|page-title|scroll-trigger|animate--[\w-]+)(?=[\s"])|page-placeholder|placeholder\b/,
  // C63: video inline on the base.css media box (deferred-media media ratio global-media-settings + inline
  // --ratio-percent) with component-deferred-media.css kept (shared with the PDP); video-section.css dropped. No
  // video-section classes/sheet, title-wrapper, inline-richtext, page-width, gradient, scroll animations or
  // heading-size classes.
  'sections/video.liquid':
    /video-section|title-wrapper|inline-richtext|class="[^"]*(?<![\w-])(?:page-width|gradient|scroll-trigger|animate--[\w-]+|h[0-6])(?=[\s"])/,
  // C63: collection SEO FAQs on the DS Faq anatomy (plt-faq + d-collapse, plt-prose answers); no rte or Dawn
  // heading-size classes.
  'snippets/_collection-seo-faqs.liquid': /class="[^"]*\brte\b|class="[^"]*(?<![\w-])h[0-6](?=[\s"])/,
  'snippets/buy-buttons.liquid': /button--(?:primary|secondary|full-width)|class="product-form__error-message-wrapper"/,
  'snippets/product-description.liquid': /(?:section|component)-[\w-]+\.css|class="[^"]*\brte\b/,
  // C80kc: EX-1 closed, no per-scheme surface/text branch. 2026-12-20 (4 decisiones de Alejandro):
  // allowlist de tokens --plt-* que el snippet puede emitir en :root — los históricos page-width y
  // merchant-buttons-*, más los aprobados font-display/font-accent, radius-box, border-width,
  // shadow-*-offset y los semánticos color-(info|success|warning|error)(-content). Cualquier otro
  // --plt-… (p. ej. color-primary/secondary/accent, font-body, radius-field, border-color) sigue
  // prohibido, igual que scope == 'color_scheme'.
  'snippets/_plt-ds-token-vars.liquid':
    /--plt-(?!(?:page-width|merchant-buttons-(?:border-px|radius-px|shadow-y)|color-(?:info|success|warning|error)(?:-content)?|font-(?:display|accent)|radius-box|border-width|shadow-(?:hover-|active-)?offset)\b)[a-z-]+|scope == 'color_scheme'/,
  // C80kc: no .color-<scheme> loop over settings.color_schemes.
  'layout/theme.liquid': /settings\.type_(?:body|header)_font|\.color-\{\{|settings\.color_schemes|scope: 'color_scheme'/,
  'layout/password.liquid': /\.color-\{\{|settings\.color_schemes|scope: 'color_scheme'/,
  'snippets/article-card.liquid': /class="[^"]*(?<![\w-])(?:card(?:__|--|-wrapper\b|\s|")|article-card__)|component-article-card\.css/,
  // C32: complementary quick add on the DS Quick View bridge, never Dawn quick-add.css / quick-add.js again.
  // C13e: every page of complementary products on product-detail-complementary, never the Dawn slideshow markup.
  'sections/main-product.liquid':
    /plt_qty_host_attrs\s*=.*\bclass="[^"]*\bquantity(?=[\s"])|quick-add\.(?:css|js)\b|component-complementary-products\.css|complementary-(?:slide|slider|products__container)\b/,
  // C13d: price block on product-detail-price (no Dawn price snippet or sheet), DS view-details link.
  'sections/featured-product.liquid':
    /component-price\.css|render\s+'price'|class="[^"]*(?<![\w-])(?:product__view-details|animate-arrow|volume-pricing-note|product__tax)(?=[\s"])/,
  'snippets/product-detail-price.liquid':
    /class="[^"]*(?<![\w-])(?:price(?:--|__|-item)[\w-]*|price|unit-price|caption(?:-large)?|rte|volume-pricing-note)(?=[\s"])|(?:section|component)-[\w-]+\.css/,
  'snippets/product-detail-disclosure.liquid':
    /class="[^"]*(?<![\w-])(?:accordion(?:__[\w-]+)?|product__accordion|summary__title|rte|h[0-6]|inline-richtext)(?=[\s"])|icon-caret|(?:section|component)-[\w-]+\.css/,
  'snippets/product-detail-complementary.liquid':
    /class="[^"]*(?<![\w-])(?:slider[\w-]*|slideshow[\w-]*|complementary-(?:slide|slider|products__container)[\w-]*|grid__item|grid|accordion(?:__[\w-]+)?|product__accordion|summary__title|list-unstyled|h[0-6])(?=[\s"])|slideshow-component|horizontal_(?:class|quick_add)|icon-caret|(?:section|component)-[\w-]+\.css/,  // C20: header dropdown on DS d-dropdown + d-menu (header stays partial until C21/C22).
  // C30: card price on product-card-price and rating on d-rating (card stays partial until C32 quick add).
  'snippets/card-product.liquid':
    /render\s+'price'|component-(?:rating|price)\.css|class="[^"]*(?<![\w-])(?:price(?:--|__|-item)[\w-]*|price|rating(?:-star|-text)?|unit-price)(?=[\s"])/,
  'snippets/product-card-price.liquid':
    /class="[^"]*(?<![\w-])(?:price(?:--|__|-item)[\w-]*|price|unit-price|caption(?:-large)?|rte|volume-pricing-note)(?=[\s"])|(?:section|component)-[\w-]+\.css/,
  // C31a: search results on the DS ProductGrid, no Dawn card/price sheets. C34: search form on <plt-predictive-search>,
  // no Dawn search sheet/script or search-form / predictive-search elements (section stays partial: facets, empty states).
  'sections/main-search.liquid':
    /component-(?:card|price|search)\.css|main-search\.js|<(?:main|predictive)-search|class="[^"]*(?<![\w-])(?:grid|product-grid|grid__item|grid--[\w-]+|field|field__[\w-]+|search|search__[\w-]+|reset__button|predictive-search[\w-]*)(?=[\s"])/,
  // C31b: without a slider, products on the DS ProductGrid; Dawn card/price sheets only for the bulk quick add
  // (indented under its condition). Section stays partial: sliders on Dawn SliderComponent until U1.
  'sections/featured-collection.liquid':
    /^\{\{\s*'component-(?:card|price)\.css'|grid--2-col-tablet-down|class="grid__item\{%|quick-add\.js\b/,
  // C31c: recommendations on the DS ProductGrid, no Dawn card/price sheets and no Dawn grid hooks (section stays
  // partial: heading sizes and section-related-products.css until U1).
  'sections/related-products.liquid':
    /component-(?:card|price)\.css|class="[^"]*(?<![\w-])(?:grid|product-grid|grid__item|grid--[\w-]+)(?=[\s"])/,
  // C32: `standard` quick add on the DS button / DS Quick View (plt-quick-view); `bulk` stays Dawn (quick order list).
  'snippets/card-product-quick-add.liquid':
    /<quick-add-modal|data-modal="#QuickAdd-|horizontal_quick_add|card--horizontal__quick-add|product-form__error-message-wrapper/,
  // C42: slideshow on the DS Carousel (ds-carousel) with one DS Hero (ds-hero) per slide; trimmed schema, no Dawn
  // slideshow-component, banner/slider sheets or per-slide <style> overrides.
  'sections/slideshow.liquid':
    /(?:section-image-banner|component-slider|component-slideshow)\.css|slideshow-component|\{%-?\s*style\b|<style\b|class="[^"]*(?<![\w-])(?:slideshow[\w-]*|slider[\w-]*|banner[\w-]*|button|button--[\w-]+|content-container[\w-]*|gradient|placeholder|inline-richtext|rte|h[0-6]|hxl|hxxl)(?=[\s"])/,
  'snippets/ds-hero.liquid':
    /(?:section|component)-[\w-]+\.css|<style\b|class="[^"]*(?<![\w-])(?:banner[\w-]*|button|button--[\w-]+|rte|inline-richtext|h[0-6]|hxl|hxxl)(?=[\s"])/,
  // C40: image-banner on the DS Hero with its banner hooks (U6) and the headline scale (U1); no Dawn banner sheet,
  // <style> blocks, color-scheme box, Dawn heading/text classes, scroll animations or aria-disabled links.
  'sections/image-banner.liquid':
    /(?:section|component)-[\w-]+\.css|\{%-?\s*style\b|<style\b|aria-disabled|class="[^"]*(?<![\w-])(?:banner[\w-]*|media|button|button--[\w-]+|content-container[\w-]*|gradient|color-[\w-]+|placeholder|inline-richtext|rte|page-width|scroll-trigger|animate--[\w-]+|h[0-6]|hxl|hxxl)(?=[\s"])|color-\{\{/,
  // C41: image-with-text on the DS SplitCta (ds-split-cta); trimmed schema, no Dawn image-with-text sheet, padding
  // <style> or grid/color-scheme classes.
  'sections/image-with-text.liquid':
    /(?:section|component)-[\w-]+\.css|\{%-?\s*style\b|<style\b|class="[^"]*(?<![\w-])(?:image-with-text[\w-]*|grid[\w-]*|content-container[\w-]*|global-media-settings|gradient|color-[\w-]+|placeholder|button|button--[\w-]+|inline-richtext|rte|page-width|h[0-6]|hxl|hxxl)(?=[\s"])|color-\{\{/,
  'snippets/ds-split-cta.liquid':
    /(?:section|component)-[\w-]+\.css|<style\b|class="[^"]*(?<![\w-])(?:image-with-text[\w-]*|button|button--[\w-]+|rte|inline-richtext|h[0-6]|hxl|hxxl)(?=[\s"])/,
  // C60a: page template with the synced SectionHeader adapter (h1) and plt-prose in the DS narrow container; the
  // padding {% style %} stays (section glue). No Dawn page sheet, page-width, h0, rte, page title or scroll animations.
  'sections/main-page.liquid':
    /(?:section|component)-[\w-]+\.css|<style\b|class="[^"]*(?<![\w-])(?:page-width[\w-]*|h0|rte|main-page-title|page-title|scroll-trigger|animate--[\w-]+)(?=[\s"])/,
  // C43: multirow with one DS SplitCta per row (ds-split-cta); trimmed schema, no Dawn image-with-text sheet, padding
  // <style> or grid/color-scheme classes.
  'sections/multirow.liquid':
    /(?:section|component)-[\w-]+\.css|\{%-?\s*style\b|<style\b|class="[^"]*(?<![\w-])(?:multirow[\w-]*|image-with-text[\w-]*|grid[\w-]*|content-container[\w-]*|global-media-settings|gradient|color-[\w-]+|placeholder|button|button--[\w-]+|inline-richtext|rte|page-width|h[0-6]|hxl|hxxl)(?=[\s"])|color-\{\{/,
  // C50: cart page on the DS CartSummary (ds-cart-summary) and the DS cart line list; no Dawn page-width / heading /
  // cart sheets or the theme cart-page-shell overrides.
  'sections/main-cart-items.liquid':
    /(?:section|component)-[\w-]+\.css|<style\b|class="[^"]*(?<![\w-])(?:page-width|h[0-6]|hxl|hxxl|cart-page[\w-]*|cart__[\w-]+|cart-items?|button|button--[\w-]+|link|underlined-link)(?=[\s"])/,
  'sections/main-cart-footer.liquid':
    /(?:section|component)-[\w-]+\.css|<style\b|class="[^"]*(?<![\w-])(?:page-width|h[0-6]|cart__[\w-]+|totals[\w-]*|discounts[\w-]*|tax-note|field[\w-]*|button|button--[\w-]+|join|join-item)(?=[\s"])/,
  'snippets/ds-cart-summary.liquid':
    /(?:section|component)-[\w-]+\.css|<style\b|class="[^"]*(?<![\w-])(?:cart__[\w-]+|totals[\w-]*|button|button--[\w-]+|h[0-6])(?=[\s"])/,
  // C60b: rich-text text block on plt-prose, buttons on d-btn, layout with DS primitives; no Dawn rich-text sheet,
  // page-width / content-container wrappers, Dawn buttons or scroll animations. C80c: heading block on the DS headline
  // scale (U1) and color_scheme on a DS surface (_plt-surface); no Dawn rte / inline-richtext / heading-size classes
  // (section stays partial: caption styles and the color-* gradient class until C80k, EX-1).
  'sections/rich-text.liquid':
    /(?:section|component)-[\w-]+\.css|data-cascade|class="[^"]*(?<![\w-])(?:rich-text[\w-]*|page-width|content-container[\w-]*|button|button--[\w-]+|scroll-trigger|animate--[\w-]+|rte|inline-richtext|h[0-6]|hxl|hxxl)(?=[\s"])/,
  // C61: collapsible rows on the DS Faq anatomy (plt-faq, d-collapse on <details>, theme-label-bold, plt-prose); no
  // Dawn accordion sheet, accordion / rte / h4 classes or caret icon. C80c: section and container_color_scheme
  // surfaces (_plt-surface) and header heading on the DS headline scale (U1); no Dawn inline-richtext / heading-size
  // classes (section stays partial: caption, image and layouts on collapsible-content.css, color-* gradient class
  // until C80k, EX-1).
  'sections/collapsible-content.liquid':
    /component-accordion\.css|icon-caret|class="[^"]*(?<![\w-])(?:accordion(?:__[\w-]+)?|rte|h[0-6]|hxl|hxxl|inline-richtext)(?=[\s"])/,
  'snippets/header-dropdown-menu.liquid':
    /class="[^"]*(?<![\w-])(?:link--text|link|header__menu-item|header__active-menu-item|list-menu__item|header__submenu|list-menu--disclosure|list-menu__item--active|global-settings-popup|caption-large|gradient|motion-reduce|focus-inset)(?=[\s"])|color-\{\{/,
  // C22a: mega menu triggers are DS ghost buttons, without Dawn's menu item classes.
  'snippets/header-mega-menu.liquid':
    /class="[^"]*(?<![\w-])(?:header__menu-item|header__active-menu-item|list-menu__item|link--text|link)(?=[\s"])/,
  // C62: location_map on the DS SectionHeader anatomy + plt-prose + d-btn with a theme-bordered map embed; no
  // inline <style>, ai-map-* classes or Dawn page-width wrapper (JSON-LD Service schema and url_encode iframe kept).
  'blocks/location_map.liquid':
    /\{%\s*style\s*%\}|ai-map-|ai-other_areas-|class="[^"]*(?<![\w-])page-width(?=[\s"])/,
  // C62: service-area-link-list on SectionHeader + plt-prose + plt-location-card in plt-auto-grid; no inline
  // <style> or region-locations__* classes.
  'blocks/service-area-link-list.liquid':
    /\{%\s*style\s*%\}|region-locations__|ai_gen_id/,
  // C70: classic customer forms on DS form controls (SectionHeader anatomy, d-label + d-input, d-btn, d-alert,
  // d-link) in the DS narrow container; no customer.css, Dawn status icons or Dawn field / form message classes,
  // and no `hidden` utility (Dawn base.css makes .hidden display: none !important). The padding {% style %} stays.
  ...Object.fromEntries(
    ['login', 'register', 'reset-password', 'activate-account'].map((name) => [
      `sections/main-${name}.liquid`,
      /'customer\.css'|<style\b|icon-(?:error|success)\.svg|class="[^"]*(?<![\w:-])(?:customer|login|register|activate|reset-password|field[\w-]*|form__[\w-]+|form-status[\w-]*|svg-wrapper|visually-hidden|hidden|button|button--[\w-]+|link|underlined-link|page-width|h[0-6])(?=[\s"])/,
    ]),
  ),
  // C71: account page and address book on DS primitives (SectionHeader anatomy, d-btn, d-table, d-label + d-input /
  // d-select, d-card, d-link) in the DS containers; no customer.css, Dawn account / caret icons, Dawn field / select /
  // svg-wrapper / visually-hidden classes, placeholder-as-label, and no `hidden` utility (the add / edit forms toggle
  // with peer-not-aria-expanded:hidden). The padding {% style %} stays.
  ...Object.fromEntries(
    ['account', 'addresses'].map((name) => [
      `sections/main-${name}.liquid`,
      /'customer\.css'|<style\b|icon-(?:account|caret)\.svg|placeholder=|class="[^"]*(?<![\w:-])(?:customer|account|addresses|order-history|customer__title|field[\w-]*|select|select__[\w-]+|form__[\w-]+|svg-wrapper|visually-hidden|hidden|button|button--[\w-]+|link|underlined-link|page-width|h[0-6])(?=[\s"])/,
    ]),
  ),
  // C73: order page on DS primitives (SectionHeader anatomy, d-link, daisyUI d-table inside overflow-x-auto, two-column
  // addresses on desktop) in the DS page container; no customer.css, visually-hidden markup or Dawn order BEM classes.
  // The discount icon keeps svg-wrapper (base.css sizes the svg to its box) + size-4. component-price.css stays for
  // .regular-price / .unit-price (unit-price snippet). The padding {% style %} stays.
  'sections/main-order.liquid':
    /'customer\.css'|<style\b|class="[^"]*(?<![\w:-])(?:customer|order-details|properties|fulfillment|cart-discount|visually-hidden|page-width|h[0-6])(?=[\s"])/,
  // C72: contact form on DS form controls (d-label + d-input / d-textarea, d-btn, d-alert, d-link) in the DS narrow
  // container; no Dawn contact sheet, status icons, floating labels (placeholder-as-label), Dawn field / form message /
  // contact__ classes, Dawn heading classes (C80b: DS headline scale) or scroll animations. The section stays partial:
  // color-* class for Shopify gradients until C80k (EX-1). The padding {% style %} stays.
  'sections/contact-form.liquid':
    /section-contact-form\.css|<style\b|icon-(?:error|success)\.svg|placeholder=|class="[^"]*(?<![\w:-])(?:contact|contact__[\w-]+|field[\w-]*|form__[\w-]+|form-status[\w-]*|text-area|svg-wrapper|visually-hidden|button|button--[\w-]+|link|title|title-wrapper[\w-]*|inline-richtext|caption-large|page-width[\w-]*|scroll-trigger|animate--[\w-]+)(?=[\s"])/,
  // C74: newsletter sections on the DS Newsletter anatomy (plt-newsletter/d-card) with d-input / d-btn fields and
  // DS messages; never the retired newsletter sheets or Dawn field / form__message / newsletter-* markup again.
  'sections/newsletter.liquid': /component-newsletter\.css|newsletter-section\.css|field__|form__message|newsletter-form|(?<![\w-])newsletter__(?=[\w-])/,
  'sections/aa-newsletter.liquid': /component-newsletter\.css|newsletter-section\.css|field__|form__message|newsletter-form|(?<![\w-])newsletter__(?=[\w-])/,
  'sections/aa-email-signup.liquid': /component-newsletter\.css|newsletter-section\.css|field__|form__message|newsletter-form|(?<![\w-])newsletter__(?=[\w-])/,
  // C74: email-signup-banner keeps the Dawn banner shell (section-image-banner.css) but the signup form, heading
  // and text are DS; never the retired newsletter sheets or Dawn field / newsletter markup again.
  'sections/email-signup-banner.liquid':
    /component-newsletter\.css|newsletter-section\.css|section-email-signup-banner\.css|field__|form__message|newsletter-form|(?<![\w-])newsletter__(?=[\w-])/,
  // C74: password storefront field on d-label + d-input + d-btn; no Dawn field / form__message / button classes.
  'sections/main-password-header.liquid':
    /field__|form__message|visually-hidden|password-field|class="[^"]*(?<![\w-])(?:field|button|button--[\w-]+)(?=[\s"])/,
  // C74: gift card recipient fields and the share URL field on d-input / d-textarea / d-label; no Dawn field classes.
  'snippets/gift-card-recipient-form.liquid': /field__|form__label|form__message|class="[^"]*(?<![\w-])field(?=[\s"])/,
  'snippets/share-button.liquid': /field__|class="[^"]*(?<![\w-])field(?=[\s"])/,
  // ops-us-location-template / ops-us-locations-index: US local page and locations index on DS primitives; no Dawn
  // sheet, page-width, rte, scroll animations or heading-size classes.
  'sections/main-local-page.liquid':
    /(?:section|component)-[\w-]+\.css|class="[^"]*(?<![\w-])(?:page-width[\w-]*|rte|scroll-trigger|animate--[\w-]+|h[0-6])(?=[\s"])/,
  'sections/main-locations-index.liquid':
    /(?:section|component)-[\w-]+\.css|class="[^"]*(?<![\w-])(?:page-width[\w-]*|rte|scroll-trigger|animate--[\w-]+|h[0-6])(?=[\s"])/,
};

/** Attribute-style directives only (avoids `[x-cloak]` rules in inline CSS). */
const ALPINE_DIRECTIVE_PATTERNS = [
  /(?<!\[)\bx-data\s*=/,
  /(?<!\[)\bx-init\s*=/,
  /(?<!\[)\bx-show\s*=/,
  /(?<!\[)\bx-text\s*=/,
  /(?<!\[)\bx-cloak(?:\s|>|=)/,
  /(?<!\[)\bx-model\s*=/,
  /(?<!\[)\bx-bind:/,
  /(?<!\[)\bx-on:/,
  /\bAlpine\.data\b/,
];

/** @click is common in non-Alpine docs; only flag in Liquid with x-data family nearby is hard — skip bare @click. */

const BULMA_BANNED_RE = [
  /\bfrom\s+['"]bulma/i,
  /\bbulma\/css/i,
  /assets\/b-style(?:\.source)?\.css/,
  /\bclass="[^"]*\bb-(?:button|columns|column|box|container|card|content|field|input|label|level|media|navbar|section|title|is-|has-)\b/,
];

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIR_NAMES.has(entry.name)) continue;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(abs, out);
    else out.push(abs);
  }
  return out;
}

function rel(p) {
  return path.relative(root, p).replaceAll('\\', '/');
}

function isThemeSource(abs) {
  const r = rel(abs);
  if (r.startsWith('docs/')) return false;
  return true;
}

function lineHits(content, patterns) {
  const hits = [];
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (patterns.some((re) => re.test(line))) {
      hits.push({ line: i + 1, text: line.trimEnd() });
    }
  }
  return hits;
}

function collectViolations() {
  const violations = [];

  for (const name of RETIRED_ASSET_FILENAMES) {
    const p = path.join(root, 'assets', name);
    if (fs.existsSync(p)) {
      violations.push({
        kind: 'retired-asset',
        file: `assets/${name}`,
        detail: 'asset file must stay deleted',
      });
    }
  }

  for (const name of RETIRED_FILES) {
    if (fs.existsSync(path.join(root, name))) {
      violations.push({kind: 'retired-file', file: name, detail: 'file must stay deleted'});
    }
    const re = new RegExp(`(?<!plt-)${name.replaceAll('.', '\\.').replaceAll('/', '\\/')}`);
    for (const dir of THEME_SCAN_DIRS) {
      for (const abs of walkFiles(path.join(root, dir))) {
        if (!/\.(?:liquid|json|js|css)$/.test(abs)) continue;
        if (re.test(fs.readFileSync(abs, 'utf8'))) {
          violations.push({kind: 'retired-file-ref', file: rel(abs), detail: `must not reference ${name}`});
        }
      }
    }
  }

  const themeLiquid = path.join(root, 'layout', 'theme.liquid');
  if (fs.existsSync(themeLiquid)) {
    const body = fs.readFileSync(themeLiquid, 'utf8');
    // Shopify's Ajax endpoint /cart.js and templates/cart.json are not the retired asset cart.js.
    const loads = body.replace(/(?<!assets)\/cart\.js\b|cart\.json\b/g, '');
    for (const name of RETIRED_ASSET_FILENAMES) {
      if (loads.includes(name)) {
        violations.push({
          kind: 'retired-asset-load',
          file: 'layout/theme.liquid',
          detail: `must not load ${name}`,
        });
      }
    }
    if (/\balpinejs\b/i.test(body) || body.includes('cdn.jsdelivr.net/npm/alpinejs')) {
      violations.push({
        kind: 'alpine-cdn',
        file: 'layout/theme.liquid',
        detail: 'do not add Alpine CDN while bundled runtime is retired',
      });
    }
  }

  for (const [file, pattern] of Object.entries(GUARDED_FILES)) {
    const content = fs.readFileSync(path.join(root, file), 'utf8');
    for (const hit of lineHits(content, [pattern])) {
      violations.push({ kind: 'dawn-regression', file, line: hit.line, detail: hit.text.trim() });
    }
  }

  const files = THEME_SCAN_DIRS.flatMap((d) => walkFiles(path.join(root, d)));

  for (const abs of files) {
    if (!isThemeSource(abs)) continue;
    const r = rel(abs);
    const ext = path.extname(abs).toLowerCase();
  if (!['.liquid', '.js', '.mjs', '.json'].includes(ext)) continue;

    const content = fs.readFileSync(abs, 'utf8');

    const storeHits = lineHits(content, ALPINE_STORE_PATTERNS);
    for (const hit of storeHits) {
      violations.push({
        kind: 'alpine-store',
        file: r,
        line: hit.line,
        detail: hit.text,
      });
    }

    if (ext === '.liquid') {
      const directiveHits = lineHits(content, ALPINE_DIRECTIVE_PATTERNS);
      for (const hit of directiveHits) {
        violations.push({
          kind: 'alpine-directive',
          file: r,
          line: hit.line,
          detail: hit.text,
        });
      }
    }
  }

  for (const name of ['b-style.css', 'b-style.source.css']) {
    const p = path.join(root, 'assets', name);
    if (fs.existsSync(p)) {
      violations.push({
        kind: 'bulma-asset',
        file: `assets/${name}`,
        detail: 'Bulma CSS bundle must stay deleted',
      });
    }
  }

  if (process.env.LEGACY_ENFORCE_BULMA === '1') {
    const allFiles = walkFiles(root).filter((p) => {
      const r = rel(p);
      return (
        !r.startsWith('docs/') &&
        !r.startsWith('node_modules/')
      );
    });
    for (const abs of allFiles) {
      const r = rel(abs);
      if (!/\.(liquid|css|js|mjs|json)$/.test(abs)) continue;
      const content = fs.readFileSync(abs, 'utf8');
      const hits = lineHits(content, BULMA_BANNED_RE);
      for (const hit of hits) {
        violations.push({
          kind: 'bulma',
          file: r,
          line: hit.line,
          detail: hit.text.trim(),
        });
      }
    }
  }

  return violations;
}

function runSelfTest() {
  const samples = [
    { text: '  x-data="carousel()"', patterns: ALPINE_DIRECTIVE_PATTERNS },
    { text: 'Alpine.store("cart"', patterns: ALPINE_STORE_PATTERNS },
    { text: "cart-store.js", patterns: [/\bcart-store\.js\b/] },
  ];
  for (const { text, patterns } of samples) {
    if (!patterns.some((re) => re.test(text))) {
      process.stderr.write(`check:no-legacy self-test failed: did not match ${text}\n`);
      process.exit(1);
    }
  }
  process.stdout.write('check:no-legacy: self-test OK (detectors fire on sample patterns)\n');
  process.exit(0);
}

function main() {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
    return;
  }

  const violations = collectViolations();

  if (violations.length > 0) {
    process.stderr.write(`check:no-legacy: ${violations.length} violation(s)\n`);
    for (const v of violations) {
      const loc = v.line ? `${v.file}:${v.line}` : v.file;
      process.stderr.write(`  [${v.kind}] ${loc} — ${v.detail}\n`);
    }
    process.exit(1);
  }

  const bulmaNote =
    process.env.LEGACY_ENFORCE_BULMA === '1'
      ? 'Bulma markup enforcement on.'
      : 'Bulma markup scan off (assets b-style* always blocked).';
  process.stdout.write(
    `check:no-legacy: ok — retired Alpine/Bulma assets blocked; any x-data in Liquid forbidden; ${bulmaNote}\n`,
  );
}

main();
