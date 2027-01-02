// WP-03.3e (C11): DS VariantPicker bridge on combined-listing product swaps and high-variant products.
// Same-product selections keep the C10 behavior (plt:variant-change after Section Rendering).
// A selection whose option value belongs to a sibling product swaps the whole <product-info>
// (or <main>) and the swapped-in, connected <variant-selects> must then emit plt:variant-change
// with the sibling product's resolved variant and the correct previousVariantId.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const ORIGIN = 'https://harness.test';
const CASE = 'pdp-variant-combined';
const responsesPath = (root) => harnessOutPath(root, CASE).replace(/\.html$/, '.responses.json');

// Combined listing: the Color value "Other" belongs to the sibling product /products/other.
const DEMO_COLORS = [
  {id: 11, name: 'Pink & rose', product_url: '/products/demo', swatch: {color: {rgb: '200, 20, 80'}}},
  {id: 13, name: 'Other', product_url: '/products/other'},
];
const SIZES = [
  {id: 21, name: 'Small', product_url: '/products/demo'},
  {id: 22, name: 'Large', product_url: '/products/demo'},
];
const VARIANT_DEMO = {id: 101, title: 'Pink & rose / Small', options: ['Pink & rose', 'Small'], available: true, price: 1000};
const VARIANT_OTHER = {id: 201, title: 'Other / Small', options: ['Other', 'Small'], available: true, price: 1500};

// High-variant product: 3 options, 8×6×4 = 192 combinations; C8 has no variant with S2/M4.
const BIG_COLORS = Array.from({length: 8}, (_, i) => ({id: 31 + i, name: `C${i + 1}`, product_url: '/products/big'}));
const BIG_SIZES = Array.from({length: 6}, (_, i) => ({id: 41 + i, name: `S${i + 1}`, product_url: '/products/big'}));
const BIG_MATERIALS = Array.from({length: 4}, (_, i) => ({id: 51 + i, name: `M${i + 1}`, product_url: '/products/big'}));
const bigVariant = (color, size, material) => {
  if (color === 8) return null;
  const names = [`C${color}`, `S${size}`, `M${material}`];
  return {
    id: 9000 + (color - 1) * 24 + (size - 1) * 4 + (material - 1),
    title: names.join(' / '),
    options: names,
    available: true,
    price: 5000,
  };
};

// Hosts mirror main-product (full-page swap, URL updates) and featured-product (section swap).
const HOSTS = {
  main: {updateUrl: 'true', mainId: true, picker_type: 'dropdown', swatch_shape: 'circle'},
  featured: {updateUrl: 'false', picker_type: 'dropdown', swatch_shape: 'circle'},
  big: {updateUrl: 'false', picker_type: 'dropdown', swatch_shape: 'none'},
};

const productData = (handle, selectedIds, variant) => {
  if (handle === 'demo' || handle === 'other') {
    const colors = DEMO_COLORS.map((value) => ({...value, available: true, selected: value.id === selectedIds[0]}));
    const sizes = SIZES.map((value) => ({...value, available: true, selected: value.id === selectedIds[1]}));
    return {
      has_only_default_variant: false,
      options_with_values: [
        {position: 1, name: 'Color', selected_value: colors.find((value) => value.selected), values: colors},
        {position: 2, name: 'Size', selected_value: sizes.find((value) => value.selected), values: sizes},
      ],
      selected_or_first_available_variant: variant,
    };
  }
  const groups = [
    {name: 'Color', values: BIG_COLORS},
    {name: 'Size', values: BIG_SIZES},
    {name: 'Material', values: BIG_MATERIALS},
  ];
  return {
    has_only_default_variant: false,
    options_with_values: groups.map((group, index) => ({
      position: index + 1,
      name: group.name,
      values: group.values.map((value) => ({...value, available: true, selected: value.id === selectedIds[index]})),
      selected_value: group.values.find((value) => value.id === selectedIds[index]),
    })),
    selected_or_first_available_variant: variant,
  };
};

const productInfo = async (engine, sectionId, handle, selectedIds, variant) => {
  const host = HOSTS[sectionId];
  const picker = await engine.parseAndRender(
    "{% render 'product-variant-picker', product: product, block: block, product_form_id: form_id, section: section %}",
    {
      product: productData(handle, selectedIds, variant),
      section: {id: sectionId},
      form_id: `product-form-${sectionId}`,
      block: {settings: {picker_type: host.picker_type, swatch_shape: host.swatch_shape}, shopify_attributes: ''},
    },
  );
  const idAttr = host.mainId ? ' id="MainProduct-main"' : '';
  return `<product-info${idAttr} data-section="${sectionId}" data-update-url="${host.updateUrl}" data-url="/products/${handle}">
    <form id="product-form-${sectionId}"><input type="hidden" name="id" value="${variant?.id ?? ''}"></form>
    ${picker}
  </product-info>`;
};

