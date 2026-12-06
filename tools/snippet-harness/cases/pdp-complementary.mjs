// WP-03.5 (C13c): main-product complementary products block on the DS Faq disclosure + ProductGrid.
//
// Renders the real `when 'complementary'` branch of sections/main-product.liquid (so the switch between the
// DS adapter snippets/product-detail-complementary.liquid and the legacy Dawn slideshow is exercised) with
// the real card-product snippet, for: the live template setup (collapsible row, 3 products, 3 per page, quick
// add), a plain heading with 2 products and no quick add, a list longer than one page (legacy slideshow) and
// the first, not-yet-performed render. The Dawn sheets the section loads are linked as the section links them,
// plus the PDP sheets unlayered. verify() checks DS typography, disclosure behaviour and grid layout at 375 and
// 1440 px, then runs the production ProductRecommendations (global.js) against those Section Rendering
// responses: the DS and legacy lists are kept, an empty response removes the block.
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
  legacy: {block: block('complementary_legacy', {product_list_limit: 5, products_per_page: 2}), count: 5, performed: true},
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

  // Legacy path: list longer than one page keeps the Dawn slideshow (U4).
  assert.match(html.legacy, /<slideshow-component class="slider-mobile-gutter">/);
  assert.match(html.legacy, /data-complementary-products/);
  assert.match(html.legacy, /component-complementary-products\.css/);
  assert.equal((html.legacy.match(/id="Slide-complementary_legacy-\d+"/g) || []).length, 3, 'legacy: 5 products / 2 per page');
  assert.doesNotMatch(html.legacy, /product-detail-complementary|plt-product-grid/);

  // First render (recommendations not performed yet): no list, no aside.
  assert.doesNotMatch(html.initial, /<aside|data-complementary-products|plt-product-grid|slideshow-component/);

  const dawn = DAWN_PDP_SHEETS.map(
    (file) => `<style data-source="${file}">${fs.readFileSync(path.join(process.cwd(), 'assets', file), 'utf8')}</style>`,
  ).join('\n');
  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <span id="probe-label" class="theme-label-bold">x</span>
    <span id="probe-headline" class="theme-headline-sm">x</span>
  </div>`;
  // The quick view bridge is exercised by product-card-quick-add; the quick add markup stays.
  const page = (out) => out.replace(/<script src="[^"]*plt-quick-view-bridge\.js"[^>]*><\/script>/g, '');

  const responses = ['live', 'legacy', 'initial']
    .map((name) => `<template id="response-${name}"><div id="shopify-section-${SECTION}">${page(html[name])}</div></template>`)
    .join('\n');

  // A PDP info column: blocks stack like product__info-container children.
  return `${dawn}${probes}
<div class="product__info-container" style="max-width:40rem">
  <section class="case" id="case-live"><h3>Complementary — live template</h3>${page(html.live)}</section>
  <section class="case" id="case-plain"><h3>Complementary — plain heading</h3>${page(html.plain)}</section>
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
              legacy: Boolean(element.querySelector('slideshow-component')),
              cards: element.querySelectorAll('.plt-product-card').length,
            };
          },
          {name, section: SECTION},
        );
      const ds = await load('live');
      assert.match(ds.request, /&product_id=99&section_id=template--main$/);
      assert.deepEqual([ds.connected, ds.ds, ds.legacy, ds.cards], [true, true, false, 3], `${width}: DS list kept after load`);
      const legacy = await load('legacy');
      assert.deepEqual([legacy.connected, legacy.ds, legacy.legacy, legacy.cards], [true, false, true, 5], `${width}: legacy slideshow kept`);
      const empty = await load('initial');
      assert.equal(empty.connected, false, `${width}: no recommendations removes the block`);

      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
