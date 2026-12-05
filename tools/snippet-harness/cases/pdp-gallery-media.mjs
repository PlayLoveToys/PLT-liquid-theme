/**
 * C12a — PDP gallery adapter (snippets/product-gallery.liquid) over the DS <plt-product-gallery>.
 *
 * Renders the real snippet from Shopify-shaped media (images, Shopify video, external YouTube
 * video, a 3D model that must be left out) and checks the DS contract markup: one slide per
 * thumbnail, data-media-id, the selected variant's featured media shown first, srcset/sizes and
 * intrinsic dimensions, video <source>s, the embed URL, hide_variants, limit: 1, zoom modes and the
 * no-JS fallback. The browser part drives the bundled element: thumbnail click and arrow keys,
 * plt:gallery-change with mediaId, selectMedia(id), lightbox open/close, fallback retired, no
 * horizontal overflow at 375 and 1440 px, no page errors.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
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

export default async ({engine}) => {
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
      `{% render 'product-gallery', product: product, variant_images: variant_images, hide_variants: hide_variants, limit: limit, image_zoom: image_zoom, loop: loop, gallery_id: gallery_id %}`,
      {variant_images: [], hide_variants: false, limit: null, image_zoom: 'lightbox', loop: false, gallery_id: '', ...params},
    );
  const slides = (html) => [...html.matchAll(/data-plt-gallery-slide\s+data-media-id="(\d+)"/g)].map((m) => m[1]);

  // Full gallery, variant featured media selected.
  const full = await render({product: product(media[1]), gallery_id: 'Gallery-full'});
  assert.deepEqual(slides(full), ['101', '102', '103', '104', '105'], 'model media is left out for C12b');
  assert.match(full, /<plt-product-gallery[^>]*selected-index="1"/);
  assert.match(full, /class="plt-product-detail__gallery"/);
  assert.equal((full.match(/data-plt-gallery-thumb\b(?!-)/g) || []).length, 5, 'one thumbnail per slide');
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
  assert.equal((full.match(/<li>/g) || []).length, 4, 'fallback links every non-selected media');
  assert.match(full, /id="Gallery-full"/);

  // hide_variants: other variants' images are hidden, the selected one stays.
  const hidden = await render({
    product: product(media[1]),
    variant_images: ['files/102.jpg', 'files/103.jpg'],
    hide_variants: true,
  });
  assert.deepEqual(slides(hidden), ['101', '102', '104', '105']);
  assert.match(hidden, /selected-index="1"/);
  assert.equal((hidden.match(/data-plt-gallery-thumb\b(?!-)/g) || []).length, 4);

  // limit: 1 (featured-product): only the selected media, no thumbnails or fallback.
  const single = await render({product: product(media[2]), limit: 1});
  assert.deepEqual(slides(single), ['103']);
  assert.doesNotMatch(single, /data-plt-gallery-thumb/);
  assert.doesNotMatch(single, /data-plt-fallback/);

  // No featured media: the first non-model media is selected.
  const noFeatured = await render({product: product(null, [media[5], ...media.slice(0, 2)])});
  assert.deepEqual(slides(noFeatured), ['101', '102']);
  assert.match(noFeatured, /selected-index="0"/);

  // Zoom modes, video loop.
  const hover = await render({product: product(media[0]), image_zoom: 'hover', loop: true});
  assert.match(hover, /data-plt-gallery-zoom>/);
  assert.match(hover, /<video[^>]*\bloop\b/);
  assert.match(hover, /embed\/abc123XYZ\?enablejsapi=1&loop=1&playlist=abc123XYZ/);
  const none = await render({product: product(media[0]), image_zoom: 'none'});
  assert.doesNotMatch(none, /data-plt-gallery-zoom/);
  assert.doesNotMatch(none, /<dialog/);

  // Only a 3D model: nothing renders in C12a.
  assert.equal((await render({product: product(null, [media[5]])})).trim(), '');

  // The adapter stays off the live sections until C12b proves parity.
  for (const section of ['sections/main-product.liquid', 'sections/featured-product.liquid']) {
    const source = fs.readFileSync(path.join(process.cwd(), section), 'utf8');
    assert.match(source, /render 'product-media-gallery'/, `${section} keeps the legacy gallery`);
  }

  return [
    `<section class="case" id="case-full"><div style="max-width:560px">${full}</div></section>`,
    `<section class="case" id="case-hover"><div style="max-width:560px">${hover}</div></section>`,
    `<section class="case" id="case-single"><div style="max-width:560px">${single}</div></section>`,
  ].join('\n');
};

export async function verify({root}) {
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
      assert.deepEqual(await visible(), ['105']);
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

      // Single-media gallery: one visible slide, no thumbnail track.
      const single = page.locator('#case-single plt-product-gallery');
      assert.equal(await single.locator('[data-plt-gallery-slide]:not([hidden])').count(), 1);
      assert.equal(await single.locator('[data-plt-gallery-thumb]').count(), 0);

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
