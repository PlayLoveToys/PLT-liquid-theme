// WP-06 (C43): sections/multirow.liquid with one DS SplitCta per row block through the theme adapter
// snippets/ds-split-cta.liquid (from C41), trimmed scope (no U7: the Dawn presentation settings are gone from the schema).
//
// Renders the real section (schema stripped) four times: three rows with `alternate-left` as the first section (the
// second row with a rich-text heading holding an entity and a two-paragraph body, the third without an image or a
// button link); the same rows with `alternate-right`, `align-left` and `align-right` as later sections. Static checks:
// trimmed schema; no component-image-with-text.css, inline <style> or Dawn image-with-text/grid/color-scheme/button
// classes; one `plt-split-cta` with an `h2` per row in the DS order (eyebrow `d-badge`, `h2`, `theme-body-lg` body,
// `d-btn-primary` action) with the row's editor attributes on the root; `plt-split-cta--media-left` on rows 1 and 3
// with `alternate-left`, row 2 with `alternate-right`, every row with `align-left` and none with `align-right`; no media
// column for the row without an image; the button as `d-btn-primary` and no action without a link; rich text as
// escaped plain text with the entity not escaped twice; the first row's image without `lazy` (fetchpriority high only
// on the first section) and the rest lazy. Browser checks at 375 and 1440 px: rows stacked full width, two equal
// columns per row at 1440 px with the media on the expected side, content above full-width media at 375 px, and no
// horizontal page overflow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'multirow-split-cta';

const photo = (fill, label) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"><rect width="1200" height="900" fill="${fill}"/><text x="600" y="470" font-size="80" text-anchor="middle">${label}</text></svg>`,
  )}`;
const image = (fill, label, alt = '') => ({src: photo(fill, label), alt, width: 1200, height: 900, aspect_ratio: 1.333});

const row = (id, settings) => ({type: 'row', id, shopify_attributes: `data-shopify-editor-block="${id}"`, settings});
const rows = (prefix) => [
  row(`${prefix}-1`, {
    image: image('#3a6ea5', 'Row 1', 'Couple on a beach'),
    caption: 'New in',
    heading: 'Summer <em>collection</em>',
    text: '<p>Toys for the season.</p>',
    button_label: 'Shop now',
    button_link: '/collections/summer',
  }),
  row(`${prefix}-2`, {
    image: image('#a53a6e', 'Row 2'),
    caption: '',
    heading: '<strong>Fast</strong> &amp; discreet shipping',
    text: '<p>Plain boxes, <a href="/pages/shipping">always</a>.</p><p>No logos.</p>',
    button_label: 'Learn more',
    button_link: '/pages/shipping',
  }),
  row(`${prefix}-3`, {
    image: null,
    caption: 'Note',
    heading: 'No picture here',
    text: '<p>Just words.</p>',
    button_label: 'Button label',
    button_link: '',
  }),
];

// id → [title, section.index, image_layout, media_left per row]
const SECTIONS = {
  'mr-alternate-left': ['alternate-left, first section', 1, 'alternate-left', [true, false, true]],
  'mr-alternate-right': ['alternate-right', 2, 'alternate-right', [false, true, false]],
  'mr-align-left': ['align-left', 3, 'align-left', [true, true, true]],
  'mr-align-right': ['align-right', 4, 'align-right', [false, false, false]],
};

const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --font-scale-widescreen: 1.2; --font-scale-fullhd: 1.3; --page-width: 160rem; }
  html { font-size: calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%); } }
  @media screen and (min-width: 1024px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%); } }
  @media screen and (min-width: 1216px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-widescreen) * 62.5%); } }
  @media screen and (min-width: 1408px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-fullhd) * 62.5%); } }
</style>`;

