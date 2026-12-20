// WP-06 (C80f): sections/featured-blog.liquid and sections/video.liquid map color_scheme to a DS
// section surface (data-plt-surface via snippets/_plt-surface.liquid), and
// sections/image-banner.liquid maps it to the text box (covered by image-banner-hero). C80kb
// retires the color-* / gradient wrapper classes (EX-1); schemas and assets/theme.css are unchanged.
//
// Renders both real sections (schema stripped) with scheme-1, scheme-2, blank, scheme-4 and a
// Shopify gradient scheme. Static checks: schemas keep color_scheme; surface mapping on the
// wrappers (scheme-1 -> muted, scheme-2 / blank -> base, scheme-4 / gradient -> inverse). Browser
// checks at 375 and 1440 px with the Shopify scheme rules of layout/theme.liquid placed before
// theme.css: the DS surface wins over the scheme colours, C80kb paints no Shopify
// gradient and keeps no color-* class on the wrapper, no horizontal overflow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'wp06-blog-video-surfaces';

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const schemaOf = (source) => JSON.parse(source.match(/\{% schema %\}([\s\S]*)\{% endschema %\}/)[1]);
const stripSchema = (source) => source.replace(/\{% schema %\}[\s\S]*/, '');
const toHtmlStyle = (source) =>
  source
    .replace(/\{%-?\s*style\s*-?%\}/g, '<style>')
    .replace(/\{%-?\s*endstyle\s*-?%\}/g, '</style>');

// The scheme rules layout/theme.liquid prints before theme.css (same specificity, so the order decides).
const SCHEME_CSS = [
  ['scheme-1', '244,244,244', '#f4f4f4', '0,0,0'],
  ['scheme-4', '28,34,40', '#1c2228', '255,255,255'],
  ['scheme-017ef066-9f36-43bb-9764-26433e015017', '244,244,244', 'linear-gradient(209deg, rgb(35, 31, 32) 23%, rgb(8, 63, 75) 79%)', '255,255,255'],
]
  .map(
    ([id, bg, gradient, text], i) => `${i ? '' : ':root, '}.color-${id} {
  --color-background: ${bg}; --gradient-background: ${gradient}; --color-foreground: ${text};
  --plt-color-base-100: rgb(${bg}); --plt-color-base-200: rgb(${bg}); --plt-color-base-300: rgb(${bg});
  --plt-color-base-content: rgb(${text}); --plt-color-neutral: rgb(${text}); --plt-color-neutral-content: rgb(${bg});
}
.color-${id} { color: rgba(var(--color-foreground), 0.75); background-color: rgb(var(--color-background)); }`,
  )
  .join('\n');

// layout/theme.liquid: Dawn root scale (EX-4) so the sections render under the real storefront scale.
const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --font-scale-widescreen: 1.2; --font-scale-fullhd: 1.3; }
  html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%)); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%)); } }
  @media screen and (min-width: 1024px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%)); } }
