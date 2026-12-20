/**
 * C12a/C12b — PDP gallery adapter (snippets/product-gallery.liquid) over the DS <plt-product-gallery>.
 *
 * Renders the real snippet from Shopify-shaped media (images, Shopify video, external YouTube
 * video and, since C12b, a 3D model) and checks the DS contract markup: one slide per
 * thumbnail, data-media-id, the selected variant's featured media shown first, srcset/sizes and
 * intrinsic dimensions, video <source>s, the embed URL, hide_variants, limit: 1, zoom modes and the
 * no-JS fallback. The browser part drives the bundled element: thumbnail click and arrow keys,
 * plt:gallery-change with mediaId, selectMedia(id), lightbox open/close, fallback retired, no
 * horizontal overflow at 375 and 1440 px, no page errors. C12b: the model slide is a deferred
 * <product-model> whose poster loads the viewer through the production product-model.js /
 * DeferredMedia, the "View in your space" wrapper stays hidden until Shopify XR clears
 * data-shopify-xr-hidden, and main-product/featured-product render the adapter.
 *
 * C12c: the DS gallery is the only PDP gallery. `layout` / `mobile_layout` reach the element; in the
 * grid modes (desktop stacked/columns, mobile hide/columns) the selected media comes first, every
 * media is visible in one or two columns of square frames without the thumbnail track, and below or
 * above 750 px the other mode of the pair keeps its own behaviour. The legacy gallery, its media
 * modal, media-gallery.js, product-modal.js and magnify.js stay deleted.
 *
 * R28: icon-3d-model.svg, the model badge of the retired thumbnails, stays deleted and no icon setting asks for it.
 * R29: same for icon-zoom.svg, the zoom icon of the retired media modal opener (setting value zoom).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const svg = (w, h, fill) =>
  `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${fill}"/></svg>`,
  ).toString('base64')}`;

const image = (id, w, h, fill, alt = '') => ({
  id,
  media_type: 'image',
  alt,
  src: `files/${id}.jpg`,
  preview_image: {src: svg(w, h, fill), width: w, height: h, aspect_ratio: w / h},
});

const media = [
  image(101, 2000, 2000, '#c33', 'Front & side'),
  image(102, 1200, 1500, '#3c3', 'Variant red'),
  image(103, 1200, 1500, '#33c', 'Variant blue'),
  {
    id: 104,
    media_type: 'video',
    alt: 'Demo video',
    src: 'files/104.mp4',
    sources: [
      {url: 'videos/104.m3u8', mime_type: 'application/x-mpegURL'},
      {url: 'videos/104-hd.mp4', mime_type: 'video/mp4'},
    ],
    preview_image: {src: svg(1280, 720, '#999'), width: 1280, height: 720, aspect_ratio: 1280 / 720},
  },
  {
    id: 105,
    media_type: 'external_video',
    alt: '',
    host: 'youtube',
    external_id: 'abc123XYZ',
    src: 'files/105',
    preview_image: {src: svg(480, 360, '#555'), width: 480, height: 360, aspect_ratio: 480 / 360},
  },
  {
    id: 106,
    media_type: 'model',
    alt: '3D model',
    src: 'files/106.glb',
    preview_image: {src: svg(800, 800, '#000'), width: 800, height: 800, aspect_ratio: 1},
  },
];

const product = (featured, items = media) => ({
  title: 'Harness Toy',
  media: items,
  selected_or_first_available_variant: {featured_media: featured},
});

const named = (args) => Object.fromEntries(args.filter(Array.isArray));

// desktop / mobile: columns of the grid at that width, or 0 for one selected slide + thumbnails.
const GRID_CASES = {
  stacked: {layout: 'stacked', mobile_layout: 'show', desktop: 1, mobile: 0},
  columns: {layout: 'columns', mobile_layout: 'show', desktop: 2, mobile: 0},
  'mobile-hide': {layout: 'thumbnail_slider', mobile_layout: 'hide', desktop: 0, mobile: 1},
  'mobile-columns': {layout: 'thumbnail', mobile_layout: 'columns', desktop: 0, mobile: 2},
  'both-columns': {layout: 'columns', mobile_layout: 'columns', desktop: 2, mobile: 2},
};

export default async ({engine}) => {
  // R13: the Dawn video modal sheet is retired. C63: sections/video.liquid plays inline on the base.css media box
  // (deferred-media media ratio + inline --ratio-percent) and loads only component-deferred-media.css, which the
  // PDP sections still need; video-section.css became an orphan (retired by a later R-n).
  assertRetiredAsset(process.cwd(), 'component-modal-video.css');
  // R34: the C63 orphan sheets are retired too (video-section.css among them).
  for (const asset of ['video-section.css', 'section-main-page.css', 'section-blog-post.css']) assertRetiredAsset(process.cwd(), asset);
  const videoSection = fs.readFileSync(path.join(process.cwd(), 'sections', 'video.liquid'), 'utf8');
  assert.ok(
    videoSection.includes(`{{ 'component-deferred-media.css' | asset_url | stylesheet_tag }}`),
    'sections/video.liquid must load component-deferred-media.css',
  );
  assert.ok(!videoSection.includes('video-section.css'), 'sections/video.liquid must not load video-section.css');

  engine.registerFilter('image_url', (img, ...args) => {
    const {width} = named(args);
    return `${img.preview_image?.src ?? img.src}#w=${width ?? 'orig'}`;
  });
  engine.registerFilter('external_video_url', (item, ...args) => {
    const params = new URLSearchParams(Object.entries(named(args)).map(([k, v]) => [k, String(v)]));
    return `https://www.youtube.com/embed/${item.external_id}?${params}`;
  });

  // Stand-in for Shopify's video_tag: echoes the attributes the adapter passes and the sources.
  engine.registerFilter('video_tag', (item, ...args) => {
    const opts = named(args);
    const attrs = Object.entries(opts)
      .filter(([key, value]) => key !== 'image_size' && value !== false && value != null)
      .map(([key, value]) => (value === true ? key : `${key}="${value}"`))
      .join(' ');
    const sources = item.sources.map((s) => `<source src="${s.url}" type="${s.mime_type}">`).join('');
    return `<video playsinline ${attrs} poster="${item.preview_image.src}" data-image-size="${opts.image_size}">${sources}</video>`;
  });

  const render = (params) =>
    engine.parseAndRender(
      `{% render 'product-gallery', product: product, variant_images: variant_images, hide_variants: hide_variants, limit: limit, image_zoom: image_zoom, loop: loop, gallery_id: gallery_id, layout: layout, mobile_layout: mobile_layout %}`,
      {variant_images: [], hide_variants: false, limit: null, image_zoom: 'lightbox', loop: false, gallery_id: '', layout: null, mobile_layout: null, ...params},
    );
  const slides = (html) => [...html.matchAll(/data-plt-gallery-slide\s+data-media-id="(\d+)"/g)].map((m) => m[1]);

  // Stand-in for Shopify's media_tag on a 3D model: the <model-viewer> the template defers. The real
  // component makes itself focusable; tabindex stands in for that here.
  engine.registerFilter('media_tag', (item, ...args) => {
    const opts = named(args);
    return `<model-viewer src="${item.src}" data-image-size="${opts.image_size}"${opts.toggleable ? ' data-toggleable' : ''} camera-controls tabindex="0"></model-viewer>`;
  });

  // Full gallery, variant featured media selected.
  const full = await render({product: product(media[1]), gallery_id: 'Gallery-full'});
  assert.deepEqual(slides(full), ['101', '102', '103', '104', '105', '106'], 'every media, 3D model included');
  assert.match(full, /<plt-product-gallery[^>]*selected-index="1"/);
  assert.match(full, /class="plt-product-detail__gallery"/);
  assert.equal((full.match(/data-plt-gallery-thumb\b(?!-)/g) || []).length, 6, 'one thumbnail per slide');
  assert.equal((full.match(/aria-current="true"/g) || []).length, 1);
  assert.match(full, /data-media-id="101"\s+hidden/);
  assert.doesNotMatch(full, /data-media-id="102"\s+hidden/);
  assert.match(full, /alt="Front &amp; side"/);
  assert.match(full, /width="2000"\s+height="2000"/);
  assert.match(full, /sizes="\(min-width: 990px\)/);
  const srcset = full.match(/srcset="([^"]*)"/)[1];
  assert.match(srcset, /#w=246 246w/);
  assert.match(srcset, /#w=2000 2000w/);
  assert.doesNotMatch(srcset, /1946w[\s\S]*1946w/);
  assert.match(full, /<video playsinline controls preload="metadata" class="block w-full h-full"[^>]*data-image-size="1946x">/);
  assert.doesNotMatch(full, /<video[^>]*\bloop\b/);
  assert.match(full, /<source src="videos\/104-hd\.mp4" type="video\/mp4">/);
  assert.match(full, /<source src="videos\/104\.m3u8" type="application\/x-mpegURL">/);
  assert.match(full, /src="https:\/\/www\.youtube\.com\/embed\/abc123XYZ\?enablejsapi=1"/);
  assert.match(full, /title="Harness Toy"/, 'external video without alt falls back to the product title');
  assert.match(full, /aria-label="Load image 1 in gallery view"/);
  assert.match(full, /aria-label="Play video 4 in gallery view"/);
  assert.match(full, /data-plt-gallery-zoom-open/);
  assert.doesNotMatch(full, /data-plt-gallery-zoom>/, 'lightbox mode has no hover zoom');
  assert.match(full, /<dialog[^>]*data-plt-gallery-lightbox/);
  assert.equal((full.match(/<li>/g) || []).length, 5, 'fallback links every non-selected media');
  assert.match(full, /id="Gallery-full"/);

  // 3D model: deferred poster + template, DS button, model thumbnail label, one XR button.
  const modelSlide = full.slice(full.indexOf('data-media-id="106"'), full.indexOf('</product-model>'));
  assert.match(full, /<product-model class="relative block w-full h-full" data-media-id="106">/);
  assert.match(modelSlide, /<img[^>]*alt="3D model"[^>]*data-plt-model-poster/);
  assert.match(
    modelSlide,
    /<button\s+id="Deferred-Poster-Gallery-full-106"\s+type="button"\s+class="d-btn d-btn-sm absolute top-2 right-2"\s+aria-label="Play 3D Viewer"\s+data-plt-model-poster/,
  );
  assert.match(modelSlide, /<template><model-viewer src="files\/106\.glb" data-image-size="1946x" data-toggleable camera-controls tabindex="0"><\/model-viewer><\/template>/);
  assert.doesNotMatch(modelSlide, /deferred-media|global-media-settings|product__xr-button/, 'no Dawn media classes');
  assert.match(full, /aria-label="Load 3D Model 6 in gallery view"/);
  assert.match(full, /data-media-type="model"/);
  assert.equal((full.match(/data-shopify-xr\b(?!-)/g) || []).length, 1, 'one XR button');
  assert.match(
    full,
    /<div data-plt-xr hidden>\s*<button\s+type="button"\s+class="d-btn d-btn-outline d-btn-block"\s+aria-label="View in your space, loads item in augmented reality window"\s+data-shopify-xr\s+data-shopify-model3d-id="106"\s+data-shopify-title="Harness Toy"\s+data-shopify-xr-hidden\s*>\s*View in your space/,
  );

  // hide_variants: other variants' images are hidden, the selected one stays.
  const hidden = await render({
    product: product(media[1]),
    variant_images: ['files/102.jpg', 'files/103.jpg'],
    hide_variants: true,
  });
  assert.deepEqual(slides(hidden), ['101', '102', '104', '105', '106']);
  assert.match(hidden, /selected-index="1"/);
  assert.equal((hidden.match(/data-plt-gallery-thumb\b(?!-)/g) || []).length, 5);

  // limit: 1 (featured-product): only the selected media, no thumbnails or fallback.
  const single = await render({product: product(media[2]), limit: 1});
  assert.deepEqual(slides(single), ['103']);
  assert.doesNotMatch(single, /data-plt-gallery-thumb/);
  assert.doesNotMatch(single, /data-plt-fallback/);
  assert.doesNotMatch(single, /data-plt-xr|product-model/, 'no model shown, no XR button');

  // No featured media: the first non-model media is selected; the model keeps its place.
  const noFeatured = await render({product: product(null, [media[5], ...media.slice(0, 2)])});
  assert.deepEqual(slides(noFeatured), ['106', '101', '102']);
  assert.match(noFeatured, /selected-index="1"/);
  assert.match(noFeatured, /data-media-id="106"\s+hidden/);

  // Zoom modes, video loop.
  const hover = await render({product: product(media[0]), image_zoom: 'hover', loop: true});
  assert.match(hover, /data-plt-gallery-zoom>/);
  assert.match(hover, /<video[^>]*\bloop\b/);
  assert.match(hover, /embed\/abc123XYZ\?enablejsapi=1&loop=1&playlist=abc123XYZ/);
  const none = await render({product: product(media[0]), image_zoom: 'none'});
  assert.doesNotMatch(none, /data-plt-gallery-zoom/);
  assert.doesNotMatch(none, /<dialog/);

  // Only a 3D model: it is selected and shown (featured-product included).
  const onlyModel = await render({product: product(null, [media[5]]), limit: 1});
  assert.deepEqual(slides(onlyModel), ['106']);
  assert.match(onlyModel, /selected-index="0"/);
  assert.doesNotMatch(onlyModel, /data-media-id="106"\s+hidden/);
  assert.match(onlyModel, /data-shopify-model3d-id="106"/);

  // Layout modes (C12c): defaults keep the product order; grid modes put the selected media first.
  assert.match(full, /layout="thumbnail_slider"\s+mobile-layout="show"/);
  const grids = {};
  for (const [name, {layout, mobile_layout}] of Object.entries(GRID_CASES)) {
    grids[name] = await render({product: product(media[1]), layout, mobile_layout, gallery_id: `Gallery-${name}`});
    assert.match(grids[name], new RegExp(`layout="${layout}"\\s+mobile-layout="${mobile_layout}"`), name);
    assert.deepEqual(slides(grids[name]), ['102', '101', '103', '104', '105', '106'], `${name}: selected media first, each once`);
    assert.match(grids[name], /selected-index="0"/, name);
    assert.equal((grids[name].match(/data-plt-gallery-thumb\b(?!-)/g) || []).length, 6, `${name}: one thumbnail per slide`);
    assert.equal((grids[name].match(/<li>/g) || []).length, 5, `${name}: fallback links every other media`);
  }
  const gridHidden = await render({
    product: product(media[2]),
    layout: 'columns',
    mobile_layout: 'show',
    variant_images: ['files/102.jpg', 'files/103.jpg'],
    hide_variants: true,
  });
  assert.deepEqual(slides(gridHidden), ['103', '101', '104', '105', '106'], 'grid + hide_variants');
  const gridSingle = await render({product: product(media[0], [media[0]]), layout: 'columns', mobile_layout: 'columns'});
  assert.match(gridSingle, /layout="thumbnail_slider"\s+mobile-layout="show"/, 'a single media keeps the full frame');

  // Switch-over (C12c): both sections render only the DS adapter; the legacy gallery is gone.
  const source = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
  const main = source('sections/main-product.liquid');
  assert.match(main, /render 'product-gallery',[\s\S]*?layout: section\.settings\.gallery_layout,\s+mobile_layout: section\.settings\.mobile_thumbnails/);
  for (const param of ['hide_variants: section.settings.hide_variants', 'image_zoom: section.settings.image_zoom', 'loop: section.settings.enable_video_looping', 'gallery_id: gallery_id']) {
    assert(main.includes(param), `main-product passes ${param}`);
  }
  const featured = source('sections/featured-product.liquid');
  assert.match(featured, /render 'product-gallery',[\s\S]*?limit: 1,/);
  for (const [file, content] of [['main-product', main], ['featured-product', featured]]) {
    assert.doesNotMatch(content, /use_ds_gallery|render 'product-(?:media|thumbnail)|<(?:media-gallery|product-modal)\b|(?:media-gallery|product-modal|magnify)\.js|data-zoom-on-hover/, file);
  }
  for (const asset of ['media-gallery.js', 'product-modal.js', 'magnify.js']) assertRetiredAsset(process.cwd(), asset);
  // R28: the 3D model badge of the Dawn thumbnails left with them. snippets/icon-accordion.liquid builds file names from
  // the merchant's icon setting (3d_model -> icon-3d-model.svg), so no theme file may offer or save that value.
  assertRetiredAsset(process.cwd(), 'icon-3d-model.svg');
  // R29: the zoom icon of the Dawn media modal opener left with it; the icon setting value would be zoom.
  assertRetiredAsset(process.cwd(), 'icon-zoom.svg');
  for (const dir of ['sections', 'blocks', 'config', 'snippets', 'templates']) {
    for (const file of fs.readdirSync(path.join(process.cwd(), dir), {recursive: true})) {
      if (/\.(?:liquid|json)$/.test(file)) assert.doesNotMatch(source(path.join(dir, file)), /['"](?:3d_model|zoom)['"]/, `${dir}/${file}`);
    }
  }
  for (const snippet of ['product-media-gallery', 'product-thumbnail', 'product-media-modal', 'product-media']) {
    assert.equal(fs.existsSync(path.join(process.cwd(), 'snippets', `${snippet}.liquid`)), false, `${snippet} deleted`);
  }
  // Every layout a template in use asks for is one the element accepts.
  const template = (file) => {
    const json = JSON.parse(source(file).replace(/^\s*\/\*[\s\S]*?\*\//, ''));
    return Object.values(json.sections).find((s) => s.type === 'main-product').settings;
  };
  for (const file of ['templates/product.json', 'templates/product.lingerie-product.json', 'templates/product.promocional-product.json']) {
    const {gallery_layout, mobile_thumbnails} = template(file);
    assert.ok(['thumbnail', 'thumbnail_slider', 'stacked', 'columns'].includes(gallery_layout), file);
    assert.ok(['show', 'hide', 'columns'].includes(mobile_thumbnails), file);
  }

  return [
    `<section class="case" id="case-full"><div style="max-width:560px">${full}</div></section>`,
    `<section class="case" id="case-hover"><div style="max-width:560px">${hover}</div></section>`,
    `<section class="case" id="case-single"><div style="max-width:560px">${single}</div></section>`,
    ...Object.entries(grids).map(
      ([name, html]) => `<section class="case" id="case-${name}"><div style="max-width:560px">${html}</div></section>`,
    ),
  ].join('\n');
};

export async function verify({root}) {
  const global = fs.readFileSync(path.join(root, 'assets/global.js'), 'utf8');
  const start = global.indexOf('class DeferredMedia extends HTMLElement');
  const end = global.indexOf("customElements.define('deferred-media', DeferredMedia);", start);
  assert(start >= 0 && end > start, 'global.js: DeferredMedia');
  const deferredMedia = global.slice(start, end);
  const productModel = fs.readFileSync(path.join(root, 'assets/product-model.js'), 'utf8');
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.route(/^https?:\/\//, (route) => route.abort());
      await page.goto(pathToFileURL(harnessOutPath(root, 'pdp-gallery-media')).href, {waitUntil: 'load'});
      await page.waitForFunction(() => customElements.get('plt-product-gallery'));
      // Production DeferredMedia (global.js) + product-model.js, with Shopify's loader stubbed.
      await page.addScriptTag({
        content: `window.pauseAllMedia = () => {};
          window.Shopify = {loadFeatures: (features) => { window.__features = (window.__features || []).concat(features.map((f) => f.name)); }};`,
      });
      await page.addScriptTag({content: `${deferredMedia}\ncustomElements.define('deferred-media', DeferredMedia);`});
      await page.addScriptTag({content: productModel});
      await page.evaluate(() => window.ProductModel.syncXRButtons());
      const gallery = page.locator('#case-full plt-product-gallery');
      const visible = () =>
        gallery.evaluate((el) =>
          [...el.querySelectorAll('[data-plt-gallery-slide]')].filter((s) => !s.hidden).map((s) => s.dataset.mediaId),
        );

      assert.deepEqual(await visible(), ['102'], `initial selection (${width})`);
      assert.equal(await gallery.locator('[data-plt-fallback]').isVisible(), false, 'fallback retired once upgraded');

      await gallery.evaluate((el) => {
        window.__changes = [];
        el.addEventListener('plt:gallery-change', (e) => window.__changes.push(e.detail));
      });
      const thumbs = gallery.locator('[data-plt-gallery-thumb]');
      await thumbs.nth(0).click();
      assert.deepEqual(await visible(), ['101']);
      assert.equal(await thumbs.nth(0).getAttribute('aria-current'), 'true');
      assert.equal(await thumbs.nth(1).getAttribute('aria-current'), 'false');
      let changes = await page.evaluate(() => window.__changes);
      assert.equal(changes.at(-1).index, 0);
      assert.equal(String(changes.at(-1).mediaId), '101');

      await thumbs.nth(0).focus();
      await page.keyboard.press('ArrowRight');
      assert.deepEqual(await visible(), ['102'], 'arrow key moves to the next media');
      await page.keyboard.press('End');
      assert.deepEqual(await visible(), ['106']);
      await page.keyboard.press('Home');
      assert.deepEqual(await visible(), ['101']);

      assert.equal(await gallery.evaluate((el) => el.selectMedia('104')), true);
      assert.deepEqual(await visible(), ['104']);
      assert.equal(await gallery.evaluate((el) => el.selectMedia('999')), false);
      assert.deepEqual(await visible(), ['104']);

      // Lightbox opens with the large image and returns focus on Escape.
      await gallery.evaluate((el) => el.selectMedia('101'));
      const opener = gallery.locator('[data-media-id="101"] [data-plt-gallery-zoom-open]');
      await opener.click();
      const dialog = gallery.locator('dialog[data-plt-gallery-lightbox]');
      assert.equal(await dialog.evaluate((d) => d.open), true, 'lightbox opens');
      assert.equal(
        await dialog.locator('[data-plt-gallery-lightbox-image]').getAttribute('src'),
        await opener.getAttribute('href'),
      );
      await page.keyboard.press('Escape');
      assert.equal(await dialog.evaluate((d) => d.open), false, 'Escape closes the lightbox');
      assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-plt-gallery-zoom-open')), true);

      // 3D model through the production product-model.js / DeferredMedia (Shopify features stubbed).
      await gallery.evaluate((el) => el.selectMedia('106'));
      const model = gallery.locator('product-model[data-media-id="106"]');
      assert.equal(await model.locator('model-viewer').count(), 0, 'viewer deferred until the poster is used');
      const posterButton = model.locator('button[data-plt-model-poster]');
      assert.equal(await posterButton.isVisible(), true);
      await posterButton.click();
      assert.equal(await model.getAttribute('loaded'), 'true');
      assert.equal(await model.locator('[data-plt-model-poster]').count(), 0, 'poster image and button removed');
      const viewer = model.locator('model-viewer');
      assert.equal(await viewer.count(), 1);
      assert.match(await viewer.getAttribute('class'), /\bblock w-full h-full\b/);
      assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'MODEL-VIEWER', 'focus moves to the viewer');
      assert.deepEqual(await page.evaluate(() => window.__features), ['model-viewer-ui']);
      const viewerBox = await viewer.boundingBox();
      const frameBox = await gallery.locator('.plt-product-detail__gallery-main').boundingBox();
      assert(Math.abs(viewerBox.width - frameBox.width) <= 2 && Math.abs(viewerBox.height - frameBox.height) <= 2, 'viewer fills the frame');

      // XR: hidden until Shopify XR clears data-shopify-xr-hidden (AR-capable device).
      const xr = gallery.locator('[data-plt-xr]');
      assert.equal(await xr.isVisible(), false, 'XR hidden by default');
      await gallery.evaluate((el) => el.querySelector('[data-shopify-xr]').removeAttribute('data-shopify-xr-hidden'));
      await page.waitForFunction(() => !document.querySelector('#case-full [data-plt-xr]').hidden);
      assert.equal(await xr.isVisible(), true, 'XR shown where supported');
      await gallery.evaluate((el) => el.querySelector('[data-shopify-xr]').setAttribute('data-shopify-xr-hidden', ''));
      await page.waitForFunction(() => document.querySelector('#case-full [data-plt-xr]').hidden);

      // Single-media gallery: one visible slide, no thumbnail track.
      const single = page.locator('#case-single plt-product-gallery');
      assert.equal(await single.locator('[data-plt-gallery-slide]:not([hidden])').count(), 1);
      assert.equal(await single.locator('[data-plt-gallery-thumb]').count(), 0);

      // Layout modes at both sides of the 750 px breakpoint.
      for (const [name, {desktop, mobile}] of Object.entries(GRID_CASES)) {
        const columns = width >= 750 ? desktop : mobile;
        const grid = page.locator(`#case-${name} plt-product-gallery`);
        const boxes = await grid.evaluate((el) =>
          [...el.querySelectorAll('[data-plt-gallery-slide]')]
            .filter((slide) => !slide.hidden)
            .map((slide) => {
              const {x, y, width: w, height: h} = slide.getBoundingClientRect();
              return {id: slide.dataset.mediaId, x, y, w, h};
            }),
        );
        const thumbsShown = await grid.locator('.plt-product-detail__thumbs-wrap').isVisible();
        if (!columns) {
          assert.deepEqual(boxes.map((box) => box.id), ['102'], `${name} ${width}: one selected slide`);
          assert.equal(thumbsShown, true, `${name} ${width}: thumbnail track`);
          continue;
        }
        assert.deepEqual(boxes.map((box) => box.id), ['102', '101', '103', '104', '105', '106'], `${name} ${width}: every media`);
        assert.equal(thumbsShown, false, `${name} ${width}: no thumbnail track`);
        assert.equal(new Set(boxes.map((box) => Math.round(box.x))).size, columns, `${name} ${width}: columns`);
        for (const box of boxes) {
          assert(Math.abs(box.w - box.h) <= 2, `${name} ${width}: square frame ${box.id} (${box.w}x${box.h})`);
        }
        boxes.forEach((box, i) => {
          const below = boxes[i + columns];
          if (below) assert(below.y >= box.y + box.h - 1, `${name} ${width}: ${below.id} must not overlap ${box.id}`);
        });
        // Selecting a variant's media keeps the grid and marks it; the lightbox works from any tile.
        assert.equal(await grid.evaluate((el) => el.selectMedia('103')), true);
        assert.equal(await grid.locator('[data-plt-gallery-slide]:not([hidden])').count(), 6);
        assert.equal(await grid.locator('[data-selected]').getAttribute('data-media-id'), '103');
        const tile = grid.locator('[data-media-id="101"] [data-plt-gallery-zoom-open]');
        await tile.click();
        const lightbox = grid.locator('dialog[data-plt-gallery-lightbox]');
        assert.equal(await lightbox.evaluate((d) => d.open), true, `${name} ${width}: lightbox`);
        assert.equal(await lightbox.locator('[data-plt-gallery-lightbox-image]').getAttribute('src'), await tile.getAttribute('href'));
        await page.keyboard.press('Escape');
        assert.equal(await lightbox.evaluate((d) => d.open), false);
      }

      // Hover zoom wraps the image; the main frame keeps the DS square aspect.
      const box = await page.locator('#case-hover .plt-product-detail__gallery-main').boundingBox();
      assert(Math.abs(box.width - box.height) <= 2, `DS gallery frame is square (${box.width}x${box.height})`);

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
