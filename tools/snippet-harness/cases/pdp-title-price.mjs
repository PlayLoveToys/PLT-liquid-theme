// WP-03.5 (C13a): main-product title and price blocks on the DS Product Detail contract.
//
// Renders the real adapters (snippets/product-detail-title.liquid, snippets/product-detail-price.liquid)
// next to the Dawn sheets a PDP still loads unlayered (section-main-product.css, component-price.css when
// another section loads it, component-volume-pricing.css) and checks that DS styles win:
// sale price visible (Dawn `.price--on-sale .price__regular` used to hide it), compare struck through,
// DS badges, title typography, tax/shipping note, installment form and the quick-add title toggle.
// A live host then runs the production VariantSelects + product-info.js Section Rendering flow and
// checks that #price-<section> and the installment variant id follow the selected variant.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const ORIGIN = 'https://harness.test';
const CASE = 'pdp-title-price';
const SECTION = 'main';
const responsesPath = (root) => harnessOutPath(root, CASE).replace(/\.html$/, '.responses.json');

const money = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;
// Built from parts: Tailwind v4 also scans this file (automatic source detection) and the literal
// would add an unused utility to assets/theme.css.
const STRUCK = ['line', 'through'].join('-');

const COLORS = [
  {id: 11, name: 'Red', swatch: {color: {rgb: '200, 20, 40'}}},
  {id: 12, name: 'Blue', swatch: {color: {rgb: '20, 40, 200'}}},
];
const SIZES = [
  {id: 21, name: 'S'},
  {id: 22, name: 'L'},
];
// Red/S on sale, Red/L sold out, Blue/S regular with a unit price, Blue/L does not exist.
const VARIANTS = [
  {id: 101, title: 'Red / S', options: ['Red', 'S'], available: true, price: 1999, compare_at_price: 2999},
  {id: 102, title: 'Red / L', options: ['Red', 'L'], available: false, price: 2499, compare_at_price: null},
  {
    id: 103,
    title: 'Blue / S',
    options: ['Blue', 'S'],
    available: true,
    price: 2499,
    compare_at_price: null,
    unit_price: 1250,
    unit_price_measurement: {reference_value: 100, reference_unit: 'ml'},
  },
];
const findVariant = (colorId, sizeId) => {
  const color = COLORS.find((value) => value.id === colorId).name;
  const size = SIZES.find((value) => value.id === sizeId).name;
  return VARIANTS.find((variant) => variant.options[0] === color && variant.options[1] === size) ?? null;
};

const product = (variant, extra = {}) => ({
  id: 9,
  title: 'Harness <Product> & co',
  url: '/products/demo',
  price_min: 1999,
  price_max: 2499,
  price_varies: true,
  compare_at_price_varies: false,
  quantity_price_breaks_configured: false,
  'quantity_price_breaks_configured?': false,
  selected_or_first_available_variant: variant,
  ...extra,
});

const STATIC = {
  regular: {product: product(VARIANTS[2])},
  sale: {product: product(VARIANTS[0])},
  'sold-out': {product: product(VARIANTS[1])},
  'compare-suppressed': {product: product(VARIANTS[0], {price_varies: false, compare_at_price_varies: true})},
  volume: {
    product: product(VARIANTS[0], {quantity_price_breaks_configured: true, 'quantity_price_breaks_configured?': true}),
  },
  currency: {product: product(VARIANTS[0]), settings: {currency_code_enabled: true}},
  // $75 and up: free shipping badge for an available variant, none when it is sold out.
  'free-shipping': {product: product({...VARIANTS[2], id: 104, price: 9999, unit_price: null, unit_price_measurement: null})},
  'free-shipping-sold-out': {product: product({...VARIANTS[1], id: 105, price: 9999})},
  'tax-note': {
    product: product(VARIANTS[2]),
    cart: {taxes_included: true, duties_included: false},
    shop: {shipping_policy: {body: '<p>Policy</p>', url: '/policies/shipping-policy'}},
  },
};