</style>`;

const SURFACES = [
  ['scheme-1', 'muted'],
  ['scheme-2', 'base'],
  ['', 'base'],
  ['scheme-4', 'inverse'],
  ['scheme-017ef066-9f36-43bb-9764-26433e015017', 'inverse'],
];

// id -> [title, section ('blog' | 'video'), scheme]
const RENDERS = {
  fb_muted: ['Featured blog, scheme-1 (muted)', 'blog', 'scheme-1'],
  fb_base: ['Featured blog, scheme-2 (base)', 'blog', 'scheme-2'],
  fb_inverse: ['Featured blog, scheme-4 (inverse)', 'blog', 'scheme-4'],
  fb_gradient: ['Featured blog, Shopify gradient scheme (inverse)', 'blog', 'scheme-017ef066-9f36-43bb-9764-26433e015017'],
  vid_muted: ['Video, scheme-1 (muted)', 'video', 'scheme-1'],
  vid_inverse: ['Video, scheme-4 (inverse)', 'video', 'scheme-4'],
};

export default async ({engine}) => {
  // Shopify {% style %} renders its body inside a <style> element.
  engine.registerTag('style', {
    parse(_token, remaining) {
      this.templates = [];
      const stream = this.liquid.parser.parseStream(remaining);
      stream
        .on('tag:endstyle', () => stream.stop())
        .on('template', (tpl) => this.templates.push(tpl))
        .on('end', () => {
          throw new Error('style: missing endstyle');
        });
      stream.start();
    },
    *render(ctx, emitter) {
      emitter.write('<style>');
      yield this.liquid.renderer.renderTemplates(this.templates, ctx, emitter);
      emitter.write('</style>');
    },
  });
  engine.registerTag('endstyle', {parse() {}, *render() {}});
  engine.registerFilter('stylesheet_tag', (url) => `<link rel="stylesheet" href="${url}">`);
  engine.registerFilter('inline_asset_content', () => '');
  engine.registerFilter('image_url', (source) => {
    if (!source) return '';
    if (typeof source === 'string') return source;
    return source.src || source.url || '';
  });
  engine.registerFilter('image_tag', (url, ...rest) => {
    const opts = Object.fromEntries(rest.filter(Array.isArray));
    return `<img src="${url}" alt="${opts.alt ?? ''}" loading="${opts.loading ?? 'lazy'}">`;
  });
  engine.registerFilter('placeholder_svg_tag', (name, cls) => `<svg class="${cls ?? ''}" data-placeholder="${name}"></svg>`);
  engine.registerFilter('escape', (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;'),
  );

  const fbLiquid = toHtmlStyle(stripSchema(read('sections/featured-blog.liquid')));
  const vidLiquid = toHtmlStyle(stripSchema(read('sections/video.liquid')));
  const vidSource = read('sections/video.liquid');

  // Schemas unchanged: saved editor settings keep working.
  assert.ok(schemaOf(read('sections/featured-blog.liquid')).settings.some((x) => x.id === 'color_scheme'), 'featured-blog schema keeps color_scheme');
  assert.ok(schemaOf(read('sections/video.liquid')).settings.some((x) => x.id === 'color_scheme'), 'video schema keeps color_scheme');

  // C63: video inline on the base.css media box; only component-deferred-media.css is loaded (the PDP still
  // needs it); no video-section sheet/classes, page-width, gradient, scroll animations or heading-size classes.
  assert.ok(vidSource.includes(`{{ 'component-deferred-media.css' | asset_url | stylesheet_tag }}`), 'video keeps component-deferred-media.css');
  for (const legacy of ['video-section', 'page-width', 'gradient', 'scroll-trigger', 'animate--', 'title-wrapper', 'inline-richtext']) {
    assert.ok(!vidSource.includes(legacy), `video.liquid must not contain "${legacy}"`);
  }
  assert.match(vidSource, /class="isolate\{% unless section\.settings\.full_width %\} plt-container\{% endunless %\}/, 'DS container wrapper');
  assert.match(vidSource, /assign heading_class = 'theme-headline-lg'/, 'heading_size maps to the DS headline scale');
  assert.match(vidSource, /class="deferred-media media ratio global-media-settings/, 'media box from base.css (.media/.ratio)');

  const renderBlog = (id, colorScheme) =>
    engine.parseAndRender(fbLiquid, {
      section: {
        id,
        settings: {
          blog: null,
          heading: 'From the blog',
          heading_size: 'h1',
          post_limit: 3,
          columns_desktop: 3,
          show_view_all: false,
          color_scheme: colorScheme,
          padding_top: 36,
          padding_bottom: 36,
        },
      },
      settings: {blog_card_style: 'standard', animations_reveal_on_scroll: false},
    });
  const renderVideo = (id, colorScheme) =>
    engine.parseAndRender(vidLiquid, {
      section: {
        id,
        settings: {
          heading: '',
          video: null,
          video_url: null,
          cover_image: {src: 'cover.jpg', aspect_ratio: 1.7778},
          description: '',
          full_width: false,
          color_scheme: colorScheme,
          padding_top: 36,
          padding_bottom: 36,
        },
      },
      settings: {page_width: 1600, animations_reveal_on_scroll: false},
    });

  // C80f: approved C80a mapping on both wrappers; a blank scheme falls back to base.
  for (const [scheme, surface] of SURFACES) {
    assert.match(
      await renderBlog('probe', scheme),
      new RegExp(`class="blog[^"]*"\\s+data-plt-surface="${surface}"`),  // C80kb: no color-*/gradient class
      `featured-blog color_scheme "${scheme}" -> ${surface}`,
    );
    const vidHtml = await renderVideo('probe', scheme);
    assert.match(
      vidHtml,
      new RegExp(`<div\\s+data-plt-surface="${surface}"`),  // C80kb: no color-*/gradient class
      `video color_scheme "${scheme}" -> ${surface}`,
    );
    // C63: the deferred-media keeps the media box classes and the inline ratio from the cover image.
    assert.match(vidHtml, /<deferred-media\s+class="deferred-media media ratio global-media-settings"/, 'C63: media box classes');
    assert.match(vidHtml, /style="--ratio-percent: [\d.]+%;"/, 'C63: inline --ratio-percent from the cover image');
    assert.match(vidHtml, /class="media deferred-media__poster media--landscape"/, 'C63: poster button classes');
  }

  const out = [];
  for (const [id, [title, which, scheme]] of Object.entries(RENDERS)) {
    const rendered = which === 'video' ? await renderVideo(id, scheme) : await renderBlog(id, scheme);
    out.push(`<section class="pc-case" id="case-${id}"><p class="pc-title">${title}</p>${rendered}</section>`);
  }

  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <div data-plt-surface="muted" id="probe-muted">x</div>
    <div data-plt-surface="base" id="probe-base">x</div>
    <div data-plt-surface="inverse" id="probe-inverse">x</div>
  </div>
  <style>.pc-case { border-bottom: 1px dashed #bbb; } .pc-title { font: 600 13px system-ui; color: #555; margin: 4px 0; }</style>`;
  return `${DAWN_ROOT}${probes}\n${out.join('\n')}`;
};

