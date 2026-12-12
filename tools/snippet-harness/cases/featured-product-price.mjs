// WP-03.5 (C13d): featured-product price block and view-details link on the DS.
//
// Renders the real info column of sections/featured-product.liquid (the block loop and the
// view-details link) with text / title / price / sku / variant_picker blocks, next to the Dawn sheets
// the section still loads unlayered (section-main-product.css, section-featured-product.css,
// component-volume-pricing.css) plus component-price.css, which another section of the page may load
// (the header no longer does, C22da). Checks: the price block is product-detail-price (sale price visible, compare
// struck, DS badges, tax note, installment form with an id), the editor placeholder (sample price, no
// badge, no installment form, disabled link), and the DS view-details link. A live host then runs the
// production VariantSelects + product-info.js Section Rendering flow: #price-<section> follows the
// selected variant, an unavailable combination hides it, and the installment variant id now follows
// the selection too (the Dawn form had no id, so product-info.js never updated it).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const ORIGIN = 'https://harness.test';
const CASE = 'featured-product-price';
const SECTION = 'featured';
const responsesPath = (root) => harnessOutPath(root, CASE).replace(/\.html$/, '.responses.json');

const money = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;
// Built from parts: Tailwind v4 also scans this file and a literal would add an unused utility.
const STRUCK = ['line', 'through'].join('-');

const COLORS = [
  {id: 11, name: 'Red', swatch: {color: {rgb: '200, 20, 40'}}},
  {id: 12, name: 'Blue', swatch: {color: {rgb: '20, 40, 200'}}},
];
const SIZES = [
  {id: 21, name: 'S'},
  {id: 22, name: 'L'},
];
// Red/S on sale, Red/L sold out, Blue/S regular, Blue/L does not exist.
const VARIANTS = [
  {id: 101, title: 'Red / S', options: ['Red', 'S'], available: true, price: 1999, compare_at_price: 2999, sku: 'RS-1'},
  {id: 102, title: 'Red / L', options: ['Red', 'L'], available: false, price: 2499, compare_at_price: null, sku: 'RL-1'},
  {id: 103, title: 'Blue / S', options: ['Blue', 'S'], available: true, price: 2499, compare_at_price: null, sku: ''},
];
const findVariant = (colorId, sizeId) => {
  const color = COLORS.find((value) => value.id === colorId).name;
  const size = SIZES.find((value) => value.id === sizeId).name;
  return VARIANTS.find((variant) => variant.options[0] === color && variant.options[1] === size) ?? null;
};

const product = (colorId, sizeId) => {
  const values = (list, selectedId) =>
    list.map((value) => ({...value, available: true, product_url: '/products/demo', selected: value.id === selectedId}));
  const colors = values(COLORS, colorId);
  const sizes = values(SIZES, sizeId);
  const variant = findVariant(colorId, sizeId);
  return {
    id: 9,
    title: 'Harness <Featured> & co',
    url: '/products/demo',
    vendor: 'Harness Vendor',
    media: [],
    price_min: 1999,
    price_max: 2499,
    price_varies: true,
    compare_at_price_varies: false,
    quantity_price_breaks_configured: false,
    'quantity_price_breaks_configured?': false,
    has_only_default_variant: false,
    selected_or_first_available_variant: variant,
    options_with_values: [
      {position: 1, name: 'Color', selected_value: colors.find((value) => value.selected), values: colors},
      {position: 2, name: 'Size', selected_value: sizes.find((value) => value.selected), values: sizes},
    ],
  };
};

const block = (id, type, settings = {}) => ({id, type, settings, shopify_attributes: `data-harness-block="${id}"`});
const BLOCKS = [
  block('vendor', 'text', {text: 'Harness Vendor', text_style: 'uppercase'}),
  block('title', 'title', {heading_size: 'h1'}),
  block('price', 'price'),
  block('sku', 'sku', {text_style: 'body'}),
  block('picker', 'variant_picker', {picker_type: 'button', swatch_shape: 'circle'}),
];

