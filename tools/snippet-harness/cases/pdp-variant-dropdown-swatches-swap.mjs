// Related-product navigation from the swatch dropdown, through the production product-info.js.
// Server responses are rendered from the same Liquid, so the swap inserts real snippet markup.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const ORIGIN = 'https://harness.test';
const CASE = 'pdp-variant-dropdown-swatches-swap';
const responsesPath = (root) => harnessOutPath(root, CASE).replace(/\.html$/, '.responses.json');

// A combined listing: each Color value belongs to a product, "Other" to a sibling product.
const colorValues = (selectedId) => [
  {id: 11, name: 'Pink & rose', available: true, product_url: '/products/demo', swatch: {color: {rgb: '200, 20, 80'}}},
  {id: 12, name: 'Pattern', available: true, product_url: '/products/demo', swatch: {image: {url: '/swatch.png', width: 120, height: 80, presentation: {focal_point: '25% 70%'}}}},
  {id: 13, name: 'Other', available: true, product_url: '/products/other'},
].map((value) => ({...value, selected: value.id === selectedId}));

const PRODUCTS = {
  demo: {title: 'Demo', url: '/products/demo', variantId: 101, selectedColor: 11},
  other: {title: 'Other', url: '/products/other', variantId: 201, selectedColor: 13},
};

export default async ({engine}) => {
  engine.registerFilter('image_url', (image) => image.url);
  const sizes = [{id: 21, name: 'Small', selected: true, available: true, product_url: '/products/demo'}];

  // Mirrors the <product-info> host attributes of main-product (update URL) and featured-product.
  const productInfo = async (sectionId, handle) => {
    const product = PRODUCTS[handle];
    const colors = colorValues(product.selectedColor);
    const picker = await engine.parseAndRender(
      "{% render 'product-variant-picker', product: product, block: block, product_form_id: form_id, section: section %}",
      {
        product: {
          has_only_default_variant: false,
          options_with_values: [
            {position: 1, name: 'Color', selected_value: colors.find((value) => value.selected), values: colors},
            {position: 2, name: 'Size', selected_value: sizes[0], values: sizes},
          ],
          selected_or_first_available_variant: {id: product.variantId},
        },
        section: {id: sectionId},
        form_id: `product-form-${sectionId}`,
        block: {settings: {picker_type: 'dropdown', swatch_shape: 'circle'}},
      },
    );
    const updateUrl = sectionId === 'main' ? 'true' : 'false';
    const id = sectionId === 'main' ? ' id="MainProduct-main"' : '';
    return `<product-info${id} data-section="${sectionId}" data-product-id="${product.variantId}" data-update-url="${updateUrl}" data-url="${product.url}">
      <h2 data-harness-title>${product.title}</h2>
      <form id="product-form-${sectionId}"></form>
      ${picker}
    </product-info>`;
  };

  const constants = await engine.parseAndRender("{% render '_global-constants' %}", {
    request: {origin: ORIGIN},
    routes: {},
    shop: {permanent_domain: 'harness'},
  });
  const fullPage = async (handle) =>
    `<!doctype html><html><head><title>${PRODUCTS[handle].title}</title></head><body><main>${await productInfo('main', handle)}</main></body></html>`;
  const sectionFragment = async (handle) => `<div id="shopify-section-featured">${await productInfo('featured', handle)}</div>`;

  // Keyed by the exact request product-info.js must make for each selection.
  const responses = {
    '/products/other?option_values=13,21': await fullPage('other'),
    '/products/other?section_id=featured&option_values=13,21': await sectionFragment('other'),
    '/products/demo?section_id=featured&option_values=11,21': await sectionFragment('demo'),
  };
  fs.mkdirSync(path.dirname(responsesPath(process.cwd())), {recursive: true});
  fs.writeFileSync(responsesPath(process.cwd()), JSON.stringify(responses));

  return `${constants}
    <main>${await productInfo('main', 'demo')}</main>
    <section id="featured-host">${await productInfo('featured', 'demo')}</section>`;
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
    const open = async () => {
      const page = await browser.newPage({viewport: {width: 1280, height: 900}});
      const requests = [];
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.route(`${ORIGIN}/**`, (route) => {
        const url = new URL(route.request().url());
        const key = url.pathname + url.search;
        if (key === '/products/demo') return route.fulfill({contentType: 'text/html', body: html});
        if (!url.pathname.startsWith('/products/')) return route.fulfill({status: 404, body: ''});
        requests.push(decodeURIComponent(key));
        const body = responses[decodeURIComponent(key)];
        return body ? route.fulfill({contentType: 'text/html', body}) : route.fulfill({status: 404, body: ''});
      });
      await page.goto(`${ORIGIN}/products/demo`);
      for (const content of scripts) await page.addScriptTag({content});
      return {page, requests, errors};
    };

    // main-product: a sibling product replaces <main>, the title and the address bar.
    {
      const {page, requests, errors} = await open();
      await page.locator('main select[name="options[Color]"]').selectOption('Other');
      await page.waitForSelector('main product-info[data-url="/products/other"]');
      assert.deepEqual(requests, ['/products/other?option_values=13,21']);
      assert.equal(await page.evaluate(() => location.pathname + location.search), '/products/other?variant=201');
      assert.equal(await page.title(), 'Other');
      const swapped = page.locator('main product-info[data-url="/products/other"]');
      assert.equal(await swapped.locator('select[name="options[Color]"]').inputValue(), 'Other');
      assert(await swapped.locator('[data-plt-dropdown-swatch-preview]').isHidden(), 'no swatch for a text-only value');
      await page.waitForFunction(() => document.querySelectorAll('main product-info').length === 1);
      assert.deepEqual(errors, []);
      await page.close();
    }

    // featured-product: only the section fragment is swapped; the page URL stays put, and the
    // inserted picker is live, so selecting back returns to the original product and swatch.
    {
      const {page, requests, errors} = await open();
      const host = page.locator('#featured-host');
      await host.locator('select[name="options[Color]"]').selectOption('Other');
      await page.waitForSelector('#featured-host product-info[data-url="/products/other"]');
      await page.waitForFunction(() => document.querySelectorAll('#featured-host product-info').length === 1);
      assert.equal(await page.evaluate(() => location.pathname + location.search), '/products/demo');
      assert.equal(await page.title(), `${CASE} harness`);

      await host.locator('select[name="options[Color]"]').selectOption('Pink & rose');
      await page.waitForSelector('#featured-host product-info[data-url="/products/demo"]');
      await page.waitForFunction(() => document.querySelectorAll('#featured-host product-info').length === 1);
      assert.deepEqual(requests, [
        '/products/other?section_id=featured&option_values=13,21',
        '/products/demo?section_id=featured&option_values=11,21',
      ]);
      assert.equal(await host.locator('[data-plt-dropdown-swatch-preview] .plt-swatch--circle').count(), 1);
      assert.equal(await host.locator('select[name="options[Color]"]').evaluate((el) => el.form?.id), 'product-form-featured');
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