const DAWN_CLASSES =
  /class="[^"]*(?<![\w-])(?:multirow[\w-]*|image-with-text[\w-]*|grid[\w-]*|content-container[\w-]*|global-media-settings|gradient|color-[\w-]+|background-transparent|collapse-[\w-]+|isolate|scroll-trigger|animate--[\w-]+|placeholder[\w-]*|media|button|button--[\w-]+|caption-with-letter-spacing[\w-]*|subtitle|inline-richtext|rte|page-width|h[0-6]|hxl|hxxl)(?=[\s"])/;

export default async ({engine}) => {
  engine.registerFilter('image_url', (source) => {
    if (!source) return '';
    if (typeof source === 'string') return source;
    return source.src || '';
  });
  engine.registerFilter('image_tag', (url, ...rest) => {
    const opts = Object.fromEntries(rest.filter(Array.isArray));
    const attrs = [`src="${url}"`, `alt="${String(opts.alt ?? '').replace(/"/g, '&quot;')}"`, 'width="1200"', 'height="900"'];
    if (opts.loading) attrs.push(`loading="${opts.loading}"`);
    if (opts.fetchpriority) attrs.push(`fetchpriority="${opts.fetchpriority}"`);
    if (opts.sizes) attrs.push(`sizes="${opts.sizes}"`);
    return `<img ${attrs.join(' ')}>`;
  });

  const root = process.cwd();
  const source = fs.readFileSync(path.join(root, 'sections/multirow.liquid'), 'utf8');
  assert.match(source, /render 'ds-split-cta'/);
  assert.doesNotMatch(source, /component-image-with-text\.css/, 'section still loads component-image-with-text.css');
  // R2: the Dawn sheet is retired from the theme, not merely unused by this section.
  assertRetiredAsset(root, 'component-image-with-text.css');
  const schema = JSON.parse(source.match(/\{% schema %\}([\s\S]*)\{% endschema %\}/)[1]);
  assert.deepEqual(
    schema.settings.map((s) => s.id),
    ['image_layout'],
    'section settings',
  );
  assert.deepEqual(
    schema.settings[0].options.map((o) => o.value),
    ['alternate-left', 'alternate-right', 'align-left', 'align-right'],
    'image_layout options',
  );
  assert.deepEqual(
    Object.fromEntries(schema.blocks.map((b) => [b.type, b.settings.map((s) => s.id)])),
    {row: ['image', 'caption', 'heading', 'text', 'button_label', 'button_link']},
    'block settings',
  );
  const liquid = source.replace(/\{% schema %\}[\s\S]*/, '');

  const html = {};
  for (const [id, [, index, layout, mediaLeft]] of Object.entries(SECTIONS)) {
    const blocks = rows(id);
    const out = await engine.parseAndRender(liquid, {
      section: {id, index, blocks, settings: {image_layout: layout}},
      settings: {animations_reveal_on_scroll: false, page_width: 1600},
    });
    assert.doesNotMatch(out, /(?:section|component)-[\w-]+\.css/, `${id}: Dawn sheet`);
    assert.doesNotMatch(out, /<style/, `${id}: inline style block`);
    assert.doesNotMatch(out, DAWN_CLASSES, `${id}: Dawn class`);
    assert.equal((out.match(/<h1/g) ?? []).length, 0, `${id}: h1`);

    const roots = [...out.matchAll(/<section\s+class="(plt-split-cta[^"]*)"\s*([^>]*)>/g)];
    assert.equal(roots.length, 3, `${id}: one SplitCta per row`);
    roots.forEach(([, cls, attrs], i) => {
      assert.equal(cls.includes('plt-split-cta--media-left'), mediaLeft[i], `${id} row ${i + 1}: media_left`);
      assert.equal(attrs.trim(), `data-shopify-editor-block="${id}-${i + 1}"`, `${id} row ${i + 1}: editor attributes`);
    });
    assert.equal((out.match(/<h2 class="theme-headline-lg">/g) ?? []).length, 3, `${id}: one h2 per row`);

    const parts = out.split(/<section\s+class="plt-split-cta/).slice(1);
    // Row 3 has no image: no media column.
    assert.doesNotMatch(parts[2], /plt-split-cta__media|<img/, `${id} row 3: media column without an image`);
    const imgs = [...out.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
    assert.equal(imgs.length, 2, `${id}: images`);
    imgs.forEach((img) => assert.match(img, /sizes="\(min-width: 768px\) 50vw, 100vw"/, `${id}: sizes`));
    assert.doesNotMatch(imgs[0], /loading=/, `${id}: first row image is lazy`);
    assert.match(imgs[0], new RegExp(`fetchpriority="${index === 1 ? 'high' : 'auto'}"`), `${id}: fetch priority`);
    assert.match(imgs[1], /loading="lazy"/, `${id}: second row image not lazy`);
    assert.doesNotMatch(imgs[1], /fetchpriority/, `${id}: lazy image priority`);

    // DS anatomy and order in row 1.
    assert.match(
      parts[0],
      /<div class="plt-split-cta__content"><span class="d-badge d-badge-secondary theme-label-bold">New in<\/span><h2 class="theme-headline-lg">Summer collection<\/h2><p class="theme-body-lg">Toys for the season\.<\/p><div>\s*<a class="d-btn d-btn-primary theme-bordered theme-elevated theme-label-bold" href="\/collections\/summer">Shop now<\/a>\s*<\/div><\/div>/,
      `${id} row 1: anatomy and order`,
    );
    assert.match(parts[0], /alt="Couple on a beach"/, `${id} row 1: image alt`);
    // Rich text as escaped plain text, entity not escaped twice; no eyebrow without a caption.
    assert.match(parts[1], /<h2 class="theme-headline-lg">Fast &amp; discreet shipping<\/h2>/, `${id} row 2: heading`);
    assert.match(parts[1], /<p class="theme-body-lg">Plain boxes, always\. No logos\.<\/p>/, `${id} row 2: body`);
    assert.match(parts[1], /alt="Fast &amp; discreet shipping"/, `${id} row 2: alt falls back to the heading`);
    assert.doesNotMatch(parts[1], /d-badge/, `${id} row 2: eyebrow without a caption`);
    assert.match(parts[1], /class="d-btn d-btn-primary[^"]*" href="\/pages\/shipping">Learn more</, `${id} row 2: action`);
    // No action without a link.
    assert.doesNotMatch(parts[2], /<a |Button label/, `${id} row 3: action without a link`);
    html[id] = out;
  }

  const section = (id, title, body) =>
    `<div class="case"><h3>${title}</h3><section id="shopify-section-${id}" class="shopify-section section">${body}</section></div>`;

  return `${DAWN_ROOT}
    ${Object.entries(SECTIONS)
      .map(([id, [title]]) => section(id, title, html[id]))
      .join('\n')}`;
};

export async function verify({root}) {
  const out = fs.readFileSync(harnessOutPath(root, CASE), 'utf8');
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const tab = await browser.newPage({viewport: {width, height: 900}, reducedMotion: 'reduce'});
      const errors = [];
      tab.on('pageerror', (error) => errors.push(error.message));
      await tab.setContent(out, {waitUntil: 'load'});
      const at = `${width}px`;

      for (const [id, [, , , mediaLeft]] of Object.entries(SECTIONS)) {
        const boxes = await tab.evaluate((sectionId) => {
          const host = document.getElementById(`shopify-section-${sectionId}`);
          const rect = (el) => {
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return {left: r.left, top: r.top, width: r.width, height: r.height, bottom: r.bottom};
          };
          return {
            host: rect(host),
            rows: [...host.querySelectorAll('.plt-split-cta')].map((root) => ({
              root: rect(root),
              content: rect(root.querySelector('.plt-split-cta__content')),
              media: rect(root.querySelector('.plt-split-cta__media')),
              img: rect(root.querySelector('.plt-split-cta__media img')),
              background: getComputedStyle(root).backgroundColor,
            })),
          };
        }, id);
        assert.equal(boxes.rows.length, 3, `${at} ${id}: rows`);
        boxes.rows.forEach((r, i) => {
          const tag = `${at} ${id} row ${i + 1}`;
          assert.ok(Math.abs(r.root.width - boxes.host.width) <= 1, `${tag}: SplitCta not full width`);
          assert.notEqual(r.background, 'rgba(0, 0, 0, 0)', `${tag}: no DS surface`);
          if (i > 0) {
            assert.ok(r.root.top >= boxes.rows[i - 1].root.bottom - 1, `${tag}: rows not stacked`);
          }
          if (!r.media) {
            assert.equal(i, 2, `${tag}: media column missing`);
            assert.ok(r.content.width > 0, `${tag}: no-image content`);
            return;
          }
          assert.ok(r.media.height > 0 && r.img.width > 0, `${tag}: media not painted`);
          if (width >= 768) {
            assert.ok(Math.abs(r.content.top - r.media.top) <= 1, `${tag}: columns not side by side`);
            assert.ok(Math.abs(r.content.width - r.media.width) <= 2, `${tag}: columns not equal`);
            assert.equal(r.media.left < r.content.left, mediaLeft[i], `${tag}: media side`);
          } else {
            assert.ok(r.media.top >= r.content.top + r.content.height - 1, `${tag}: media not below the content`);
            assert.ok(Math.abs(r.media.width - r.root.width) <= 1, `${tag}: media not full width`);
            assert.ok(Math.abs(r.content.width - r.root.width) <= 1, `${tag}: content not full width`);
          }
        });
      }

      const pageOverflow = await tab.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(pageOverflow, false, `${at}: horizontal page overflow`);
      assert.deepEqual(errors, [], `${at}: page errors`);
      await tab.close();
    }
  } finally {
    await browser.close();
  }
}
