// WP-03.5 (C13c, C13e): main-product complementary products block on the DS Faq disclosure + ProductGrid, and on
// the DS Carousel when the list is longer than one page.
//
// Renders the real `when 'complementary'` branch of sections/main-product.liquid with the real
// snippets/product-detail-complementary.liquid, ds-carousel and card-product, for: the live template setup
// (collapsible row, 3 products, 3 per page, quick add), a plain heading with 2 products and no quick add, three
// lists over several pages (one per pagination_style) and the first, not-yet-performed render. The Dawn sheets the
// section loads are linked as the section links them, plus the PDP sheets unlayered; render.mjs adds
// assets/plt-carousel.js and plt-carousel-compat.css, which layout/theme.liquid loads on every page.
// verify() checks DS typography, disclosure behaviour and grid layout at 375 and 1440 px; page width, buttons,
// page indicator, keyboard, native scroll and swipe of the carousel; then runs the production
// ProductRecommendations (global.js) against those Section Rendering responses: single and paged lists are kept
// and the inserted carousel is wired once; an empty response removes the block.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'pdp-complementary';
const SECTION = 'template--main';
const DAWN_PDP_SHEETS = ['section-main-product.css', 'component-accordion.css'];

const money = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;
const media = (alt) => ({
  alt,
  src: 'https://cdn.shopify.com/s/files/1/0533/2089/files/placeholder-images-product-1_large.png',
  width: 600,
  height: 600,
});
const product = (id, title, extra = {}) => ({
  id,
  title,
  url: `/products/p-${id}`,
  vendor: 'Play Love Toys',
  available: true,
  price: 2499 + id,
  price_min: 2499 + id,
  price_max: 2499 + id,
  compare_at_price: null,
  price_varies: false,
  compare_at_price_varies: false,
  quantity_price_breaks_configured: false,
  variants_count: 1,
  featured_media: media(`${title} photo`),
  selected_or_first_available_variant: {
    id: id * 10,
    price: 2499 + id,
    compare_at_price: null,
    available: true,
    quantity_rule: {min: 1, max: null, increment: 1},
    quantity_price_breaks: [],
  },
  metafields: {reviews: {rating: {value: null}, rating_count: 0}},
  ...extra,
});
const PRODUCTS = [
  product(1, 'Silk blindfold'),
  product(2, 'Massage <oil> & candle', {compare_at_price: 4999}),
  product(3, 'Feather tickler', {variants_count: 3}),
  product(4, 'Toy cleaner'),
  product(5, 'Storage pouch'),
];

// Page count and column hint of each paged scenario.
const PAGED = {dots: {pages: 3, columns: 2}, counter: {pages: 2, columns: 3}, numbers: {pages: 4, columns: 2}};

const block = (id, settings) => ({
  id,
  type: 'complementary',
  shopify_attributes: `data-shopify-editor-block="${id}"`,
  settings: {
    block_heading: 'Pairs well with',
    make_collapsible_row: true,
    icon: 'price_tag',
    product_list_limit: 3,
    products_per_page: 3,
    pagination_style: 'dots',
    image_ratio: 'square',
    enable_quick_add: true,
    ...settings,
  },
});

const SCENARIOS = {
  // templates/product.lingerie-product.json and product.promocional-product.json.
  live: {block: block('complementary_live', {}), count: 3, performed: true},
  plain: {
    block: block('complementary_plain', {
      block_heading: 'Complete <the> look',
      make_collapsible_row: false,
      icon: 'none',
      product_list_limit: 4,
      products_per_page: 4,
      enable_quick_add: false,
    }),
    count: 2,
    performed: true,
  },
  dots: {block: block('complementary_dots', {product_list_limit: 5, products_per_page: 2}), count: 5, performed: true},
  counter: {
    block: block('complementary_counter', {
      make_collapsible_row: false,
      product_list_limit: 5,
      pagination_style: 'counter',
      enable_quick_add: false,
    }),
    count: 5,
    performed: true,
  },
  numbers: {
    block: block('complementary_numbers', {product_list_limit: 4, products_per_page: 1, pagination_style: 'numbers'}),
    count: 4,
    performed: true,
  },
  initial: {block: block('complementary_initial', {}), count: 0, performed: false},
};

