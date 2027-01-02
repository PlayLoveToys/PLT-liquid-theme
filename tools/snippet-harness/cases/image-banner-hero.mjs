// WP-06 (C40): sections/image-banner.liquid on the DS Hero with its banner hooks (U6) and the headline scale (U1).
//
// Renders the real section (schema stripped) with: the settings of templates/blog.custom-blog.json (adapt, box, copy
// under the photo on mobile, buttons without a link), the settings of templates/metaobject/html_pages.json (logo only,
// no blocks), two images stacked on mobile with copy over them, two images side by side, and no image.
// Static checks: no Dawn sheet, <style> or Dawn classes; hooks per setting; block order and editor attributes; inline
// rich text kept; a button without a link is not rendered; media only without content or overlay; image priority and
// sizes. Browser checks at 375 and 1440 px: banner heights, copy under or over the media, position and alignment,
// overlay strength, box surface, readable text and no horizontal overflow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'image-banner-hero';

const image = (fill, width, height, alt = '') => ({
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="${fill}"/></svg>`,
  )}`,
  alt,
  width,
  height,
  aspect_ratio: width / height,
});

const block = (type, settings) => ({type, shopify_attributes: `data-shopify-editor-block="${type}"`, settings});
const heading = (text, heading_size = 'h1') => block('heading', {heading: text, heading_size});
const text = (value, text_style = 'body') => block('text', {text: value, text_style});
const buttons = (one, two = {}) =>
  block('buttons', {
    button_label_1: one.label,
    button_link_1: one.link ?? '',
    button_style_secondary_1: one.secondary ?? false,
    button_label_2: two.label ?? '',
    button_link_2: two.link ?? '',
    button_style_secondary_2: two.secondary ?? false,
  });

const DEFAULTS = {
  image: null,
  image_2: null,
  image_overlay_opacity: 0,
  image_height: 'medium',
  desktop_content_position: 'middle-center',
  desktop_content_alignment: 'center',
  show_text_box: true,
  color_scheme: 'scheme-1',
  stack_images_on_mobile: true,
  mobile_content_alignment: 'center',
  show_text_below: true,
};

// id → [title, section.index, settings, blocks]
const SECTIONS = {
  'ib-blog': [
    'templates/blog.custom-blog.json: adapt, text box, copy under the photo on mobile',
    1,
    {image: image('#3a6ea5', 1600, 800, 'Toys on a table'), image_height: 'adapt', color_scheme: ''},
    [
      heading('Image banner'),
      text('Give customers details about the banner image(s) or content on the template.'),
      buttons({label: 'Button label'}, {label: 'Button label'}),
    ],
  ],
  'ib-logo': [
    'templates/metaobject/html_pages.json: logo only',
    3,
    {
      image: image('#a53a6e', 1200, 300, 'Chakrubs'),
      image_height: 'adapt',
      desktop_content_alignment: 'left',
      show_text_box: false,
      color_scheme: '',
      stack_images_on_mobile: false,
      show_text_below: false,
    },
    [],
  ],
  'ib-stack': [
    'Two images, stacked on mobile, copy over them',
    2,
    {
      image: image('#111111', 800, 800),
      image_2: image('#222222', 800, 800),
      image_height: 'small',
      image_overlay_opacity: 60,
      desktop_content_position: 'bottom-left',
      desktop_content_alignment: 'left',
      mobile_content_alignment: 'right',
      show_text_box: false,
      show_text_below: false,
    },
    [
      text('New <strong>season</strong>', 'caption-with-letter-spacing'),
      heading('Summer <em>sale</em> &amp; more', 'hxxl'),
      buttons({label: 'Shop <now>', link: '/collections/all'}, {label: 'Read more', link: '/pages/about', secondary: true}),
    ],
  ],
  'ib-split': [
    'Two images side by side at every width',
    4,
    {
      image: image('#3a6ea5', 800, 800),
      image_2: image('#6ea53a', 800, 800),
      image_height: 'large',
      desktop_content_position: 'top-right',
      desktop_content_alignment: 'right',
      mobile_content_alignment: 'left',
      stack_images_on_mobile: false,
      show_text_below: false,
    },
    [heading('Side by side', 'h2'), text('Second style', 'subtitle'), buttons({label: 'Go', link: '/', secondary: true})],
  ],
  'ib-blank': [
    'No image (editor preset) with adapt and a blank heading',
    5,
    {image_height: 'adapt', show_text_box: false},
    [heading(''), text('Text on the Hero ground'), buttons({label: 'Button label'})],
  ],
  'ib-box-muted': [
    'C80f: text box on scheme-1 (muted)',
    6,
    {image: image('#111111', 800, 400), image_height: 'adapt', color_scheme: 'scheme-1'},
    [heading('Sale')],
  ],
  'ib-box-inverse': [
    'C80f: text box on scheme-4 (inverse)',
    7,
    {image: image('#111111', 800, 400), image_height: 'adapt', color_scheme: 'scheme-4'},
    [heading('Sale')],
  ],
};

