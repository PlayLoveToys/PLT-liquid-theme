// WP-03.3e (C10): bridge from the migrated Shopify option modes to the DS VariantPicker contract.
// Each selection goes through the production VariantSelects + product-info.js Section Rendering
// flow; once Shopify has resolved the variant, <variant-selects> must emit `plt:variant-change`
// with the contract payload while the Shopify pub/sub `variantChange` keeps working.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const ORIGIN = 'https://harness.test';
const CASE = 'pdp-variant-bridge';
const responsesPath = (root) => harnessOutPath(root, CASE).replace(/\.html$/, '.responses.json');

const COLORS = [
  {id: 11, name: 'Red & wine', swatch: {color: {rgb: '200, 20, 40'}}},
  {id: 12, name: 'Blue', swatch: {color: {rgb: '20, 40, 200'}}},
];
const SIZES = [
  {id: 21, name: 'S'},
  {id: 22, name: 'L'},
];
// Red/S available, Red/L sold out, Blue/S available, Blue/L does not exist.
const VARIANTS = [
  {id: 101, title: 'Red & wine / S', options: ['Red & wine', 'S'], available: true, price: 1000},
  {id: 102, title: 'Red & wine / L', options: ['Red & wine', 'L'], available: false, price: 1200},
  {id: 103, title: 'Blue / S', options: ['Blue', 'S'], available: true, price: 1000},
];
const findVariant = (colorId, sizeId) => {
  const color = COLORS.find((value) => value.id === colorId).name;
  const size = SIZES.find((value) => value.id === sizeId).name;
  return VARIANTS.find((variant) => variant.options[0] === color && variant.options[1] === size) ?? null;
};

// Both option layouts of the migrated modes: radio swatches + pills, and swatch dropdown + dropdown.
const HOSTS = {
  radios: {picker_type: 'button', swatch_shape: 'circle'},
  selects: {picker_type: 'dropdown', swatch_shape: 'circle'},
};

export default async ({engine}) => {
  engine.registerFilter('image_url', (image) => image.url);

  const productInfo = async (sectionId, colorId, sizeId) => {
    const values = (list, selectedId, product_url = '/products/demo') =>
      list.map((value) => ({...value, available: true, product_url, selected: value.id === selectedId}));
    const colors = values(COLORS, colorId);
    const sizes = values(SIZES, sizeId);
    const variant = findVariant(colorId, sizeId);
    const picker = await engine.parseAndRender(
      "{% render 'product-variant-picker', product: product, block: block, product_form_id: form_id, section: section %}",
      {
        product: {
          has_only_default_variant: false,
          options_with_values: [
            {position: 1, name: 'Color', selected_value: colors.find((value) => value.selected), values: colors},
            {position: 2, name: 'Size', selected_value: sizes.find((value) => value.selected), values: sizes},
          ],
          selected_or_first_available_variant: variant,
        },
        section: {id: sectionId},
        form_id: `product-form-${sectionId}`,
        block: {settings: HOSTS[sectionId], shopify_attributes: ''},
      },
    );
    return `<product-info id="product-info-${sectionId}" data-section="${sectionId}" data-update-url="false" data-url="/products/demo">
      <form id="product-form-${sectionId}"><input type="hidden" name="id" value="${variant?.id ?? ''}"></form>
      ${picker}
    </product-info>`;
  };

  const constants = await engine.parseAndRender("{% render '_global-constants' %}", {
    request: {origin: ORIGIN},
    routes: {},
    shop: {permanent_domain: 'harness'},
  });

  // Section Rendering responses keyed by the exact request product-info.js makes.
  const responses = {};
  for (const sectionId of Object.keys(HOSTS)) {
    for (const color of COLORS) {
      for (const size of SIZES) {
        const key = `/products/demo?section_id=${sectionId}&option_values=${color.id},${size.id}`;
        responses[key] = `<div id="shopify-section-${sectionId}">${await productInfo(sectionId, color.id, size.id)}</div>`;
      }
    }
  }
  fs.mkdirSync(path.dirname(responsesPath(process.cwd())), {recursive: true});
  fs.writeFileSync(responsesPath(process.cwd()), JSON.stringify(responses));

  const hosts = [];
  for (const sectionId of Object.keys(HOSTS)) {
    hosts.push(`<section id="host-${sectionId}">${await productInfo(sectionId, 11, 21)}</section>`);
  }
  return `${constants}<main>${hosts.join('\n')}</main>`;
};

