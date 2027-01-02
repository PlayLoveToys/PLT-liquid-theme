// WP-06 (C41): sections/image-with-text.liquid on the DS SplitCta through the theme adapter
// snippets/ds-split-cta.liquid, trimmed scope (no U7: the Dawn presentation settings are gone from the schema).
//
// Renders the real section (schema stripped) five times: image with the four blocks (caption, heading, text, button)
// as the first section with eager loading; text first with a rich-text heading holding an entity and a multi-paragraph
// body; no image; blank heading; and the editor preset (heading, text, button without a link). Static checks: no
// component-image-with-text.css, inline <style> or Dawn image-with-text classes; the SplitCta anatomy (eyebrow
// `d-badge`, `h2`, `theme-body-lg` body, `d-btn-primary` action) in the DS order whatever the block order;
// `image_first` → `plt-split-cta--media-left`, `text_first` without it; no media column without an image; no `h2` for
// a blank heading; rich text as escaped plain text with the entity not escaped twice; the image lazy unless
// `image_loading_eager`; block editor attributes kept. Browser checks at 375 and 1440 px: two columns at 1440 (media
// on the left with `image_first`, on the right with `text_first`), stacked content-then-media at 375, and no horizontal
// page overflow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'image-with-text-split-cta';

const photo = (fill, label) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"><rect width="1200" height="900" fill="${fill}"/><text x="600" y="470" font-size="80" text-anchor="middle">${label}</text></svg>`,
  )}`;
const image = (fill, label, alt = '') => ({src: photo(fill, label), alt, width: 1200, height: 900, aspect_ratio: 1.333});

const block = (type, id, settings) => ({type, id, shopify_attributes: `data-shopify-editor-block="${id}"`, settings});
const caption = (id, text) => block('caption', id, {caption: text});
const heading = (id, text) => block('heading', id, {heading: text});
const text = (id, html) => block('text', id, {text: html});
const button = (id, label, link = '') => block('button', id, {button_label: label, button_link: link});

// id → [title, section.index, settings, blocks]
const SECTIONS = {
  'iwt-full': [
    'Image first, four blocks (button before heading in the editor), eager image, first section',
    1,
    {image: image('#3a6ea5', 'Image first', 'Couple on a beach'), image_loading_eager: true, layout: 'image_first'},
    [
      caption('cap-1', 'New in'),
      button('btn-1', 'Shop now', '/collections/summer'),
      heading('hd-1', 'Summer <em>collection</em>'),
      text('tx-1', '<p>Toys for the season.</p>'),
    ],
  ],
  'iwt-text-first': [
    'Text first, rich-text heading with an entity, two-paragraph body, lazy image',
    2,
    {image: image('#a53a6e', 'Text first'), image_loading_eager: false, layout: 'text_first'},
    [
      heading('hd-2', '<strong>Fast</strong> &amp; discreet shipping'),
      text('tx-2', '<p>Plain boxes, <a href="/pages/shipping">always</a>.</p><p>No logos.</p>'),
      button('btn-2', 'Learn more', '/pages/shipping'),
    ],
  ],
  'iwt-no-image': [
    'No image: SplitCta without media column',
    3,
    {image: null, image_loading_eager: true, layout: 'image_first'},
    [heading('hd-3', 'No picture here'), text('tx-3', '<p>Just words.</p>')],
  ],
  'iwt-blank-heading': [
    'Blank heading: no h2',
    4,
    {image: image('#6ea53a', 'Blank heading'), image_loading_eager: false, layout: 'image_first'},
    [heading('hd-4', ''), text('tx-4', '<p>Body only.</p>')],
  ],
  'iwt-preset': [
    'Editor preset: heading, text, button without a link',
    5,
    {image: null, image_loading_eager: false, layout: 'image_first'},
    [
      heading('hd-5', 'Image with text'),
      text('tx-5', '<p>Pair text with an image to focus on your chosen product, collection, or blog post.</p>'),
      button('btn-5', 'Button label'),
    ],
  ],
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
  /class="[^"]*(?<![\w-])(?:image-with-text[\w-]*|grid[\w-]*|content-container[\w-]*|global-media-settings|gradient|color-[\w-]+|background-transparent|placeholder[\w-]*|media|button|button--[\w-]+|caption-with-letter-spacing[\w-]*|subtitle|inline-richtext|rte|page-width|h[0-6]|hxl|hxxl)(?=[\s"])/;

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
  const source = fs.readFileSync(path.join(root, 'sections/image-with-text.liquid'), 'utf8');
  assert.match(source, /render 'ds-split-cta'/);
  assert.doesNotMatch(source, /component-image-with-text\.css/, 'section still loads component-image-with-text.css');
  // R2: the Dawn sheet is retired from the theme, not merely unused by this section.
  assertRetiredAsset(root, 'component-image-with-text.css');
  const schema = JSON.parse(source.match(/\{% schema %\}([\s\S]*)\{% endschema %\}/)[1]);
  assert.deepEqual(
    schema.settings.map((s) => s.id),
    ['image', 'image_loading_eager', 'layout'],
    'section settings',
  );
  assert.deepEqual(
    Object.fromEntries(schema.blocks.map((b) => [b.type, [b.limit, b.settings.map((s) => s.id)]])),
    {heading: [1, ['heading']], caption: [1, ['caption']], text: [1, ['text']], button: [1, ['button_label', 'button_link']]},
    'block settings',
  );
  const liquid = source.replace(/\{% schema %\}[\s\S]*/, '');

  const html = {};
  for (const [id, [, index, settings, blocks]] of Object.entries(SECTIONS)) {
    const out = await engine.parseAndRender(liquid, {
      section: {id, index, blocks, settings},
      settings: {animations_reveal_on_scroll: false, page_width: 1600},
    });
    assert.doesNotMatch(out, /component-image-with-text\.css|(?:section|component)-[\w-]+\.css/, `${id}: Dawn sheet`);
    assert.doesNotMatch(out, /<style/, `${id}: inline style block`);
    assert.doesNotMatch(out, DAWN_CLASSES, `${id}: Dawn class`);
    assert.equal((out.match(/<section\s+class="plt-split-cta/g) ?? []).length, 1, `${id}: one SplitCta`);
    assert.equal((out.match(/<h1/g) ?? []).length, 0, `${id}: h1`);
    assert.match(out, /<div class="plt-split-cta__content">/, `${id}: content column`);
    const mediaLeft = /class="plt-split-cta plt-split-cta--media-left"/.test(out);
    assert.equal(mediaLeft, settings.layout === 'image_first', `${id}: media_left`);
    const imgs = [...out.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
    if (settings.image) {
      assert.match(out, /<div class="plt-split-cta__media"><img /, `${id}: media column`);
      assert.equal(imgs.length, 1, `${id}: images`);
      const [img] = imgs;
      assert.match(img, /sizes="\(min-width: 768px\) 50vw, 100vw"/, `${id}: sizes`);
      if (settings.image_loading_eager) {
        assert.doesNotMatch(img, /loading=/, `${id}: eager image is lazy`);
        assert.match(img, new RegExp(`fetchpriority="${index === 1 ? 'high' : 'auto'}"`), `${id}: fetch priority`);
      } else {
        assert.match(img, /loading="lazy"/, `${id}: image not lazy`);
        assert.doesNotMatch(img, /fetchpriority/, `${id}: lazy image priority`);
      }
    } else {
      assert.doesNotMatch(out, /plt-split-cta__media|<img/, `${id}: media column without an image`);
    }
    html[id] = out;
  }

  const full = html['iwt-full'];
  // DS order (eyebrow, heading, body, action) although the button block comes before the heading in the editor.
  assert.match(
    full,
    /<div class="plt-split-cta__content"><span class="d-badge d-badge-secondary theme-label-bold" data-shopify-editor-block="cap-1">New in<\/span><h2 class="theme-headline-lg" data-shopify-editor-block="hd-1">Summer collection<\/h2><p class="theme-body-lg" data-shopify-editor-block="tx-1">Toys for the season\.<\/p><div>\s*<a class="d-btn d-btn-primary theme-bordered theme-elevated theme-label-bold" href="\/collections\/summer" data-shopify-editor-block="btn-1">Shop now<\/a>\s*<\/div><\/div>/,
    'full: anatomy, order and editor attributes',
  );
  assert.match(full, /alt="Couple on a beach"/, 'image alt');

  const textFirst = html['iwt-text-first'];
  assert.match(textFirst, /<h2 class="theme-headline-lg"[^>]*>Fast &amp; discreet shipping<\/h2>/, 'entity kept, not escaped twice');
  assert.match(textFirst, /<p class="theme-body-lg"[^>]*>Plain boxes, always\. No logos\.<\/p>/, 'rich text body as plain text');
  assert.match(textFirst, /alt="Fast &amp; discreet shipping"/, 'alt falls back to the heading');
  assert.doesNotMatch(textFirst, /d-badge/, 'no eyebrow without a caption block');

  assert.doesNotMatch(html['iwt-blank-heading'], /<h2/, 'blank heading renders an h2');
  assert.match(html['iwt-blank-heading'], /<p class="theme-body-lg"[^>]*>Body only\.<\/p>/, 'body without heading');
  assert.doesNotMatch(html['iwt-preset'], /<a |Button label/, 'preset: action without a link');
  assert.match(html['iwt-preset'], /<h2 class="theme-headline-lg"[^>]*>Image with text<\/h2>/, 'preset heading');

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

      for (const [id, mediaFirst] of [
        ['iwt-full', true],
        ['iwt-text-first', false],
      ]) {
        const box = await tab.evaluate((sectionId) => {
          const host = document.getElementById(`shopify-section-${sectionId}`);
          const rect = (el) => {
            const r = el.getBoundingClientRect();
            return {left: r.left, top: r.top, width: r.width, height: r.height};
          };
          const root = host.querySelector('.plt-split-cta');
          return {
            root: rect(root),
            host: rect(host),
            content: rect(root.querySelector('.plt-split-cta__content')),
            media: rect(root.querySelector('.plt-split-cta__media')),
            img: rect(root.querySelector('.plt-split-cta__media img')),
            background: getComputedStyle(root).backgroundColor,
          };
        }, id);
        assert.ok(Math.abs(box.root.width - box.host.width) <= 1, `${at} ${id}: SplitCta not full width`);
        assert.notEqual(box.background, 'rgba(0, 0, 0, 0)', `${at} ${id}: no DS surface`);
        assert.ok(box.media.height > 0 && box.img.width > 0, `${at} ${id}: media not painted`);
        if (width >= 768) {
          // Two columns, same row; media on the left only with image_first.
          assert.ok(Math.abs(box.content.top - box.media.top) <= 1, `${at} ${id}: columns not side by side`);
          assert.ok(Math.abs(box.content.width - box.media.width) <= 2, `${at} ${id}: columns not equal`);
          assert.equal(box.media.left < box.content.left, mediaFirst, `${at} ${id}: media side`);
        } else {
          // Stacked: content above media, both full width.
          assert.ok(box.media.top >= box.content.top + box.content.height - 1, `${at} ${id}: media not below the content`);
          assert.ok(Math.abs(box.media.width - box.root.width) <= 1, `${at} ${id}: media not full width`);
          assert.ok(Math.abs(box.content.width - box.root.width) <= 1, `${at} ${id}: content not full width`);
        }
      }

      const noImage = await tab.evaluate(() => {
        const root = document.querySelector('#shopify-section-iwt-no-image .plt-split-cta');
        return {
          media: Boolean(root.querySelector('.plt-split-cta__media')),
          content: root.querySelector('.plt-split-cta__content').getBoundingClientRect().width,
          root: root.getBoundingClientRect().width,
        };
      });
      assert.equal(noImage.media, false, `${at}: media column without an image`);
      assert.ok(noImage.content > 0, `${at}: no-image content`);

      const pageOverflow = await tab.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(pageOverflow, false, `${at}: horizontal page overflow`);
      assert.deepEqual(errors, [], `${at}: page errors`);
      await tab.close();
    }
  } finally {
    await browser.close();
  }
}
