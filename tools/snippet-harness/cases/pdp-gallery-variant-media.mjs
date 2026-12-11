// WP-03.4 (C12b): the DS product gallery follows the selected variant's featured media.
// Each selection goes through the production VariantSelects + product-info.js Section Rendering
// flow, as on the PDP. With the same slides the live <plt-product-gallery> is kept and
// selectMedia(featured media id) is called; when the slide set changes (hide_variants, or
// featured-product's single media) the server-rendered gallery replaces it, already selecting the
// variant's media, and its "View in your space" wrapper is synced again. C12c: grid layouts put the
// selected media first, so a variant change also takes the server-rendered gallery.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const ORIGIN = 'https://harness.test';
const CASE = 'pdp-gallery-variant-media';
const responsesPath = (root) => harnessOutPath(root, CASE).replace(/\.html$/, '.responses.json');

const svg = (fill) =>
  `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="${fill}"/></svg>`,
  ).toString('base64')}`;
const image = (id, fill, alt) => ({
  id,
  media_type: 'image',
  alt,
  src: `files/${id}.jpg`,
  preview_image: {src: svg(fill), width: 600, height: 600, aspect_ratio: 1},
});
const MEDIA = [
  image(301, '#888', 'Box'),
  image(302, '#c33', 'Red'),
  image(303, '#33c', 'Blue'),
  {
    id: 304,
    media_type: 'model',
    alt: 'Toy in 3D',
    src: 'files/304.glb',
    preview_image: {src: svg('#000'), width: 600, height: 600, aspect_ratio: 1},
  },
];
const COLORS = [
  {id: 11, name: 'Red'},
  {id: 12, name: 'Blue'},
];
const VARIANTS = {
  11: {id: 201, title: 'Red', options: ['Red'], available: true, featured_media: {id: 302}},
  12: {id: 202, title: 'Blue', options: ['Blue'], available: true, featured_media: {id: 303}},
};
// same: every media in every variant → selectMedia. hide: hide_variants drops the other variant's
// image → new slide set. single: featured-product (limit: 1) → new slide set.
const HOSTS = {
  same: {hide_variants: false, limit: null},
  hide: {hide_variants: true, limit: null},
  single: {hide_variants: false, limit: 1},
  grid: {hide_variants: false, limit: null, layout: 'columns'},
};

export default async ({engine}) => {
  engine.registerFilter('image_url', (img) => img.preview_image?.src ?? img.src);
  engine.registerFilter('media_tag', (item) => `<model-viewer src="${item.src}"></model-viewer>`);

  const productInfo = async (sectionId, colorId) => {
    const variant = VARIANTS[colorId];
    const featured = MEDIA.find((media) => media.id === variant.featured_media.id);
    const product = {
      title: 'Harness Toy',
      has_only_default_variant: false,
      media: MEDIA,
      selected_or_first_available_variant: {...variant, featured_media: featured},
      options_with_values: [
        {
          position: 1,
          name: 'Color',
          selected_value: COLORS.find((value) => value.id === colorId),
          values: COLORS.map((value) => ({...value, available: true, product_url: '/products/demo', selected: value.id === colorId})),
        },
      ],
    };
    const {hide_variants, limit, layout = null} = HOSTS[sectionId];
    const gallery = await engine.parseAndRender(
      "{% render 'product-gallery', product: product, variant_images: variant_images, hide_variants: hide_variants, limit: limit, gallery_id: gallery_id, layout: layout %}",
      {product, variant_images: ['files/302.jpg', 'files/303.jpg'], hide_variants, limit, layout, gallery_id: `ProductGallery-${sectionId}`},
    );
    const picker = await engine.parseAndRender(
      "{% render 'product-variant-picker', product: product, block: block, product_form_id: form_id, section: section %}",
      {
        product: {...product, selected_or_first_available_variant: variant},
        section: {id: sectionId},
        form_id: `product-form-${sectionId}`,
        block: {settings: {picker_type: 'button', swatch_shape: 'none'}, shopify_attributes: ''},
      },
    );
    return `<product-info id="product-info-${sectionId}" data-section="${sectionId}" data-update-url="false" data-url="/products/demo">
      <div style="max-width:420px">${gallery}</div>
      <form id="product-form-${sectionId}"><input type="hidden" name="id" value="${variant.id}"></form>
      ${picker}
    </product-info>`;
  };

  const constants = await engine.parseAndRender("{% render '_global-constants' %}", {
    request: {origin: ORIGIN},
    routes: {},
    shop: {permanent_domain: 'harness'},
  });

  const responses = {};
  for (const sectionId of Object.keys(HOSTS)) {
    for (const color of COLORS) {
      responses[`/products/demo?section_id=${sectionId}&option_values=${color.id}`] =
        `<div id="shopify-section-${sectionId}">${await productInfo(sectionId, color.id)}</div>`;
    }
  }
  fs.mkdirSync(path.dirname(responsesPath(process.cwd())), {recursive: true});
  fs.writeFileSync(responsesPath(process.cwd()), JSON.stringify(responses));

  const hosts = [];
  for (const sectionId of Object.keys(HOSTS)) {
    hosts.push(`<section class="case" id="host-${sectionId}">${await productInfo(sectionId, 11)}</section>`);
  }
  return `${constants}<main>${hosts.join('\n')}</main>`;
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
    `window.pauseAllMedia = () => {};
     window.Shopify = {loadFeatures: () => {}};
     window.ShopifyXR = {setupXRElements: () => { window.__xrSetups = (window.__xrSetups || 0) + 1; }};`,
    fs.readFileSync(path.join(root, 'assets/pubsub.js'), 'utf8'),
    slice('class HTMLUpdateUtility', '\n}\n'),
    slice('class DeferredMedia extends HTMLElement', "customElements.define('deferred-media', DeferredMedia);"),
    slice('class VariantSelects extends HTMLElement', "customElements.define('variant-selects', VariantSelects);"),
    fs.readFileSync(path.join(root, 'assets/product-model.js'), 'utf8'),
    fs.readFileSync(path.join(root, 'assets/product-info.js'), 'utf8'),
  ];

  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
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
      await page.waitForFunction(() => customElements.get('plt-product-gallery'));
      for (const content of scripts) await page.addScriptTag({content});
      await page.evaluate(() => window.ProductModel.syncXRButtons());

      const visible = (section) =>
        page.evaluate(
          (s) =>
            [...document.querySelectorAll(`#host-${s} plt-product-gallery [data-plt-gallery-slide]`)]
              .filter((slide) => !slide.hidden)
              .map((slide) => slide.dataset.mediaId),
          section,
        );
      const slideIds = (section) =>
        page.evaluate(
          (s) => [...document.querySelectorAll(`#host-${s} plt-product-gallery [data-plt-gallery-slide]`)].map((slide) => slide.dataset.mediaId),
          section,
        );
      const choose = async (section, valueId) => {
        // HTMLUpdateUtility keeps the old picker until the new one is in.
        await page.waitForFunction((s) => document.querySelectorAll(`#host-${s} variant-selects`).length === 1, section);
        await page.locator(`#host-${section} variant-selects input[data-option-value-id="${valueId}"]`).click();
        await page.waitForFunction(
          ([s, id]) => document.querySelector(`#product-form-${s} input[name="id"]`)?.value === id,
          [section, String(VARIANTS[valueId].id)],
        );
        await page.waitForFunction((s) => document.querySelectorAll(`#host-${s} variant-selects`).length === 1, section);
      };
      const mark = (section) =>
        page.evaluate((s) => {
          document.querySelector(`#host-${s} plt-product-gallery`).dataset.harnessOriginal = 'true';
        }, section);
      const isOriginal = (section) =>
        page.evaluate((s) => document.querySelector(`#host-${s} plt-product-gallery`).dataset.harnessOriginal === 'true', section);

      // Same slides: the live gallery stays and selects the variant's featured media.
      assert.deepEqual(await slideIds('same'), ['301', '302', '303', '304']);
      assert.deepEqual(await visible('same'), ['302'], 'initial variant media');
      await mark('same');
      await page.evaluate(() => {
        window.__changes = [];
        document.addEventListener('plt:gallery-change', (event) => window.__changes.push(String(event.detail.mediaId)));
      });
      await choose('same', 12);
      await page.waitForFunction(() => window.__changes.includes('303'));
      assert.deepEqual(await visible('same'), ['303'], `same: blue media shown (${width})`);
      assert.equal(await isOriginal('same'), true, 'same: gallery element kept');
      assert.equal(
        await page.locator('#host-same [data-plt-gallery-thumb][aria-current="true"]').getAttribute('aria-label'),
        'Load image 3 in gallery view',
      );
      await choose('same', 11);
      assert.deepEqual(await visible('same'), ['302'], 'same: back to red');

      // hide_variants: the other variant's image leaves, the new one comes in.
      assert.deepEqual(await slideIds('hide'), ['301', '302', '304']);
      await mark('hide');
      await choose('hide', 12);
      await page.waitForFunction(() => !document.querySelector('#host-hide plt-product-gallery').dataset.harnessOriginal);
      assert.deepEqual(await slideIds('hide'), ['301', '303', '304'], 'hide: slide set from the server');
      assert.deepEqual(await visible('hide'), ['303']);
      assert.equal(
        await page.evaluate(() => typeof document.querySelector('#host-hide plt-product-gallery').selectMedia),
        'function',
        'hide: replacement upgraded',
      );
      assert.equal(await page.locator('#host-hide plt-product-gallery').count(), 1);
      assert.equal(await page.locator('#host-hide [data-plt-fallback]').isVisible(), false, 'hide: fallback retired');
      // The replacement works like the original: thumbnails, models and the XR wrapper.
      await page.locator('#host-hide [data-plt-gallery-thumb]').nth(0).click();
      assert.deepEqual(await visible('hide'), ['301']);
      await page.evaluate(() => document.querySelector('#host-hide plt-product-gallery').selectMedia('304'));
      await page.locator('#host-hide button[data-plt-model-poster]').click();
      assert.equal(await page.locator('#host-hide product-model model-viewer').count(), 1, 'hide: model loads in the replacement');
      assert.equal(await page.locator('#host-hide [data-plt-xr]').isVisible(), false);
      assert(await page.evaluate(() => window.__xrSetups >= 1), 'hide: Shopify XR set up again for the new button');
      await page.evaluate(() =>
        document.querySelector('#host-hide [data-shopify-xr]').removeAttribute('data-shopify-xr-hidden'),
      );
      await page.waitForFunction(() => !document.querySelector('#host-hide [data-plt-xr]').hidden);

      // featured-product (limit: 1): only the selected media, swapped per variant.
      assert.deepEqual(await slideIds('single'), ['302']);
      await choose('single', 12);
      await page.waitForFunction(() =>
        document.querySelector('#host-single [data-plt-gallery-slide]')?.dataset.mediaId === '303',
      );
      assert.deepEqual(await visible('single'), ['303']);
      assert.equal(await page.locator('#host-single [data-plt-gallery-thumb]').count(), 0);

      // Grid layout: the new variant's media moves to the top of the grid (one tile on phones).
      const grid = (ids) => (width >= 750 ? ids : [ids[0]]);
      assert.deepEqual(await slideIds('grid'), ['302', '301', '303', '304']);
      assert.deepEqual(await visible('grid'), grid(['302', '301', '303', '304']));
      await mark('grid');
      await choose('grid', 12);
      await page.waitForFunction(() => !document.querySelector('#host-grid plt-product-gallery').dataset.harnessOriginal);
      assert.deepEqual(await slideIds('grid'), ['303', '301', '302', '304'], 'grid: order from the server');
      assert.deepEqual(await visible('grid'), grid(['303', '301', '302', '304']), `grid: replacement upgraded (${width})`);
      assert.equal(await page.locator('#host-grid plt-product-gallery').count(), 1);

      assert.deepEqual(requests, [
        '/products/demo?section_id=same&option_values=12',
        '/products/demo?section_id=same&option_values=11',
        '/products/demo?section_id=hide&option_values=12',
        '/products/demo?section_id=single&option_values=12',
        '/products/demo?section_id=grid&option_values=12',
      ]);
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),
        `horizontal overflow at ${width}px`,
      );
      assert.deepEqual(errors, [], `page errors at ${width}px`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