const DAWN_CLASSES =
  /class="[^"]*(?<![\w-])(?:banner[\w-]*|media|button|button--[\w-]+|content-container[\w-]*|gradient|color-[\w-]+|placeholder|h[0-6]|hxl|hxxl|inline-richtext|rte|page-width|scroll-trigger|animate--[\w-]+)(?=[\s"])/;

export default async ({engine}) => {
  engine.registerFilter('image_url', (source) => source);
  // As in Shopify, the alt text comes from the image.
  engine.registerFilter('image_tag', (source, ...rest) => {
    const opts = Object.fromEntries(rest.filter(Array.isArray));
    return `<img src="${source.src}" alt="${source.alt}" width="${opts.width}" height="${opts.height}" fetchpriority="${opts.fetchpriority}" sizes="${opts.sizes}">`;
  });

  const source = fs.readFileSync(path.join(process.cwd(), 'sections/image-banner.liquid'), 'utf8');
  const [liquid, schemaSource] = source.split('{% schema %}');
  const schema = JSON.parse(schemaSource.replace('{% endschema %}', ''));
  const ids = schema.settings.map((setting) => setting.id).filter(Boolean);
  assert.deepEqual([...ids].sort(), Object.keys(DEFAULTS).sort(), 'schema settings (image_behavior has no DS variant)');

  const html = {};
  for (const [id, [, index, settings, blocks]] of Object.entries(SECTIONS)) {
    const out = await engine.parseAndRender(liquid, {
      section: {id, index, blocks, settings: {...DEFAULTS, ...settings}},
      settings: {animations_reveal_on_scroll: true},
    });
    assert.doesNotMatch(out, /section-image-banner\.css|<style|aria-disabled/, `${id}: Dawn sheet, style block or dead link`);
    assert.doesNotMatch(out, DAWN_CLASSES, `${id}: Dawn class`);
    assert.match(out, new RegExp(`id="Banner-${id}"\\s+class="d-hero plt-hero `), `${id}: Hero root`);
    for (const img of out.match(/<img [^>]*>/g) ?? []) {
      assert.match(img, new RegExp(`fetchpriority="${index === 1 ? 'high' : 'auto'}"`), `${id}: image priority`);
    }
    html[id] = out;
  }

  const blog = html['ib-blog'];
  assert.match(blog, /class="d-hero plt-hero plt-hero--adapt plt-hero--media plt-hero--below"/, 'blog: hooks');
  assert.match(blog, /data-plt-position="middle-center"\s+data-plt-align="center"\s+data-plt-align-mobile="center"/, 'blog: layout');
  assert.match(blog, /class="plt-hero__copy plt-hero__copy--box"\s+data-plt-surface="base"/, 'blog: box');
  assert.match(blog, /<h2 class="theme-headline-lg m-0" data-shopify-editor-block="heading">Image banner<\/h2>/, 'blog: heading');
  assert.match(blog, /alt="Toys on a table" width="1600" height="800"/, 'blog: image alt and size');
  assert.match(blog, /sizes="100vw"/, 'blog: sizes');
  assert.doesNotMatch(blog, /<a |plt-hero__actions/, 'blog: buttons without a link');

  // C80f: the text box surface follows color_scheme via _plt-surface (blank scheme falls back to base).
  assert.match(html['ib-box-muted'], /class="plt-hero__copy plt-hero__copy--box"\s+data-plt-surface="muted"/, 'C80f: scheme-1 box on muted');
  assert.match(html['ib-box-inverse'], /class="plt-hero__copy plt-hero__copy--box"\s+data-plt-surface="inverse"/, 'C80f: scheme-4 box on inverse');

  const logo = html['ib-logo'];
  assert.match(logo, /class="d-hero plt-hero plt-hero--adapt plt-hero--media"/, 'logo: hooks');
  assert.doesNotMatch(logo, /plt-hero__content|plt-hero__overlay/, 'logo: media only');
  assert.match(logo, /alt="Chakrubs"/, 'logo: alt');

  const stack = html['ib-stack'];
  assert.match(stack, /class="plt-hero__media plt-hero__media--split plt-hero__media--stack"/, 'stack: media');
  assert.equal((stack.match(/sizes="\(min-width: 768px\) 50vw, 100vw"/g) ?? []).length, 2, 'stack: sizes');
  assert.match(stack, /data-plt-position="bottom-start"\s+data-plt-align="start"\s+data-plt-align-mobile="end"/, 'stack: layout');
  assert.match(stack, /style="--plt-hero-overlay: 60%"/, 'stack: overlay');
  assert.match(stack, /class="plt-hero__copy"\s*>/, 'stack: no box');
  assert.match(
    stack,
    /<div class="theme-label-bold"[^>]*>New <strong>season<\/strong><\/div>\s*<h2 class="theme-headline-3xl m-0"[^>]*>Summer <em>sale<\/em> &amp; more<\/h2>\s*<div class="plt-hero__actions" data-shopify-editor-block="buttons">/,
    'stack: block order and inline rich text',
  );
  assert.match(stack, /class="d-btn d-btn-primary [^"]*"\s+href="\/collections\/all"\s*>Shop &lt;now&gt;<\/a>/, 'stack: primary');
  assert.match(stack, /class="d-btn d-btn-outline [^"]*"\s+href="\/pages\/about"\s*>Read more<\/a>/, 'stack: outline');

  const split = html['ib-split'];
  assert.match(split, /class="plt-hero__media plt-hero__media--split"/, 'split: media');
  assert.equal((split.match(/sizes="50vw"/g) ?? []).length, 2, 'split: sizes');
  assert.match(split, /<h2 class="theme-headline-sm m-0"/, 'split: heading size');
  assert.match(split, /<div class="text-xl"/, 'split: subtitle');

  const blank = html['ib-blank'];
  assert.match(blank, /class="d-hero plt-hero plt-hero--md"/, 'blank: default height, no media presentation');
  assert.doesNotMatch(blank, /<img|<svg|<h2|<a |plt-hero__overlay/, 'blank: no media, empty heading or action');

  return `<style data-harness="page">body { margin: 0; }</style>
    ${Object.entries(SECTIONS)
      .map(([id, [title]]) => `<h3>${title}</h3><section id="shopify-section-${id}" class="shopify-section section">${html[id]}</section>`)
      .join('\n')}`;
};

export async function verify({root}) {
  const out = fs.readFileSync(harnessOutPath(root, CASE), 'utf8');
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const mobile = width === 375;
      const tab = await browser.newPage({viewport: {width, height: 900}});
      await tab.setContent(out, {waitUntil: 'load'});
      const at = `${width}px`;
      const near = (actual, expected, message, tolerance = 2) =>
        assert.ok(Math.abs(actual - expected) <= tolerance, `${at} ${message}: ${actual}, expected ${expected}`);

      const measured = await tab.evaluate((ids) => {
        const rect = (el) => {
          if (!el) return null;
          const {left, right, top, bottom, width: w, height: h} = el.getBoundingClientRect();
          return {left, right, top, bottom, width: w, height: h};
        };
        const style = (el) => {
          if (!el) return null;
          const {color, backgroundColor, fontSize, textAlign, objectFit, display} = getComputedStyle(el);
          return {color, backgroundColor, fontSize: parseFloat(fontSize), textAlign, objectFit, display};
        };
        return Object.fromEntries(
          ids.map((id) => {
            const hero = document.getElementById(`Banner-${id}`);
            const find = (selector) => hero.querySelector(selector);
            return [
              id,
              {
                host: rect(hero.parentElement),
                hero: rect(hero),
                border: parseFloat(getComputedStyle(hero).borderBottomWidth),
                images: [...hero.querySelectorAll('img')].map((img) => ({...rect(img), ...style(img)})),
                copy: rect(find('.plt-hero__copy')),
                copyStyle: style(find('.plt-hero__copy')),
                heading: style(find('h2')),
                texts: [...hero.querySelectorAll('[data-shopify-editor-block="text"], .d-btn')].map((el) => style(el).fontSize),
                outline: style(find('.d-btn-outline')),
                overlay: style(find('.plt-hero__overlay')),
              },
            ];
          }),
        );
      }, Object.keys(SECTIONS));

      for (const [id, m] of Object.entries(measured)) {
        near(m.hero.width, m.host.width, `${id}: full width`);
        for (const size of m.texts) assert.ok(size >= 14, `${at} ${id}: text at ${size}px`);
        for (const img of m.images) assert.equal(img.objectFit, 'cover', `${at} ${id}: media fit`);
        if (m.copy) assert.ok(m.copy.left >= 0 && m.copy.right <= width, `${at} ${id}: copy outside the page`);
      }
      const white = 'rgb(255, 255, 255)';

      const blog = measured['ib-blog'];
      assert.equal(blog.copyStyle.backgroundColor, white, `${at} blog: box on the base surface`);
      assert.notEqual(blog.heading.color, white, `${at} blog: heading ink in the box`);
      assert.equal(blog.copyStyle.textAlign, 'center', `${at} blog: alignment`);
      if (mobile) {
        near(blog.images[0].height, width / 2, 'blog: photo proportions');
        assert.ok(blog.copy.top >= blog.images[0].bottom, `${at} blog: copy under the photo`);
        assert.equal(blog.overlay.display, 'none', `${at} blog: overlay under the photo`);
      } else {
        near(blog.hero.height - blog.border, width / 2, 'blog: photo proportions');
        near((blog.copy.left + blog.copy.right) / 2, width / 2, 'blog: centred copy');
        near((blog.copy.top + blog.copy.bottom) / 2, (blog.images[0].top + blog.images[0].bottom) / 2, 'blog: middle copy');
      }

      const logo = measured['ib-logo'];
      near(logo.hero.height - logo.border, width / 4, 'logo: banner follows the logo proportions');

      const stack = measured['ib-stack'];
      assert.equal(stack.heading.color, white, `${at} stack: heading over the media`);
      assert.equal(stack.outline.color, white, `${at} stack: outline action over the media`);
      assert.match(stack.overlay.backgroundColor, /(?:\/ 0\.6|, 0\.6)\)$/, `${at} stack: overlay strength`);
      assert.equal(stack.copyStyle.textAlign, mobile ? 'end' : 'start', `${at} stack: alignment`);
      const [first, second] = stack.images;
      if (mobile) {
        near(first.width, width, 'stack: first image width');
        near(second.top, first.bottom, 'stack: second image under the first');
      } else {
        near(second.left, first.right, 'stack: images side by side');
        near(first.top, second.top, 'stack: same row');
        assert.ok(stack.hero.height >= 420, `${at} stack: small height`);
        assert.ok(stack.copy.right < width * 0.75, `${at} stack: copy at the start`);
      }

      const split = measured['ib-split'];
      near(split.images[1].left, split.images[0].right, 'split: images side by side');
      assert.ok(split.hero.height >= (mobile ? 390 : 720), `${at} split: large height`);
      assert.equal(split.copyStyle.textAlign, mobile ? 'start' : 'end', `${at} split: alignment`);
      assert.notEqual(split.outline.color, white, `${at} split: outline ink in the box`);
      if (!mobile) {
        assert.ok(split.copy.left > width / 2, `${at} split: copy at the end`);
        const gapAbove = split.copy.top - split.hero.top;
        assert.ok(gapAbove < split.hero.bottom - split.copy.bottom - 50, `${at} split: copy at the top`);
      }

      assert.ok(measured['ib-blank'].hero.height >= (mobile ? 340 : 560), `${at} blank: default height`);

      const overflow = await tab.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(overflow, false, `${at}: horizontal page overflow`);
      await tab.close();
    }
  } finally {
    await browser.close();
  }
}