export function complementaryBranch(section) {
  const start = section.indexOf("{%- when 'complementary' -%}");
  const end = section.indexOf("{%- when 'icon-with-text' -%}", start);
  assert(start >= 0 && end > start, "main-product: when 'complementary' branch");
  return section.slice(start + "{%- when 'complementary' -%}".length, end);
}

export default async ({engine}) => {
  engine.registerFilter('inline_asset_content', (file) => {
    const file_path = path.join(process.cwd(), 'assets', file);
    return fs.existsSync(file_path) ? fs.readFileSync(file_path, 'utf8').trim() : '<svg aria-hidden="true"></svg>';
  });
  engine.registerFilter('stylesheet_tag', (url) => `<link rel="stylesheet" href="${url}">`);
  engine.registerFilter('money', money);
  engine.registerFilter('money_with_currency', (cents) => `${money(cents)} USD`);
  engine.registerFilter('image_url', (source) => (typeof source === 'string' ? source : source?.src || ''));
  engine.registerFilter('image_tag', (url, ...rest) => {
    const opts = Object.fromEntries(rest.filter(Array.isArray));
    return `<img src="${url}" alt="${opts.alt ?? ''}" width="600" height="600" loading="lazy">`;
  });
  engine.registerFilter('placeholder_svg_tag', () => '');

  const section = fs.readFileSync(path.join(process.cwd(), 'sections/main-product.liquid'), 'utf8');
  const branch = complementaryBranch(section);
  // Schema unchanged.
  const schema = section.slice(section.indexOf('"type": "complementary"'));
  for (const id of ['block_heading', 'make_collapsible_row', 'icon', 'product_list_limit', 'products_per_page', 'pagination_style', 'image_ratio', 'enable_quick_add']) {
    assert.match(schema, new RegExp(`"id": "${id}"`), `schema keeps ${id}`);
  }

  const html = {};
  for (const [name, scenario] of Object.entries(SCENARIOS)) {
    const products = PRODUCTS.slice(0, scenario.count);
    html[name] = (
      await engine.parseAndRender(branch, {
        block: scenario.block,
        section: {id: SECTION},
        product: {id: 99},
        routes: {product_recommendations_url: '/recommendations/products'},
        recommendations: {performed: scenario.performed, products_count: products.length, products},
        settings: {card_style: 'standard', currency_code_enabled: false},
      })
    ).trim();
  }

  // Host contract unchanged in every render.
  for (const [name, out] of Object.entries(html)) {
    assert.match(out, /^<product-recommendations\s+class="complementary-products quick-add-hidden/, name);
    assert.match(out, /data-url="\/recommendations\/products\?limit=\d+&intent=complementary"/, name);
    assert.match(out, new RegExp(`data-section-id="${SECTION}"`), name);
    assert.match(out, /data-product-id="99"/, name);
  }

  // DS path: one page.
  for (const name of ['live', 'plain']) {
    const out = html[name];
    const {block: b, count} = SCENARIOS[name];
    assert.match(out, /<aside\s+aria-label="Complementary products"\s+data-complementary-products\s+data-shopify-editor-block="/, name);
    assert.match(out, new RegExp(`<ul class="plt-product-grid plt-product-grid--cols-${Math.max(2, count)} list-none m-0 p-0" role="list">`), name);
    assert.equal((out.match(/<li>/g) || []).length, count, `${name}: one list item per product`);
    assert.equal((out.match(/class="d-card [^"]*plt-product-card/g) || []).length, count, `${name}: ProductCard per product`);
    assert.doesNotMatch(
      out,
      /class="[^"]*(?<![\w-])(?:slider[\w-]*|slideshow[\w-]*|complementary-slide[\w-]*|complementary-products__container|grid__item|grid|accordion(?:__[\w-]+)?|product__accordion|summary__title|list-unstyled|h[0-6]|card--horizontal(?:__quick-add)?)(?=[\s"])/,
      `${name}: no Dawn slider/accordion/heading classes`,
    );
    assert.doesNotMatch(out, /slideshow-component|component-complementary-products\.css|icon-caret/, name);
    assert.match(out, /component-card\.css/, `${name}: card sheet still linked (card-product, C30)`);
    assert.equal(/name="add"|data-quick-view-open/.test(out), b.settings.enable_quick_add, `${name}: quick add follows the setting`);
    assert.equal(/plt-quick-view-bridge\.js/.test(out), b.settings.enable_quick_add, name);
    assert.doesNotMatch(out, /quick-add\.(?:css|js)|quick-add__submit|modal-opener|quick-add-modal/, `${name}: no Dawn quick add (C32)`);
  }
  assert.match(html.live, new RegExp(`<details id="Details-complementary_live-${SECTION}" class="d-collapse d-collapse-arrow theme-bordered" open>`));
  assert.match(html.live, new RegExp(`class="d-collapse-content" id="ProductAccordion-complementary_live-${SECTION}"`));
  assert.match(html.live, /<h2 class="theme-label-bold m-0">Pairs well with<\/h2>/);
  assert.match(html.live, /<svg fill="currentColor" aria-hidden="true" focusable="false" /, 'merchant icon follows the text colour');
  assert.match(html.live, /Massage &lt;oil&gt; &amp; candle/, 'card title escaped');
  assert.match(html.live, new RegExp(`<plt-quick-view id="QuickView-${SECTION}-3">`), 'multi-variant quick add opens the DS Quick View (C32)');
  assert.doesNotMatch(html.plain, /<details|d-collapse|<svg fill/, 'plain heading has no disclosure');
  assert.match(html.plain, /<h2 class="theme-headline-sm m-0">Complete &lt;the&gt; look<\/h2>/);

  // Several pages: DS Carousel with one ProductGrid per page and the indicator of pagination_style.
  for (const [name, {pages, columns}] of Object.entries(PAGED)) {
    const out = html[name];
    const {block: b, count} = SCENARIOS[name];
    const style = b.settings.pagination_style;
    assert.match(out, /<aside\s+aria-label="Complementary products"\s+data-complementary-products\s+data-shopify-editor-block="/, name);
    assert.match(out, /<section\s+class="plt-carousel"\s+data-plt-carousel\s*>/, name);
    assert.equal((out.match(new RegExp(`id="Slide-${b.id}-\\d+"`, 'g')) || []).length, pages, `${name}: one slide per page`);
    assert.match(out, new RegExp(`aria-roledescription="Slide"\\s+aria-label="1 of ${pages}"`), name);
    assert.equal(
      (out.match(new RegExp(`<ul class="plt-product-grid plt-product-grid--cols-${columns} list-none m-0 p-0" role="list">`, 'g')) || []).length,
      pages,
      `${name}: one ProductGrid per page, column hint from the page size`,
    );
    assert.equal((out.match(/<li>/g) || []).length, count, `${name}: every product once`);
    assert.equal((out.match(/class="d-card [^"]*plt-product-card/g) || []).length, count, `${name}: ProductCard per product`);
    assert.match(out, /data-plt-carousel-prev\s+aria-label="Slide left"/, name);
    assert.match(out, /data-plt-carousel-next\s+aria-label="Slide right"/, name);
    assert.match(
      out,
      new RegExp(`class="plt-carousel__pagination plt-carousel__pagination--${style}" data-plt-carousel-pagination data-plt-carousel-pagination-style="${style}" data-plt-carousel-page-count="${pages}" role="group" aria-label="Slider"`),
      name,
    );
    assert.doesNotMatch(
      out,
      /slideshow-component|slider-(?:counter|button|buttons)|complementary-(?:slide|slider|products__container)|component-complementary-products\.css|icon-caret|card--horizontal|quick-add\.(?:css|js)|quick-add__submit/,
      `${name}: no Dawn slideshow, sheet or quick add`,
    );
  }
  assert.equal((html.dots.match(/class="plt-carousel__page" data-plt-carousel-page="\d"/g) || []).length, 3);
  assert.match(html.dots, /data-plt-carousel-page="0" aria-label="Load slide 1 of 3" aria-current="page"/);
  assert.equal((html.numbers.match(/class="plt-carousel__page" data-plt-carousel-page="\d"/g) || []).length, 4);
  assert.match(html.counter, /<span data-plt-carousel-current aria-live="polite">1<\/span>/);
  assert.match(html.counter, /<span class="sr-only">of<\/span>\s*<span data-plt-carousel-total>2<\/span>/);
  assert.match(html.dots, new RegExp(`<details id="Details-complementary_dots-${SECTION}"`), 'paged list inside the disclosure');
  assert.doesNotMatch(html.counter, /<details/);
  for (const name of ['live', 'plain']) assert.doesNotMatch(html[name], /data-plt-carousel/, `${name}: one page, no carousel`);

  // The sheet is retired with its last consumer.
  assert(!fs.existsSync(path.join(process.cwd(), 'assets/component-complementary-products.css')));
  assert.doesNotMatch(section, /component-complementary-products\.css/);

  // First render (recommendations not performed yet): no list, no aside.
  assert.doesNotMatch(html.initial, /<aside|data-complementary-products|plt-product-grid|data-plt-carousel/);

  const dawn = DAWN_PDP_SHEETS.map(
    (file) => `<style data-source="${file}">${fs.readFileSync(path.join(process.cwd(), 'assets', file), 'utf8')}</style>`,
  ).join('\n');
  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <span id="probe-label" class="theme-label-bold">x</span>
    <span id="probe-headline" class="theme-headline-sm">x</span>
  </div>`;
  // The quick view bridge is exercised by product-card-quick-add; the quick add markup stays.
  const page = (out) => out.replace(/<script src="[^"]*plt-quick-view-bridge\.js"[^>]*><\/script>/g, '');

  const responses = ['live', 'dots', 'initial']
    .map((name) => `<template id="response-${name}"><div id="shopify-section-${SECTION}">${page(html[name])}</div></template>`)
    .join('\n');

  // A PDP info column: blocks stack like product__info-container children.
  return `${dawn}${probes}
<div class="product__info-container" style="max-width:40rem">
  <section class="case" id="case-live"><h3>Complementary — live template</h3>${page(html.live)}</section>
  <section class="case" id="case-plain"><h3>Complementary — plain heading</h3>${page(html.plain)}</section>
  <section class="case" id="case-dots"><h3>Complementary — pages, dots</h3>${page(html.dots)}</section>
  <section class="case" id="case-counter"><h3>Complementary — pages, counter</h3>${page(html.counter)}</section>
  <section class="case" id="case-numbers"><h3>Complementary — pages, numbers</h3>${page(html.numbers)}</section>
</div>
${responses}
<div id="loader-host" class="product__info-container" style="max-width:40rem"></div>`;
};

export async function verify({root}) {
  const global = fs.readFileSync(path.join(root, 'assets/global.js'), 'utf8');
  const start = global.indexOf('class ProductRecommendations extends HTMLElement');
  const endMarker = "customElements.define('product-recommendations', ProductRecommendations);";
  const end = global.indexOf(endMarker, start);
  assert(start >= 0 && end > start, 'global.js: ProductRecommendations');
  const recommendations = global.slice(start, end + endMarker.length);

  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(pathToFileURL(harnessOutPath(root, CASE)).href);
      await page.evaluate(() => document.fonts.ready);
      const settle = () => page.waitForTimeout(400);

      const read = (name) =>
        page.evaluate((scope) => {
          const root = document.querySelector(`#case-${scope}`);
          const heading = root.querySelector('aside h2');
          const list = root.querySelector('ul.plt-product-grid');
          const details = root.querySelector('details');
          const summary = details?.querySelector('summary');
          const panel = details?.querySelector('.d-collapse-content');
          const s = (el) => getComputedStyle(el);
          const cards = [...list.querySelectorAll(':scope > li .plt-product-card')];
          const listBox = list.getBoundingClientRect();
          return {
            heading: heading.textContent.trim(),
            headingFont: s(heading).fontFamily,
            headingSize: s(heading).fontSize,
            headingMargin: `${s(heading).marginTop} ${s(heading).marginBottom}`,
            listStyle: s(list).listStyleType,
            listPad: s(list).paddingInlineStart,
            columns: s(list).gridTemplateColumns.split(' ').filter(Boolean).length,
            rows: new Set(cards.map((card) => Math.round(card.getBoundingClientRect().top))).size,
            cardsInside: cards.every((card) => {
              const box = card.getBoundingClientRect();
              return box.width > 100 && box.left >= listBox.left - 1 && box.right <= listBox.right + 1;
            }),
            images: cards.filter((card) => card.querySelector('.plt-media-card__media img')?.getAttribute('src')).length,
            quickAdd: root.querySelectorAll('button[name="add"], [data-quick-view-open]').length,
            open: details?.open ?? null,
            summaryCursor: summary ? s(summary).cursor : null,
            arrow: summary ? s(summary, '::after').content : null,
            panelVisible: panel
              ? panel.checkVisibility({contentVisibilityAuto: true, visibilityProperty: true, opacityProperty: true})
              : null,
            controls: panel?.id ?? null,
          };
        }, name);
      const probe = await page.evaluate(() => {
        const label = getComputedStyle(document.getElementById('probe-label'));
        const headline = getComputedStyle(document.getElementById('probe-headline'));
        return {labelFont: label.fontFamily, labelSize: label.fontSize, headlineFont: headline.fontFamily, headlineSize: headline.fontSize};
      });

      // Live template: DS disclosure open by default, label typography, 3 cards with quick add.
      let live = await read('live');
      assert.equal(live.heading, 'Pairs well with');
      assert.equal(live.headingFont, probe.labelFont, `${width}: collapsible heading uses the DS label font`);
      assert.equal(live.headingSize, probe.labelSize, `${width}: collapsible heading uses the DS label size`);
      assert.equal(live.headingMargin, '0px 0px');
      assert.equal(live.open, true, 'open by default, as before');
      assert.equal(live.panelVisible, true);
      assert.equal(live.summaryCursor, 'pointer');
      assert.notEqual(live.arrow, 'none', 'd-collapse-arrow indicator');
      assert.equal(live.listStyle, 'none');
      assert.equal(live.listPad, '0px');
      assert.equal(live.quickAdd, 3);
      assert.equal(live.images, 3, `${width}: every card renders its photo`);
      assert(live.cardsInside, `${width}: cards stay inside the column`);
      if (width === 1440) {
        assert.equal(live.columns, 3, '1440: three products side by side in the info column');
        assert.equal(live.rows, 1);
      } else {
        assert.equal(live.columns, 1, '375: the 3-up ProductGrid stacks on phones');
        assert.equal(live.rows, 3);
      }

      // Plain heading: DS headline, 2-up hint, no quick add.
      const plain = await read('plain');
      assert.equal(plain.heading, 'Complete <the> look');
      assert.equal(plain.headingFont, probe.headlineFont, `${width}: plain heading uses the DS headline font`);
      assert.equal(plain.headingSize, probe.headlineSize, `${width}: plain heading uses the DS headline size`);
      assert.equal(plain.open, null);
      assert.equal(plain.quickAdd, 0);
      assert(plain.cardsInside, `${width}: plain cards stay inside the column`);
      assert(plain.columns <= 2, `${width}: cols-2 hint caps the grid at two columns`);
      if (width === 1440) assert.equal(plain.columns, 2);

      // Pointer and keyboard toggle the native disclosure.
      await page.locator('#case-live summary').click();
      await settle();
      live = await read('live');
      assert.equal(live.open, false, 'click closes');
      assert.equal(live.panelVisible, false);
      await page.locator('#case-live summary').focus();
      await page.keyboard.press('Enter');
      await settle();
      assert.equal((await read('live')).open, true, 'Enter opens');

      // Carousel state of one case: the page in view and what the indicator says.
      const pagedState = (scope) =>
        page.evaluate((selector) => {
          const root = document.querySelector(selector);
          const track = root.querySelector('[data-plt-carousel-track]');
          const pages = [...track.children];
          const box = track.getBoundingClientRect();
          const inView = pages
            .map((slide, i) => ({i, box: slide.getBoundingClientRect()}))
            .filter(({box: b}) => b.right > box.left + 1 && b.left < box.right - 1)
            .map(({i}) => i);
          const buttons = [...root.querySelectorAll('[data-plt-carousel-page]')];
          const nav = [...root.querySelectorAll('[data-plt-carousel-nav] button')];
          return {
            inView,
            fullWidth: pages.every((slide) => Math.abs(slide.getBoundingClientRect().width - box.width) < 1),
            columns: getComputedStyle(pages[0].querySelector('ul')).gridTemplateColumns.split(' ').filter(Boolean).length,
            cardsInside: pages.every((slide) => {
              const s = slide.getBoundingClientRect();
              return [...slide.querySelectorAll('.plt-product-card')].every((card) => {
                const b = card.getBoundingClientRect();
                return b.width > 100 && b.left >= s.left - 1 && b.right <= s.right + 1;
              });
            }),
            current: buttons.findIndex((button) => button.getAttribute('aria-current') === 'page'),
            marked: buttons.filter((button) => button.hasAttribute('aria-current')).length,
            counter: root.querySelector('[data-plt-carousel-current]')?.textContent.trim() ?? null,
            navVisible: nav.length === 2 && nav.every((button) => button.getBoundingClientRect().width >= 24),
            navIcons: nav.every((button) => button.querySelector('svg')?.getBoundingClientRect().width > 0),
          };
        }, scope);
      const pageSettle = () => page.waitForTimeout(900);

      for (const [name, {pages, columns}] of Object.entries(PAGED)) {
        const scope = `#case-${name}`;
        const next = page.locator(`${scope} [data-plt-carousel-next]`);
        const prev = page.locator(`${scope} [data-plt-carousel-prev]`);
        const indicator = (state) => (name === 'counter' ? Number(state.counter) - 1 : state.current);
        let state = await pagedState(scope);
        assert.deepEqual(state.inView, [0], `${width} ${name}: only the first page in view`);
        assert(state.fullWidth, `${width} ${name}: each page takes the whole track`);
        assert(state.cardsInside, `${width} ${name}: cards stay inside their page`);
        // As in the one-page list: on phones the 3-up grid stacks and the 2-up grid may keep two columns.
        if (width === 1440) assert.equal(state.columns, columns, `${width} ${name}: columns per page`);
        else if (columns === 3) assert.equal(state.columns, 1, `${width} ${name}: 3-up stacks on phones`);
        else assert(state.columns <= 2, `${width} ${name}: columns per page`);
        assert(state.navVisible && state.navIcons, `${width} ${name}: previous/next buttons with their icons`);
        assert.equal(indicator(state), 0);

        await next.click();
        await pageSettle();
        state = await pagedState(scope);
        assert.deepEqual(state.inView, [1], `${width} ${name}: next turns one page`);
        assert.equal(indicator(state), 1, `${width} ${name}: indicator follows the buttons`);
        await prev.click();
        await pageSettle();
        await prev.click();
        await pageSettle();
        state = await pagedState(scope);
        assert.deepEqual(state.inView, [pages - 1], `${width} ${name}: previous wraps to the last page`);
        assert.equal(indicator(state), pages - 1);
        await next.press('Enter');
        await pageSettle();
        state = await pagedState(scope);
        assert.deepEqual(state.inView, [0], `${width} ${name}: keyboard next wraps to the first page`);
        assert.equal(indicator(state), 0);

        if (name !== 'counter') {
          assert.equal(state.marked, 1, `${width} ${name}: one current page`);
          const button = page.locator(`${scope} [data-plt-carousel-page="${pages - 1}"]`);
          await button.focus();
          await page.keyboard.press('Enter');
          await pageSettle();
          state = await pagedState(scope);
          assert.deepEqual(state.inView, [pages - 1], `${width} ${name}: page button scrolls to its page`);
          assert.equal(state.current, pages - 1);
          await page.locator(`${scope} [data-plt-carousel-page="0"]`).click();
          await pageSettle();
        }

        // Native scroll (touch pad, scrollbar, focus moving into a page) also moves the indicator.
        await page.locator(`${scope} [data-plt-carousel-track]`).evaluate((track) => {
          track.scrollTo({left: track.children[1].offsetLeft - track.children[0].offsetLeft, behavior: 'instant'});
        });
        await pageSettle();
        assert.equal(indicator(await pagedState(scope)), 1, `${width} ${name}: indicator follows native scroll`);

        // A swipe: the native scroll is already past half way when the finger lifts; one page turns, not two.
        await page.locator(`${scope} [data-plt-carousel-track]`).evaluate((track) => {
          track.scrollTo({left: 0, behavior: 'instant'});
          const touch = (type, x) => {
            const event = new Event(type);
            event.touches = x === null ? [] : [{clientX: x}];
            track.dispatchEvent(event);
          };
          touch('touchstart', 300);
          touch('touchmove', 100);
          track.scrollTo({left: track.clientWidth * 0.7, behavior: 'instant'});
          touch('touchend', null);
        });
        await pageSettle();
        state = await pagedState(scope);
        assert.deepEqual(state.inView, [1], `${width} ${name}: one swipe turns one page`);
        assert.equal(indicator(state), 1);
      }

      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2),
        `${width}: horizontal overflow`,
      );

      // Production ProductRecommendations against the Section Rendering responses.
      await page.evaluate(() => {
        window.__requests = [];
        window.fetch = async (url) => {
          window.__requests.push(String(url));
          const name = new URL(String(url), 'https://shop.test').searchParams.get('scenario');
          return new Response(document.getElementById(`response-${name}`).innerHTML);
        };
      });
      await page.addScriptTag({content: recommendations});
      const load = (name) =>
        page.evaluate(
          async ({name, section}) => {
            const host = document.getElementById('loader-host');
            host.innerHTML = '';
            const element = document.createElement('product-recommendations');
            element.className = 'complementary-products quick-add-hidden is-accordion';
            element.dataset.url = `/recommendations/products?limit=3&intent=complementary&scenario=${name}`;
            element.dataset.sectionId = section;
            element.dataset.productId = '99';
            host.append(element);
            element.scrollIntoView();
            for (let i = 0; i < 50 && window.__requests.length === 0; i += 1) await new Promise((r) => setTimeout(r, 20));
            await new Promise((r) => setTimeout(r, 100));
            const request = window.__requests.pop();
            return {
              request,
              connected: element.isConnected,
              ds: Boolean(element.querySelector('.plt-faq details[open] ul.plt-product-grid')),
              paged: Boolean(element.querySelector('[data-plt-carousel]')),
              cards: element.querySelectorAll('.plt-product-card').length,
            };
          },
          {name, section: SECTION},
        );
      const ds = await load('live');
      assert.match(ds.request, /&product_id=99&section_id=template--main$/);
      assert.deepEqual([ds.connected, ds.ds, ds.paged, ds.cards], [true, true, false, 3], `${width}: DS list kept after load`);
      const paged = await load('dots');
      assert.deepEqual([paged.connected, paged.ds, paged.paged, paged.cards], [true, true, true, 5], `${width}: paged list kept after load`);
      // The inserted carousel is wired, and a second scan does not bind its buttons twice.
      await page.evaluate(() => window.PltCarousel.scan());
      await page.locator('#loader-host [data-plt-carousel-next]').click();
      await pageSettle();
      const inserted = await pagedState('#loader-host');
      assert.deepEqual(inserted.inView, [1], `${width}: inserted carousel turns one page`);
      assert.equal(inserted.current, 1);
      const empty = await load('initial');
      assert.equal(empty.connected, false, `${width}: no recommendations removes the block`);

      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