export async function verify({root}) {
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      const pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      await page.goto(pathToFileURL(harnessOutPath(root, CASE)).href);
      await page.evaluate((css) => {
        const el = document.createElement('style');
        el.textContent = css;
        document.head.prepend(el);
      }, SCHEME_CSS);

      const style = (sel, props) =>
        page.evaluate(
          ({s, p}) => {
            const cs = getComputedStyle(document.querySelector(s));
            return Object.fromEntries(p.map((k) => [k, cs[k]]));
          },
          {s: sel, p: props},
        );

      // C80f: the DS surface wins over the Shopify scheme colours on both sections.
      const ground = ['backgroundColor', 'backgroundImage', 'color'];
      const wrapper = (id) => `#case-${id} > div[data-plt-surface]`;
      const muted = await style('#probe-muted', ground);
      const base = await style('#probe-base', ground);
      const inverse = await style('#probe-inverse', ground);
      assert.deepEqual(await style(wrapper('fb_muted'), ground), muted, `${width}: featured-blog scheme-1 on muted`);
      assert.deepEqual(await style(wrapper('fb_base'), ground), base, `${width}: featured-blog scheme-2 on base`);
      assert.deepEqual(await style(wrapper('fb_inverse'), ground), inverse, `${width}: featured-blog scheme-4 on inverse`);
      assert.deepEqual(await style(wrapper('vid_muted'), ground), muted, `${width}: video scheme-1 on muted`);
      assert.deepEqual(await style(wrapper('vid_inverse'), ground), inverse, `${width}: video scheme-4 on inverse`);
      assert.notEqual(inverse.backgroundColor, inverse.color, 'inverse ink differs from its ground');

      // C80kb: no Shopify gradient is painted; the gradient scheme renders exactly the inverse surface.
      const gradient = await style(wrapper('fb_gradient'), ground);
      assert.equal(gradient.backgroundImage, 'none', `${width}: C80kb, no Shopify gradient on the wrapper`);
      assert.deepEqual(gradient, inverse, `${width}: gradient scheme renders the inverse surface`);

      // C80kb: the wrappers carry no color-*/gradient class.
      for (const id of Object.keys(RENDERS)) {
        const cls = await page.evaluate((sel) => document.querySelector(sel).className, wrapper(id));
        assert.doesNotMatch(cls, /color-|gradient/, `${width} ${id}: no color-*/gradient class (C80kb)`);
      }

      // C63: the .ratio box works without video-section.css — deferred-media height ≈ width / aspect ratio.
      for (const id of ['vid_muted', 'vid_inverse']) {
        const media = page.locator(`#case-${id} deferred-media`);
        const styleAttr = await media.getAttribute('style');
        const pct = Number(styleAttr.match(/--ratio-percent:\s*([\d.]+)%/)[1]);
        const box = await media.boundingBox();
        assert.ok(box && pct > 0, `${width} ${id}: deferred-media with inline --ratio-percent`);
        assert.ok(
          Math.abs(box.height - (box.width * pct) / 100) <= 4,
          `${width} ${id}: .ratio box height ${box.height.toFixed(1)} ≈ width ${box.width.toFixed(1)} × ${pct}%`,
        );
      }

      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2),
        `${width}: horizontal overflow`,
      );
      assert.deepEqual(pageErrors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