export async function verify({root}) {
  // R19: the empty Dawn constants.js is retired; the inline snippet, rendered before pubsub.js, owns the constants.
  assertRetiredAsset(root, 'constants.js');
  const loader = fs.readFileSync(path.join(root, 'snippets/_global-scripts-defer.liquid'), 'utf8');
  const constantsAt = loader.indexOf("{% render '_global-constants' %}");
  assert(constantsAt >= 0 && constantsAt < loader.indexOf("'pubsub.js'"), '_global-constants must render before pubsub.js');
  const inline = fs.readFileSync(path.join(root, 'snippets/_global-constants.liquid'), 'utf8');
  assert.match(inline, /const ON_CHANGE_DEBOUNCE_TIMER = /);
  assert.match(inline, /const PUB_SUB_EVENTS = /);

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
    const page = await browser.newPage({viewport: {width: 390, height: 900}});
    const requests = [];
    const errors = [];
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
    for (const content of scripts) await page.addScriptTag({content});
    // Record DS events at the document (bubbling) and the Shopify pub/sub event, in order.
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

    const settle = async (section, count) => {
      await page.waitForFunction(
        ([s, n]) => window.log.filter((entry) => entry.kind === 'plt' && entry.section === s).length >= n,
        [section, count],
      );
      await page.waitForFunction((s) => document.querySelectorAll(`#host-${s} variant-selects`).length === 1, section);
    };
    const lastPlt = (section) =>
      page.evaluate((s) => window.log.filter((entry) => entry.kind === 'plt' && entry.section === s), section);

    const expectDetail = (variantId, options, previousVariantId) => {
      const variant = variantId === null ? null : VARIANTS.find((candidate) => candidate.id === variantId);
      return {
        variantId: variant ? String(variant.id) : null,
        variant: variant
          ? {id: String(variant.id), options: variant.options, available: variant.available, title: variant.title}
          : null,
        available: Boolean(variant?.available),
        selectedOptions: [
          {name: 'Color', value: options[0]},
          {name: 'Size', value: options[1]},
        ],
        previousVariantId,
      };
    };

    for (const section of Object.keys(HOSTS)) {
      const host = page.locator(`#host-${section}`);
      const choose = async (optionName, valueId) => {
        const live = host.locator('variant-selects').first();
        if (section === 'selects') {
          const value = (optionName === 'Color' ? COLORS : SIZES).find((candidate) => candidate.id === valueId).name;
          await live.locator(`select[name="options[${optionName}]"]`).selectOption(value);
        } else if (optionName === 'Color') {
          await live.locator('label').filter({has: page.locator(`input[data-option-value-id="${valueId}"]`)}).click();
        } else {
          await live.locator(`input[data-option-value-id="${valueId}"]`).click();
        }
      };

      // Modes actually rendered for this host.
      if (section === 'radios') {
        assert.equal(await host.locator('[data-plt-option-swatches][data-plt-option-name="Color"]').count(), 1);
        assert.equal(await host.locator('[data-plt-option-pills][data-plt-option-name="Size"]').count(), 1);
      } else {
        assert.equal(await host.locator('[data-plt-option-name="Color"] [data-plt-dropdown-swatch]').count(), 1);
        assert.equal(await host.locator('[data-plt-option-name="Size"] select.d-select').count(), 1);
      }

      // Sold-out variant.
      await choose('Size', 22);
      await settle(section, 1);
      // Combination that does not exist.
      await choose('Color', 12);
      await settle(section, 2);
      // Back to an available variant.
      await choose('Size', 21);
      await settle(section, 3);

      const events = await lastPlt(section);
      assert.equal(events.length, 3, `${section}: exactly one DS event per selection`);
      assert.deepEqual(
        events.map((entry) => entry.detail),
        [
          expectDetail(102, ['Red & wine', 'L'], '101'),
          expectDetail(null, ['Blue', 'L'], '102'),
          expectDetail(103, ['Blue', 'S'], null),
        ],
        `${section}: plt:variant-change payload follows the DS VariantPicker contract`,
      );
      for (const entry of events) {
        assert.equal(entry.tag, 'VARIANT-SELECTS', `${section}: emitted by the picker host`);
        assert.equal(entry.composed, true);
        assert.equal(entry.connected, true, `${section}: emitted from the live, updated picker`);
        assert.equal(entry.formValue, entry.detail.variantId ?? '', `${section}: form variant id updated before the event`);
      }
    }

    // Shopify pub/sub contract unchanged: one variantChange per resolved variant, before the DS event.
    const log = await page.evaluate(() => window.log);
    for (const section of Object.keys(HOSTS)) {
      const sequence = log.filter((entry) => entry.section === section).map((entry) =>
        entry.kind === 'plt' ? `plt:${entry.detail.variantId}` : `shopify:${entry.variantId}`
      );
      assert.deepEqual(sequence, ['shopify:102', 'plt:102', 'plt:null', 'shopify:103', 'plt:103'], section);
    }
    assert.deepEqual(requests, [
      '/products/demo?section_id=radios&option_values=11,22',
      '/products/demo?section_id=radios&option_values=12,22',
      '/products/demo?section_id=radios&option_values=12,21',
      '/products/demo?section_id=selects&option_values=11,22',
      '/products/demo?section_id=selects&option_values=12,22',
      '/products/demo?section_id=selects&option_values=12,21',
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