export default async ({engine}) => {
  engine.registerFilter('image_url', (image) => image.url);

  const constants = await engine.parseAndRender("{% render '_global-constants' %}", {
    request: {origin: ORIGIN},
    routes: {},
    shop: {permanent_domain: 'harness'},
  });

  const fullPage = async (handle, selectedIds, variant) =>
    `<!doctype html><html><head><title>${handle === 'demo' ? 'Demo' : 'Other'}</title></head><body><main>${await productInfo(engine, 'main', handle, selectedIds, variant)}</main></body></html>`;
  const featuredFragment = async (handle, selectedIds, variant) =>
    `<div id="shopify-section-featured">${await productInfo(engine, 'featured', handle, selectedIds, variant)}</div>`;
  const bigFragment = async (selectedIds, variant) =>
    `<div id="shopify-section-big">${await productInfo(engine, 'big', 'big', selectedIds, variant)}</div>`;

  // Keyed by the exact request product-info.js makes for each selection.
  const responses = {
    // Combined-listing swaps (option value of a sibling product).
    '/products/other?option_values=13,21': await fullPage('other', [13, 21], VARIANT_OTHER),
    '/products/demo?option_values=11,21': await fullPage('demo', [11, 21], VARIANT_DEMO),
    '/products/other?section_id=featured&option_values=13,21': await featuredFragment('other', [13, 21], VARIANT_OTHER),
    '/products/demo?section_id=featured&option_values=11,21': await featuredFragment('demo', [11, 21], VARIANT_DEMO),
    // High-variant same-product selections on /products/big.
    '/products/big?section_id=big&option_values=31,42,51': await bigFragment([31, 42, 51], bigVariant(1, 2, 1)),
    '/products/big?section_id=big&option_values=31,42,54': await bigFragment([31, 42, 54], bigVariant(1, 2, 4)),
    '/products/big?section_id=big&option_values=38,42,54': await bigFragment([38, 42, 54], bigVariant(8, 2, 4)),
  };
  fs.mkdirSync(path.dirname(responsesPath(process.cwd())), {recursive: true});
  fs.writeFileSync(responsesPath(process.cwd()), JSON.stringify(responses));

  return `${constants}
<main>${await productInfo(engine, 'main', 'demo', [11, 21], VARIANT_DEMO)}</main>
<section id="featured-host">${await productInfo(engine, 'featured', 'demo', [11, 21], VARIANT_DEMO)}</section>
<section id="big-host">${await productInfo(engine, 'big', 'big', [31, 41, 51], bigVariant(1, 1, 1))}</section>`;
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
    const page = await browser.newPage({viewport: {width: 1280, height: 900}});
    const requests = [];
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route(`${ORIGIN}/**`, (route) => {
      const url = new URL(route.request().url());
      const key = decodeURIComponent(url.pathname + url.search);
      if (key === '/products/demo') return route.fulfill({contentType: 'text/html', body: html});
      requests.push(key);
      const body = responses[key];
      return body ? route.fulfill({contentType: 'text/html', body}) : route.fulfill({status: 404, body: ''});
    });
    await page.goto(`${ORIGIN}/products/demo`);
    for (const content of scripts) await page.addScriptTag({content});
    await page.evaluate(() => {
      window.log = [];
      document.addEventListener('plt:variant-change', (event) => {
        const host = event.target.closest('product-info');
        window.log.push({
          kind: 'plt',
          section: host?.dataset.section,
          tag: event.target.tagName,
          composed: event.composed,
          connected: event.target.isConnected,
          formValue: host?.querySelector('form input[name="id"]')?.value,
          detail: JSON.parse(JSON.stringify(event.detail)),
        });
      });
      subscribe(PUB_SUB_EVENTS.variantChange, ({data}) =>
        window.log.push({kind: 'shopify', section: data.sectionId, variantId: data.variant?.id ?? null})
      );
    });
    assert.deepEqual(await page.evaluate(() => window.log), [], 'no DS event on load');

    const pltEvents = (section) =>
      page.evaluate((s) => window.log.filter((entry) => entry.kind === 'plt' && entry.section === s), section);
    const waitPlt = (section, count) =>
      page.waitForFunction(
        ([s, n]) => window.log.filter((entry) => entry.kind === 'plt' && entry.section === s).length >= n,
        [section, count],
      );

    // --- Combined listing, main-product: full-page swap, title and URL follow the sibling product ---
    await page.locator('main variant-selects').first().locator('select[name="options[Color]"]').selectOption('Other');
    await page.waitForSelector('main product-info[data-url="/products/other"]');
    await waitPlt('main', 1);
    let events = await pltEvents('main');
    assert.equal(events.length, 1, 'exactly one DS event per swap');
    assert.deepEqual(events[0].detail, {
      variantId: '201',
      variant: {id: '201', options: ['Other', 'Small'], available: true, title: 'Other / Small'},
      available: true,
      selectedOptions: [
        {name: 'Color', value: 'Other'},
        {name: 'Size', value: 'Small'},
      ],
      previousVariantId: '101',
    });
    assert.equal(events[0].tag, 'VARIANT-SELECTS');
    assert.equal(events[0].composed, true);
    assert.equal(events[0].connected, true, 'emitted from the swapped-in, connected picker');
    assert.equal(events[0].formValue, '201');
    assert.equal(await page.evaluate(() => location.pathname + location.search), '/products/other?variant=201');
    assert.equal(await page.title(), 'Other');

    await page.locator('main variant-selects').first().locator('select[name="options[Color]"]').selectOption('Pink & rose');
    await page.waitForSelector('main product-info[data-url="/products/demo"]');
    await waitPlt('main', 2);
    events = await pltEvents('main');
    assert.equal(events.length, 2);
    assert.deepEqual(events[1].detail, {
      variantId: '101',
      variant: {id: '101', options: ['Pink & rose', 'Small'], available: true, title: 'Pink & rose / Small'},
      available: true,
      selectedOptions: [
        {name: 'Color', value: 'Pink & rose'},
        {name: 'Size', value: 'Small'},
      ],
      previousVariantId: '201',
    });

    // --- Combined listing, featured-product: section swap only, page URL unchanged ---
    const featuredLive = () => page.locator('#featured-host variant-selects').first();
    await featuredLive().locator('select[name="options[Color]"]').selectOption('Other');
    await page.waitForSelector('#featured-host product-info[data-url="/products/other"]');
    await waitPlt('featured', 1);
    events = await pltEvents('featured');
    assert.equal(events.length, 1);
    assert.equal(events[0].detail.variantId, '201');
    assert.equal(events[0].detail.previousVariantId, '101');
    assert.deepEqual(events[0].detail.selectedOptions, [
      {name: 'Color', value: 'Other'},
      {name: 'Size', value: 'Small'},
    ]);
    assert.equal(events[0].connected, true);
    assert.equal(await page.evaluate(() => location.pathname + location.search), '/products/demo?variant=101');

    await featuredLive().locator('select[name="options[Color]"]').selectOption('Pink & rose');
    await page.waitForSelector('#featured-host product-info[data-url="/products/demo"]');
    await waitPlt('featured', 2);
    events = await pltEvents('featured');
    assert.equal(events.length, 2);
    assert.equal(events[1].detail.variantId, '101');
    assert.equal(events[1].detail.previousVariantId, '201');

    // --- High-variant product: 3 option groups, same-product Section Rendering ---
    const bigLive = () => page.locator('#big-host variant-selects').first();
    await bigLive().locator('select[name="options[Size]"]').selectOption('S2');
    await waitPlt('big', 1);
    await bigLive().locator('select[name="options[Material]"]').selectOption('M4');
    await waitPlt('big', 2);
    await bigLive().locator('select[name="options[Color]"]').selectOption('C8');
    await waitPlt('big', 3);
    events = await pltEvents('big');
    assert.equal(events.length, 3, 'one DS event per selection on the high-variant product');
    assert.deepEqual(events[0].detail.selectedOptions, [
      {name: 'Color', value: 'C1'},
      {name: 'Size', value: 'S2'},
      {name: 'Material', value: 'M1'},
    ]);
    assert.equal(events[0].detail.variantId, String(bigVariant(1, 2, 1).id));
    assert.equal(events[1].detail.variantId, String(bigVariant(1, 2, 4).id));
    assert.deepEqual(events[2].detail, {
      variantId: null,
      variant: null,
      available: false,
      selectedOptions: [
        {name: 'Color', value: 'C8'},
        {name: 'Size', value: 'S2'},
        {name: 'Material', value: 'M4'},
      ],
      previousVariantId: String(bigVariant(1, 2, 4).id),
    });
    assert.equal(events[2].formValue, '', 'unavailable combination clears the form variant id');
    for (const entry of events) {
      assert.equal(entry.tag, 'VARIANT-SELECTS');
      assert.equal(entry.composed, true);
      assert.equal(entry.connected, true);
    }

    // Shopify pub/sub contract unchanged: variantChange only on same-product resolutions,
    // always before the DS event; product swaps publish no Shopify event (Dawn contract).
    const log = await page.evaluate(() => window.log);
    const sequence = (section) =>
      log
        .filter((entry) => entry.section === section)
        .map((entry) => (entry.kind === 'plt' ? `plt:${entry.detail.variantId}` : `shopify:${entry.variantId}`));
    assert.deepEqual(sequence('main'), ['plt:201', 'plt:101']);
    assert.deepEqual(sequence('featured'), ['plt:201', 'plt:101']);
    assert.deepEqual(sequence('big'), [
      `shopify:${bigVariant(1, 2, 1).id}`,
      `plt:${bigVariant(1, 2, 1).id}`,
      `shopify:${bigVariant(1, 2, 4).id}`,
      `plt:${bigVariant(1, 2, 4).id}`,
      'plt:null',
    ]);

    assert.deepEqual(requests, [
      '/products/other?option_values=13,21',
      '/products/demo?option_values=11,21',
      '/products/other?section_id=featured&option_values=13,21',
      '/products/demo?section_id=featured&option_values=11,21',
      '/products/big?section_id=big&option_values=31,42,51',
      '/products/big?section_id=big&option_values=31,42,54',
      '/products/big?section_id=big&option_values=38,42,54',
    ]);
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2),
      'horizontal overflow',
    );
    assert.deepEqual(errors, []);
    await page.close();
  } finally {
    await browser.close();
  }
}