// The section's info column: the block loop and the view-details link, as Shopify renders them.
export function infoColumn(section) {
  const start = section.indexOf('<div class="product__info-wrapper grid__item');
  const end = section.indexOf('</section>', start);
  assert(start >= 0 && end > start, 'featured-product: info column');
  return `${section.slice(start, end)}</section></div>`;
}

const DAWN_SHEETS = [
  'section-main-product.css',
  'section-featured-product.css',
  'component-volume-pricing.css',
  'component-price.css',
];

export default async ({engine}) => {
  engine.registerFilter('money', money);
  engine.registerFilter('money_with_currency', (cents) => `${money(cents)} USD`);
  engine.registerFilter('payment_terms', () => '<shopify-payment-terms data-harness-terms></shopify-payment-terms>');
  engine.registerFilter('image_url', (image) => image?.url ?? '');
  engine.registerFilter('inline_asset_content', (file) => {
    const filePath = path.join(process.cwd(), 'assets', file);
    return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8').trim() : '<svg aria-hidden="true"></svg>';
  });

  const section = fs.readFileSync(path.join(process.cwd(), 'sections/featured-product.liquid'), 'utf8');
  // The section delegates the price block to the adapter and no longer loads the Dawn price sheet.
  assert.match(section, /render 'product-detail-price',\s+product: product,\s+block: block,\s+section_id: section\.id,\s+placeholder: placeholder/);
  assert.doesNotMatch(section, /component-price\.css/);
  assert.doesNotMatch(section, /render 'price'/);
  // Schema unchanged for the blocks this cycle touches.
  const schema = section.slice(section.indexOf('{% schema %}'));
  for (const type of ['text', 'title', 'price', 'sku', 'quantity_selector', 'variant_picker', 'buy_buttons', 'share']) {
    assert.match(schema, new RegExp(`"type": "${type}"`), `schema keeps block ${type}`);
  }
  assert.match(schema, /"id": "heading_size"/);

  const column = infoColumn(section);
  // Each case gets its own section id: the picker's label/for and the price ids must stay unique.
  const render = async ({current, id = SECTION, placeholder = false, shop = {}, cart = {}}) => {
    const sectionObj = {id, blocks: BLOCKS, settings: {}};
    // product / section / settings / cart / shop are Shopify globals, visible inside {% render %}.
    const globals = {
      settings: {currency_code_enabled: false, animations_reveal_on_scroll: false},
      section: sectionObj,
      cart,
      shop: {shipping_policy: {body: ''}, ...shop},
    };
    const html = await engine.parseAndRender(column, {product: current, placeholder}, {globals});
    // No Dawn price hooks anywhere in the price block.
    assert.doesNotMatch(html, /class="[^"]*\b(?:price(?:--|__|-item)[\w-]+|price|volume-pricing-note|product__tax|product__view-details|animate-arrow)(?=[\s"])/);
    return html;
  };
  const host = (inner, form = '') => `<div class="featured-product product product--medium grid grid--1-col grid--2-col-tablet">
      <div class="grid__item product__media-wrapper"></div>
      ${inner}
      ${form}
    </div>`;

  const sale = await render({
    current: product(11, 21),
    id: 'static-sale',
    cart: {taxes_included: true, duties_included: false},
    shop: {shipping_policy: {body: '<p>Policy</p>', url: '/policies/shipping-policy'}},
  });
  const placeholder = await render({current: null, id: 'static-placeholder', placeholder: true});
  assert.match(placeholder, /role="link" aria-disabled="true"/);

  const productInfo = async (colorId, sizeId) => {
    const current = product(colorId, sizeId);
    const variant = current.selected_or_first_available_variant;
    if (!variant) current.selected_or_first_available_variant = null;
    const inner = await render({current});
    return `<product-info id="FeaturedProduct-${SECTION}" data-section="${SECTION}" data-product-id="9" data-update-url="false" data-url="/products/demo">
      ${host(inner, `<form id="product-form-${SECTION}"><input type="hidden" name="id" value="${variant?.id ?? ''}"></form>`)}
    </product-info>`;
  };

  const responses = {};
  for (const color of COLORS) {
    for (const size of SIZES) {
      const key = `/products/demo?section_id=${SECTION}&option_values=${color.id},${size.id}`;
      responses[key] = `<div id="shopify-section-${SECTION}">${await productInfo(color.id, size.id)}</div>`;
    }
  }
  fs.mkdirSync(path.dirname(responsesPath(process.cwd())), {recursive: true});
  fs.writeFileSync(responsesPath(process.cwd()), JSON.stringify(responses));

  const constants = await engine.parseAndRender("{% render '_global-constants' %}", {
    request: {origin: ORIGIN},
    routes: {},
    shop: {permanent_domain: 'harness'},
  });
  const dawn = DAWN_SHEETS.map(
    (file) => `<style data-source="${file}">${fs.readFileSync(path.join(process.cwd(), 'assets', file), 'utf8')}</style>`,
  ).join('\n');
  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <span id="probe-accent" style="font-family:var(--plt-font-accent);color:var(--plt-color-primary)">x</span>
    <span id="probe-meta" style="font-family:var(--plt-font-body);font-size:0.875rem;color:var(--plt-color-meta)">x</span>
    <a id="probe-link" class="d-link d-link-hover theme-label-bold" href="#probe">x</a>
  </div>`;

  return `${dawn}${constants}${probes}
<section class="case" id="case-sale"><h3>Sale, tax note</h3>${host(sale)}</section>
<section class="case" id="case-placeholder"><h3>Editor placeholder</h3>${host(placeholder)}</section>
<section class="case" id="case-live"><h3>Live: VariantSelects + product-info.js</h3>${await productInfo(11, 21)}</section>`;
};

export async function verify({root}) {
  const responses = JSON.parse(fs.readFileSync(responsesPath(root), 'utf8'));
  const html = fs.readFileSync(harnessOutPath(root, CASE), 'utf8');
  const global = fs.readFileSync(path.join(root, 'assets/global.js'), 'utf8');
  const slice = (startMarker, endMarker) => {
    const start = global.indexOf(startMarker);
    const end = global.indexOf(endMarker, start);
    assert(start >= 0 && end > start, `global.js: ${startMarker}`);
    return global.slice(start, end + endMarker.length);
  };
  const scripts = [
    fs.readFileSync(path.join(root, 'assets/pubsub.js'), 'utf8'),
    slice('class HTMLUpdateUtility', '\n}\n'),
    slice('class VariantSelects extends HTMLElement', "customElements.define('variant-selects', VariantSelects);"),
    fs.readFileSync(path.join(root, 'assets/product-info.js'), 'utf8'),
  ];

  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      const errors = [];
      const requests = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.route(`${ORIGIN}/**`, (route) => {
        const url = new URL(route.request().url());
        const key = decodeURIComponent(url.pathname + url.search);
        if (key === '/') return route.fulfill({contentType: 'text/html', body: html});
        requests.push(key);
        const body = responses[key];
        return body ? route.fulfill({contentType: 'text/html', body}) : route.fulfill({status: 404, body: ''});
      });
      await page.goto(`${ORIGIN}/`);

      const read = (scope) =>
        page.evaluate((selector) => {
          const root = document.querySelector(selector);
          const box = (el) => (el ? el.getBoundingClientRect() : null);
          const style = (el) => (el ? getComputedStyle(el) : null);
          const visible = (el) => Boolean(el && box(el).width > 0 && box(el).height > 0 && style(el).visibility !== 'hidden');
          const price = root.querySelector('.plt-product-detail__price');
          const current = root.querySelector('[data-plt-price-current]');
          const compare = root.querySelector('[data-plt-price-compare]');
          const badge = root.querySelector('[data-plt-price-badge]');
          const note = root.querySelector('[data-plt-price-tax-note]');
          const link = root.querySelector('[data-plt-view-details]');
          const arrow = link?.querySelector('svg');
          const container = root.querySelector('.product__info-container');
          return {
            priceFont: style(price)?.fontFamily,
            priceColor: style(price)?.color,
            current: current?.textContent.trim(),
            currentVisible: visible(current),
            compare: compare?.textContent.trim() ?? null,
            compareVisible: visible(compare),
            compareDecoration: style(compare)?.textDecorationLine,
            badge: badge ? {kind: badge.dataset.pltPriceBadge, visible: visible(badge), classes: badge.className} : null,
            noteFont: style(note)?.fontFamily ?? null,
            noteLink: note?.querySelector('a') ? {cls: note.querySelector('a').className, href: note.querySelector('a').getAttribute('href')} : null,
            installment: root.querySelector('form.installment')?.getAttribute('id') ?? null,
            installmentValue: root.querySelector('form.installment input[name="id"]')?.value ?? null,
            terms: Boolean(root.querySelector('form.installment shopify-payment-terms')),
            title: root.querySelector('h2.product__title')?.textContent.trim(),
            sku: root.querySelector(`[id^="Sku-"]`)?.textContent.replace(/\s+/g, ' ').trim(),
            link: link && {
              text: link.textContent.trim(),
              href: link.getAttribute('href'),
              disabled: link.getAttribute('aria-disabled'),
              role: link.getAttribute('role'),
              color: style(link).color,
              font: style(link).fontFamily,
              weight: style(link).fontWeight,
              decoration: style(link).textDecorationLine,
              display: style(link).display,
              visible: visible(link),
              inside: box(link).right <= box(container).right + 1 && box(link).left >= box(container).left - 1,
              arrow: arrow && {
                width: Math.round(box(arrow).width),
                height: Math.round(box(arrow).height),
                hidden: arrow.getAttribute('aria-hidden'),
                classes: arrow.getAttribute('class'),
                fill: style(arrow.querySelector('path')).fill,
              },
            },
          };
        }, scope);
      const probe = await page.evaluate(() => {
        const s = (id) => getComputedStyle(document.getElementById(id));
        return {
          accent: s('probe-accent').fontFamily,
          primary: s('probe-accent').color,
          meta: s('probe-meta').fontFamily,
          link: {color: s('probe-link').color, font: s('probe-link').fontFamily, weight: s('probe-link').fontWeight, decoration: s('probe-link').textDecorationLine},
        };
      });

      // Price block: product-detail-price wins over the Dawn sheets.
      const sale = await read('#case-sale');
      assert.equal(sale.current, '$19.99');
      assert(sale.currentVisible, `${width}: sale price hidden (Dawn .price--on-sale rules)`);
      assert.equal(sale.compare, '$29.99');
      assert(sale.compareVisible);
      assert.equal(sale.compareDecoration, STRUCK);
      assert.deepEqual(sale.badge && {kind: sale.badge.kind, visible: sale.badge.visible}, {kind: 'sale', visible: true});
      assert.match(sale.badge.classes, /\bd-badge-secondary\b/);
      assert.equal(sale.priceFont, probe.accent, `${width}: price font is the DS accent font`);
      assert.equal(sale.priceColor, probe.primary, `${width}: price colour is the DS primary`);
      assert.equal(sale.noteFont, probe.meta, `${width}: tax note uses DS theme-meta`);
      assert.deepEqual(sale.noteLink, {cls: 'd-link', href: '/policies/shipping-policy'});
      assert.match(
        await page.locator('#case-sale [data-plt-price-tax-note]').textContent(),
        /Taxes included\. Shipping calculated at checkout/,
        'space between the taxes and shipping sentences',
      );
      assert.equal(sale.installment, 'product-form-installment-static-sale');
      assert.equal(sale.installmentValue, '101');
      assert(sale.terms, 'Shopify payment terms kept in the installment form');
      // Blocks outside this cycle still render (title keeps heading_size until U1).
      assert.equal(sale.title, 'Harness <Featured> & co');
      assert.equal(sale.sku, 'SKU:RS-1');

      // View-details link: DS link, the Dawn sheets do not restyle it.
      assert.equal(sale.link.text, 'View full details');
      assert.equal(sale.link.href, '/products/demo');
      assert(sale.link.visible);
      assert.equal(sale.link.display, 'inline-flex');
      assert.equal(sale.link.color, probe.link.color, `${width}: view-details colour is the DS link colour`);
      assert.equal(sale.link.font, probe.link.font, `${width}: view-details uses the DS label font`);
      assert.equal(sale.link.weight, probe.link.weight);
      assert.equal(sale.link.decoration, probe.link.decoration);
      assert(sale.link.inside, `${width}: view-details inside the info column`);
      assert.deepEqual(sale.link.arrow, {width: 16, height: 16, hidden: 'true', classes: 'size-4 shrink-0', fill: sale.link.color});
      await page.hover('#case-sale [data-plt-view-details]');
      assert.equal(
        await page.$eval('#case-sale [data-plt-view-details]', (el) => getComputedStyle(el).textDecorationLine),
        'underline',
        'd-link-hover underlines on hover',
      );

      // Editor placeholder: sample price, no badge or installment form, disabled link.
      const placeholder = await read('#case-placeholder');
      assert.equal(placeholder.current, '$19.99');
      assert(placeholder.currentVisible);
      assert.equal(placeholder.badge, null);
      assert.equal(placeholder.compare, null);
      assert.equal(placeholder.installment, null);
      assert.equal(placeholder.title, 'Example product title');
      assert.deepEqual(
        {href: placeholder.link.href, role: placeholder.link.role, disabled: placeholder.link.disabled},
        {href: null, role: 'link', disabled: 'true'},
      );

      // Live Section Rendering: price and installment variant id follow the selection.
      for (const content of scripts) await page.addScriptTag({content});
      const live = page.locator('#case-live');
      const choose = async (optionName, valueId) => {
        const picker = live.locator('variant-selects').first();
        if (optionName === 'Color') {
          await picker.locator('label').filter({has: page.locator(`input[data-option-value-id="${valueId}"]`)}).click();
        } else {
          await picker.locator(`input[data-option-value-id="${valueId}"]`).click();
        }
      };
      const settle = (count) => page.waitForFunction((n) => window.__changes >= n, count);
      await page.evaluate(() => {
        window.__changes = 0;
        document.addEventListener('plt:variant-change', () => (window.__changes += 1));
      });

      let state = await read('#case-live');
      assert.equal(state.current, '$19.99');
      assert.equal(state.badge?.kind, 'sale');

      await choose('Size', 22); // Red / L: sold out
      await settle(1);
      state = await read('#case-live');
      assert.equal(state.current, '$24.99');
      assert.equal(state.badge?.kind, 'sold-out');
      assert.equal(state.compare, null);
      assert.equal(state.installmentValue, '102', 'installment variant id follows the selection');
      assert.equal(state.sku, 'SKU:RL-1');

      await choose('Color', 12); // Blue / L: no such variant
      await settle(2);
      assert.equal(await live.locator(`#price-${SECTION}`).isVisible(), false, 'unavailable combination hides the price');
      assert.equal(await live.locator(`#product-form-installment-${SECTION} input[name="id"]`).inputValue(), '');

      await choose('Size', 21); // Blue / S: regular
      await settle(3);
      state = await read('#case-live');
      assert.equal(await live.locator(`#price-${SECTION}`).isVisible(), true, 'price shown again');
      assert.equal(state.current, '$24.99');
      assert.equal(state.badge, null);
      assert.equal(state.installmentValue, '103');
      assert.equal(state.priceFont, probe.accent);

      assert.deepEqual(requests, [
        `/products/demo?section_id=${SECTION}&option_values=11,22`,
        `/products/demo?section_id=${SECTION}&option_values=12,22`,
        `/products/demo?section_id=${SECTION}&option_values=12,21`,
      ]);
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2),
        `${width}: horizontal overflow`,
      );
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