const DAWN_PDP_SHEETS = ['section-main-product.css', 'component-price.css', 'component-volume-pricing.css', 'quick-add.css'];

export default async ({engine}) => {
  // R11: the Dawn "show more" sheet is retired; the PDP volume pricing button keeps component-volume-pricing.css.
  assertRetiredAsset(process.cwd(), 'component-show-more.css');
  assert.match(
    fs.readFileSync(path.join(process.cwd(), 'assets/component-volume-pricing.css'), 'utf8'),
    /volume-pricing show-more-button \{/,
    'component-volume-pricing.css must keep the show-more-button rules used by the PDP volume pricing list',
  );

  engine.registerFilter('money', money);
  engine.registerFilter('money_with_currency', (cents) => `${money(cents)} USD`);
  engine.registerFilter('payment_terms', () => '<shopify-payment-terms data-harness-terms></shopify-payment-terms>');
  engine.registerFilter('image_url', (image) => image.url);

  const priceTpl = "{% render 'product-detail-price', product: product, block: block, section_id: section_id %}";
  const titleTpl = "{% render 'product-detail-title', product: product, block: block %}";
  const block = {shopify_attributes: 'data-harness-block'};
  const globals = {settings: {currency_code_enabled: false, free_shipping_threshold: 75}, cart: {}, shop: {shipping_policy: {body: ''}}};

  const statics = [];
  for (const [name, data] of Object.entries(STATIC)) {
    // settings / cart / shop are Shopify globals, visible inside {% render %}: pass them as LiquidJS globals.
    const {product: fixture, ...shopGlobals} = data;
    const html = await engine.parseAndRender(
      priceTpl,
      {product: fixture, block, section_id: `static-${name}`},
      {globals: {...globals, ...shopGlobals}},
    );
    // No Dawn price hooks: component-price.css must not be able to restyle or hide the DS price.
    assert.doesNotMatch(html, /class="[^"]*\b(?:price(?:--|__|-item)[\w-]*|price|unit-price|caption(?:-large)?|rte)(?=[\s"])/, name);
    statics.push(`<section class="case" id="case-${name}"><h3>Price — ${name}</h3>${html}</section>`);
  }

  const title = await engine.parseAndRender(titleTpl, {product: product(VARIANTS[0]), block});
  assert.match(title, /Harness &lt;Product&gt; &amp; co/);
  assert.doesNotMatch(title, /class="h1"/);

  // The section delegates both blocks to the adapters and no longer loads component-price.css.
  const section = fs.readFileSync(path.join(process.cwd(), 'sections/main-product.liquid'), 'utf8');
  assert.match(section, /render 'product-detail-title', product: product, block: block/);
  assert.match(section, /render 'product-detail-price', product: product, block: block, section_id: section\.id/);
  assert.doesNotMatch(section, /component-price\.css/);

  const productInfo = async (colorId, sizeId) => {
    const values = (list, selectedId) =>
      list.map((value) => ({...value, available: true, product_url: '/products/demo', selected: value.id === selectedId}));
    const colors = values(COLORS, colorId);
    const sizes = values(SIZES, sizeId);
    const variant = findVariant(colorId, sizeId);
    const current = {
      ...product(variant ?? VARIANTS[0]),
      has_only_default_variant: false,
      options_with_values: [
        {position: 1, name: 'Color', selected_value: colors.find((value) => value.selected), values: colors},
        {position: 2, name: 'Size', selected_value: sizes.find((value) => value.selected), values: sizes},
      ],
    };
    if (!variant) current.selected_or_first_available_variant = null;
    const picker = await engine.parseAndRender(
      "{% render 'product-variant-picker', product: product, block: block, product_form_id: form_id, section: section %}",
      {
        product: current,
        section: {id: SECTION},
        form_id: `product-form-${SECTION}`,
        block: {settings: {picker_type: 'button', swatch_shape: 'circle'}, shopify_attributes: ''},
      },
    );
    const titleHtml = await engine.parseAndRender(titleTpl, {product: current, block});
    const priceHtml = variant
      ? await engine.parseAndRender(priceTpl, {...globals, product: current, block, section_id: SECTION})
      : '';
    return `<product-info id="MainProduct-${SECTION}" data-section="${SECTION}" data-update-url="false" data-url="/products/demo">
      <div class="product__info-container">
        ${titleHtml}
        ${priceHtml}
        <form id="product-form-${SECTION}"><input type="hidden" name="id" value="${variant?.id ?? ''}"></form>
        ${picker}
      </div>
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

  const dawn = DAWN_PDP_SHEETS.map(
    (file) => `<style data-source="${file}">${fs.readFileSync(path.join(process.cwd(), 'assets', file), 'utf8')}</style>`,
  ).join('\n');
  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <span id="probe-accent" style="font-family:var(--plt-font-accent);color:var(--plt-color-primary)">x</span>
    <span id="probe-display" style="font-family:var(--plt-font-display);font-size:var(--plt-text-display)">x</span>
    <span id="probe-meta" style="font-family:var(--plt-font-body);font-size:0.875rem;color:var(--plt-color-meta)">x</span>
  </div>`;

  return `${dawn}${constants}${probes}
<section class="case" id="case-title"><h3>Title (product page)</h3>${title}</section>
<section class="case" id="case-quick-add"><h3>Title inside quick-add-modal</h3><quick-add-modal>${title}</quick-add-modal></section>
${statics.join('\n')}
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
          const price = root.querySelector('.plt-product-detail__price');
          const current = root.querySelector('[data-plt-price-current]');
          const compare = root.querySelector('[data-plt-price-compare]');
          const badge = root.querySelector('[data-plt-price-badge]');
          const unit = root.querySelector('[data-plt-unit-price]');
          const note = root.querySelector('[data-plt-price-tax-note]');
          const free = root.querySelector('[data-plt-free-shipping]');
          const freeIcon = free?.querySelector('svg');
          const visible = (el) => Boolean(el && box(el).width > 0 && box(el).height > 0 && style(el).visibility !== 'hidden');
          return {
            priceFont: style(price)?.fontFamily,
            priceColor: style(price)?.color,
            current: current?.textContent.trim(),
            currentVisible: visible(current),
            currentDecoration: style(current)?.textDecorationLine,
            compare: compare?.textContent.trim() ?? null,
            compareVisible: visible(compare),
            compareDecoration: style(compare)?.textDecorationLine,
            badge: badge ? {kind: badge.dataset.pltPriceBadge, visible: visible(badge), classes: badge.className} : null,
            unit: unit?.textContent.replace(/\s+/g, ' ').trim() ?? null,
            free: free
              ? {
                  text: free.textContent.replace(/\s+/g, ' ').trim(),
                  visible: visible(free),
                  inPrice: Boolean(free.closest('[id^="price-"]')),
                  fontSize: parseFloat(style(free).fontSize),
                  color: style(free).color,
                  background: style(free).backgroundColor,
                  iconSize: Math.round(box(freeIcon).width),
                  iconHidden: freeIcon?.getAttribute('aria-hidden'),
                }
              : null,
            noteFont: style(note)?.fontFamily,
            noteLink: note?.querySelector('a') ? {cls: note.querySelector('a').className, href: note.querySelector('a').getAttribute('href')} : null,
            installment: root.querySelector('form.installment')?.getAttribute('id'),
            installmentValue: root.querySelector('form.installment input[name="id"]')?.value,
            terms: Boolean(root.querySelector('form.installment shopify-payment-terms')),
            labels: [...root.querySelectorAll('.plt-product-detail__price .sr-only')].map((el) => el.textContent.trim()),
            srOnlyWidth: Math.max(0, ...[...root.querySelectorAll('.sr-only')].map((el) => box(el).width)),
          };
        }, scope);
      const probe = await page.evaluate(() => {
        const s = (id) => getComputedStyle(document.getElementById(id));
        return {
          accent: s('probe-accent').fontFamily,
          primary: s('probe-accent').color,
          display: s('probe-display').fontFamily,
          displaySize: s('probe-display').fontSize,
          meta: s('probe-meta').fontFamily,
        };
      });

      const sale = await read('#case-sale');
      assert.equal(sale.current, '$19.99');
      assert(sale.currentVisible, `${width}: sale price hidden (Dawn .price--on-sale rules)`);
      assert.equal(sale.currentDecoration, 'none');
      assert.equal(sale.compare, '$29.99');
      assert(sale.compareVisible);
      assert.equal(sale.compareDecoration, STRUCK);
      assert.deepEqual(sale.badge && {kind: sale.badge.kind, visible: sale.badge.visible}, {kind: 'sale', visible: true});
      assert.match(sale.badge.classes, /\bd-badge-secondary\b/);
      assert.equal(sale.priceFont, probe.accent, `${width}: price font is the DS accent font`);
      assert.equal(sale.priceColor, probe.primary, `${width}: price colour is the DS primary`);
      assert.deepEqual(sale.labels, ['Sale price', 'Regular price']);
      assert(sale.srOnlyWidth <= 1, 'sr-only labels stay visually hidden');
      assert.equal(sale.installment, 'product-form-installment-static-sale');
      assert.equal(sale.installmentValue, '101');
      assert(sale.terms, 'Shopify payment terms kept in the installment form');

      // Free shipping badge from $75, inside #price-<section> so product-info.js swaps it with the variant.
      // Read under Dawn's 62.5% root (layout/theme.liquid), where a rem size would shrink.
      await page.evaluate(() => (document.documentElement.style.fontSize = '62.5%'));
      const freeShip = await read('#case-free-shipping');
      assert(freeShip.free, `${width}: free shipping badge rendered from $75`);
      assert.equal(freeShip.free.text, 'Free shipping');
      assert(freeShip.free.visible, `${width}: free shipping badge visible`);
      assert(freeShip.free.inPrice, 'free shipping badge inside #price-<section>');
      assert(freeShip.free.fontSize >= 16, `${width}: free shipping badge at least 16px (${freeShip.free.fontSize})`);
      assert(freeShip.free.iconSize >= 24, `${width}: truck icon at least 24px (${freeShip.free.iconSize})`);
      assert.equal(freeShip.free.iconHidden, 'true');
      assert.equal(freeShip.free.background, probe.primary, `${width}: badge on the DS primary`);
      assert.notEqual(freeShip.free.color, probe.primary, `${width}: badge text is not primary on primary`);
      assert.equal((await read('#case-free-shipping-sold-out')).free, null, 'no free shipping badge for a sold-out variant');
      await page.evaluate(() => (document.documentElement.style.fontSize = ''));

      const regular = await read('#case-regular');
      assert.equal(regular.current, '$24.99');
      assert(regular.currentVisible);
      assert.equal(regular.compare, null);
      assert.equal(regular.badge, null);
      assert.equal(regular.unit, 'Unit price $12.50 / per 100ml');
      assert.equal(regular.free, null, 'no free shipping badge under $75');
      assert.deepEqual(regular.labels, ['Regular price']);

      const soldOut = await read('#case-sold-out');
      assert.equal(soldOut.current, '$24.99');
      assert(soldOut.currentVisible);
      assert.deepEqual(soldOut.badge && {kind: soldOut.badge.kind, visible: soldOut.badge.visible}, {kind: 'sold-out', visible: true});

      const suppressed = await read('#case-compare-suppressed');
      assert.equal(suppressed.compare, null, 'Dawn rule kept: no compare when only compare-at prices vary');
      assert.equal(suppressed.badge?.kind, 'sale');

      const volume = await read('#case-volume');
      assert.equal(volume.current, '$19.99 - $24.99');
      assert(volume.currentVisible);
      assert.equal(volume.badge, null, 'no sale badge with volume pricing (Dawn rule)');
      assert.equal(
        await page.locator('#case-volume #Volume-Note-static-volume').textContent().then((text) => text.trim()),
        'Volume pricing available',
      );

      const currency = await read('#case-currency');
      assert.equal(currency.current, '$19.99 USD');
      assert.equal(currency.compare, '$29.99 USD');

      const tax = await read('#case-tax-note');
      assert.equal(tax.noteFont, probe.meta, `${width}: tax note uses DS theme-meta`);
      assert.deepEqual(tax.noteLink, {cls: 'd-link', href: '/policies/shipping-policy'});
      assert.match(await page.locator('#case-tax-note [data-plt-price-tax-note]').textContent(), /Taxes included\. Shipping calculated at checkout/);

      // Title: DS ProductDetail headline; the quick-add toggle (h1 here, link in the modal) is kept.
      const title = await page.evaluate(() => {
        const pick = (selector) => {
          const el = document.querySelector(selector);
          const style = getComputedStyle(el);
          return {display: style.display, font: style.fontFamily, size: style.fontSize, text: el.textContent.trim()};
        };
        return {
          h1: pick('#case-title .product__title > h1'),
          link: pick('#case-title .product__title > a'),
          linkHeading: pick('#case-title .product__title > a > h2'),
          modalH1: pick('#case-quick-add .product__title > h1'),
          modalLink: pick('#case-quick-add .product__title > a'),
        };
      });
      assert.equal(title.h1.text, 'Harness <Product> & co');
      assert.notEqual(title.h1.display, 'none');
      assert.equal(title.h1.font, probe.display, `${width}: title font is the DS display font`);
      assert.equal(title.h1.size, probe.displaySize, `${width}: title size is the DS display size`);
      assert.equal(title.link.display, 'none', 'product page hides the quick-add link');
      assert.equal(title.linkHeading.font, probe.display);
      assert.equal(title.modalH1.display, 'none', 'quick-add hides the h1');
      assert.notEqual(title.modalLink.display, 'none', 'quick-add shows the link to the product page');

      // Live Section Rendering: the price block and the installment variant id follow the selection.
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
      const settle = (count) => page.waitForFunction((n) => window.__requests >= n, count);
      await page.evaluate(() => {
        window.__requests = 0;
        document.addEventListener('plt:variant-change', () => (window.__requests += 1));
      });

      const initial = await read('#case-live');
      assert.equal(initial.current, '$19.99');
      assert.equal(initial.badge?.kind, 'sale');

      await choose('Size', 22); // Red / L: sold out
      await settle(1);
      let state = await read('#case-live');
      assert.equal(state.current, '$24.99');
      assert.equal(state.badge?.kind, 'sold-out');
      assert.equal(state.compare, null);
      assert.equal(state.installment, `product-form-installment-${SECTION}`);
      assert.equal(state.installmentValue, '102');

      await choose('Color', 12); // Blue / L: no such variant
      await settle(2);
      assert.equal(await live.locator(`#price-${SECTION}`).isVisible(), false, 'unavailable combination hides the price');
      assert.equal(await live.locator(`#product-form-installment-${SECTION} input[name="id"]`).inputValue(), '');

      await choose('Size', 21); // Blue / S: regular, unit price
      await settle(3);
      state = await read('#case-live');
      assert.equal(await live.locator(`#price-${SECTION}`).isVisible(), true, 'price shown again');
      assert.equal(state.current, '$24.99');
      assert.equal(state.badge, null);
      assert.equal(state.unit, 'Unit price $12.50 / per 100ml');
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
