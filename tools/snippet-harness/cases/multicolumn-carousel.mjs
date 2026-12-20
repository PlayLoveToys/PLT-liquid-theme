// WP-06 (C44a): sections/multicolumn.liquid on DS primitives (body in snippets/ds-multicolumn.liquid since C44b).
// The fixtures and Shopify tag stubs are exported for the multicolumn-2x2 case.
//
// Renders the real section (schema stripped) three ways: a mobile swipe with five columns (DS Carousel with
// plt-carousel--grid-lg, four columns from 64rem, the largest heading size and a section button), a static grid of
// three columns (two on mobile, the smallest heading size, a column button without a link) and one heading per
// Dawn heading_size. Static checks: no SliderComponent, Dawn multicolumn/slider sheets, page-width, scroll
// animations, rte / inline-richtext or aria-disabled links; heading_size maps to the five DS headline classes (U1);
// the swipe uses the DS Carousel with the column count and the translated nav labels; the column text sits in
// plt-prose; a button renders only with a label and a link. Browser checks: at 375 px the swipe track scrolls with
// visible nav and Next moves to the second column; at 1440 px it is a four-column grid with the nav hidden; the
// static grid follows columns_mobile / columns_desktop; nothing overflows the page horizontally.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'multicolumn-carousel';

const image = (fill, label) => ({
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="${fill}"/><text x="300" y="210" font-size="48" text-anchor="middle">${label}</text></svg>`,
  )}`,
  aspect_ratio: 1.5,
  alt: label,
});

export const column = (n, settings = {}) => ({
  type: 'column',
  shopify_attributes: `data-shopify-editor-block="col-${n}"`,
  settings: {
    image_source: 'shopify',
    image: image(['#3a6ea5', '#a53a6e', '#6ea53a', '#a5803a', '#5a3aa5'][n % 5], `Column ${n}`),
    cloudinary_src: '',
    title: `Column ${n}`,
    text: `<p>Text for column ${n} with a <a href="/pages/about">link</a>.</p>`,
    link_label: 'Learn more',
    link: `/pages/col-${n}`,
    ...settings,
  },
});

export const base = {
  title: 'Why shop with us',
  heading_size: 'h1',
  image_width: 'full',
  image_ratio: 'adapt',
  button_label: '',
  button_link: '',
  columns_desktop: 3,
  column_alignment: 'left',
  background_style: 'none',
  color_scheme: 'scheme-1',
  columns_mobile: '1',
  swipe_on_mobile: false,
  padding_top: 36,
  padding_bottom: 36,
};

// id → [title, settings, blocks]
const SECTIONS = {
  'mc-swipe': [
    'Mobile swipe: five columns, four from 64rem, largest heading, section button',
    {...base, heading_size: 'hxxl', swipe_on_mobile: true, columns_desktop: 4, background_style: 'primary', button_label: 'See all', button_link: '/collections/all'},
    [1, 2, 3, 4, 5].map((n) => column(n)),
  ],
  'mc-grid': [
    'Static grid: three columns, two on mobile, smallest heading, a button without a link, centered',
    {...base, heading_size: 'h2', columns_mobile: '2', column_alignment: 'center', image_width: 'half'},
    [column(1), column(2, {link: ''}), column(3, {image: null, text: ''})],
  ],
};

const SIZES = {h2: 'theme-headline-sm', h1: 'theme-headline-lg', h0: 'theme-headline-xl', hxl: 'theme-headline-2xl', hxxl: 'theme-headline-3xl'};

const COLOR_SCHEME_IDS = [
  'scheme-1', 'scheme-2', 'scheme-3', 'scheme-4', 'scheme-5',
  'scheme-ad2f8c43-2813-482e-bb3a-201fafbcf40d',
  'scheme-95e7720f-18c1-4aad-ba85-bed2b4548b6f',
  'scheme-017ef066-9f36-43bb-9764-26433e015017',
  'scheme-1e7e173b-b749-44af-a53f-9042e23e8bdb',
  'scheme-c7269ae3-b1ed-4d51-be73-28de21787971',
  'scheme-eb90073b-7795-4229-b2f9-489412848175',
  'scheme-72dbd1b9-59d4-47c2-b35f-de7ef472dd48',
];
const COLOR_SCHEMES = Object.fromEntries(COLOR_SCHEME_IDS.map((id) => [id, {
  settings: {background_gradient: /^(scheme-017|scheme-c726|scheme-eb900|scheme-72db)/.test(id) ? 'linear-gradient(90deg, #000, #fff)' : ''},
}]));

export const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --font-scale-widescreen: 1.2; --font-scale-fullhd: 1.3; --page-width: 160rem; }
  html { font-size: calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%); } }
  @media screen and (min-width: 1024px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%); } }
  @media screen and (min-width: 1216px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-widescreen) * 62.5%); } }
  @media screen and (min-width: 1408px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-fullhd) * 62.5%); } }
</style>`;

export const DAWN_SHEETS = /(?:section-multicolumn|component-slider)\.css/;
export const DAWN_CLASSES =
  /class="[^"]*(?<![\w-])(?:multicolumn[\w-]*|slider[\w-]*|page-width|scroll-trigger|animate--[\w-]+|rte|inline-richtext|h[0-6]|h0|hxl|hxxl)(?=[\s"])/;

export function registerShopify(engine) {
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
  engine.registerFilter('image_url', (source) => (source && typeof source === 'object' ? source.src : source || ''));
  engine.registerFilter('image_tag', (url, ...rest) => {
    const opts = Object.fromEntries(rest.filter(Array.isArray));
    const attrs = [`src="${url}"`, 'alt=""', 'width="600"', 'height="400"'];
    if (opts.sizes) attrs.push(`sizes="${opts.sizes}"`);
    return `<img ${attrs.join(' ')}>`;
  });
}

export default async ({engine}) => {
  registerShopify(engine);

  const root = process.cwd();
  const source = fs.readFileSync(path.join(root, 'sections/multicolumn.liquid'), 'utf8');
  const shared = fs.readFileSync(path.join(root, 'snippets/ds-multicolumn.liquid'), 'utf8');
  assert.match(source, /render 'ds-multicolumn', section: section/);
  assert.match(shared, /render 'ds-carousel'/);
  assert.match(shared, /render 'plt-prose'/);
  assert.doesNotMatch(source + shared, /<slider-component|slider-counter/, 'no Dawn SliderComponent');
  const liquid = source.replace(/\{% schema %\}[\s\S]*/, '');

  const render = (id, settings, blocks) =>
    engine.parseAndRender(liquid, {
      section: {id, blocks, settings},
      settings: {animations_reveal_on_scroll: true, color_schemes: COLOR_SCHEMES},
    });

  const html = {};
  for (const [id, [, settings, blocks]] of Object.entries(SECTIONS)) {
    const out = await render(id, settings, blocks);
    assert.doesNotMatch(out, /slider-component/, `${id}: slider-component`);
    assert.doesNotMatch(out, DAWN_SHEETS, `${id}: Dawn sheet`);
    assert.doesNotMatch(out, DAWN_CLASSES, `${id}: Dawn class`);
    assert.doesNotMatch(out, /aria-disabled/, `${id}: aria-disabled link`);
    assert.match(out, /<div class="plt-container section-[\w-]+-padding isolate">/, `${id}: DS container`);
    assert.equal(
      (out.match(/<div class="plt-prose">/g) ?? []).length,
      blocks.filter((b) => b.settings.text).length,
      `${id}: column text in plt-prose`,
    );
    for (const b of blocks) {
      assert.ok(out.includes(b.shopify_attributes), `${id}: editor attributes of ${b.shopify_attributes}`);
      if (b.settings.link) assert.ok(out.includes(`href="${b.settings.link}">Learn more</a>`), `${id}: button of ${b.settings.link}`);
    }
    html[id] = out;
  }

  const swipe = html['mc-swipe'];
  assert.match(swipe, /<h2 class="theme-headline-3xl m-0">/, 'hxxl heading');
  assert.match(swipe, /<section\s+class="plt-carousel plt-carousel--grid-lg"\s+style="--plt-carousel-columns: 4;"\s+data-plt-carousel\s*>/, 'grid-lg carousel with four columns');
  assert.doesNotMatch(swipe, /data-plt-carousel-interval/, 'no autoplay');
  assert.match(swipe, /data-plt-carousel-prev\s+aria-label="Slide left"\s*><svg/, 'previous label and icon');
  assert.match(swipe, /data-plt-carousel-next\s+aria-label="Slide right"\s*><svg/, 'next label and icon');
  assert.equal((swipe.match(/<div class="min-w-0 shrink-0 lg:w-auto w-4\/5 md:w-2\/5"/g) ?? []).length, 5, 'five peek slides');
  assert.match(swipe, /class="d-link lg:hidden">See all<\/a>/, 'mobile header link');
  assert.match(swipe, /<a class="d-btn d-btn-primary" href="\/collections\/all">See all<\/a>/, 'section button');
  assert.equal((swipe.match(/d-card h-full bg-base-200 theme-bordered theme-elevated/g) ?? []).length, 5, 'primary background cards');

  const grid = html['mc-grid'];
  assert.match(grid, /<h2 class="theme-headline-sm m-0">/, 'h2 heading');
  assert.doesNotMatch(grid, /plt-carousel/, 'static grid without carousel');
  assert.match(grid, /<ul class="m-0 grid list-none gap-4 p-0 grid-cols-2 lg:grid-cols-3" role="list">/, 'grid columns');
  assert.equal((grid.match(/<li class="min-w-0"/g) ?? []).length, 3, 'three list items');
  assert.equal((grid.match(/>Learn more<\/a>/g) ?? []).length, 2, 'button without a link not rendered');
  assert.equal((grid.match(/text-center items-center/g) ?? []).length, 3, 'centered columns');
  assert.doesNotMatch(grid, /d-btn-primary/, 'no section button without a label');

  const unnamedBrand = column(1, {title: '', text: '', link_label: '', image: {...image('#fff', ''), alt: ''}, link: '/collections/kiiroo-sex-toys-for-men-strokers'});
  const brandHtml = await render('mc-brand-link', base, [unnamedBrand]);
  assert.match(brandHtml, /aria-label="kiiroo sex toys for men strokers"/, 'image-only brand link has a readable destination name');
  const namedHtml = await render('mc-named-link', base, [column(1, {title: 'Toys &amp; More'})]);
  assert.match(namedHtml, /aria-label="Toys &amp; More"/, 'rich text title is safely escaped for the accessible name');

  for (const [size, cls] of Object.entries(SIZES)) {
    const out = await render(`mc-size-${size}`, {...base, heading_size: size}, [column(1)]);
    assert.match(out, new RegExp(`<h2 class="${cls} m-0">`), `heading_size ${size} → ${cls}`);
  }

  // C80a: Shopify schemes map to the five semantic DS surfaces. C80kb: no color-*/gradient class, no layered Shopify gradient.
  const surfaceCases = [
    ['scheme-1', 'muted'], ['scheme-2', 'base'], ['scheme-3', 'muted'],
    ['scheme-4', 'inverse'], ['scheme-5', 'inverse'],
    ['scheme-ad2f8c43-2813-482e-bb3a-201fafbcf40d', 'accent'],
    ['scheme-95e7720f-18c1-4aad-ba85-bed2b4548b6f', 'info'],
    ['scheme-017ef066-9f36-43bb-9764-26433e015017', 'inverse'],
    ['scheme-1e7e173b-b749-44af-a53f-9042e23e8bdb', 'muted'],
    ['scheme-c7269ae3-b1ed-4d51-be73-28de21787971', 'base'],
    ['scheme-eb90073b-7795-4229-b2f9-489412848175', 'base'],
    ['scheme-72dbd1b9-59d4-47c2-b35f-de7ef472dd48', 'base'],
  ];
  for (const [scheme, surface] of surfaceCases) {
    const out = await render(`mc-surface-${surface}`, {...base, color_scheme: scheme}, [column(1)]);
    assert.match(out, new RegExp(`data-plt-surface=\"${surface}\"`), `${scheme} → ${surface}`);
  }
  const gradientSurface = await render('mc-gradient-surface', {...base, color_scheme: 'scheme-017ef066-9f36-43bb-9764-26433e015017'}, [column(1)]);
  assert.match(gradientSurface, /data-plt-surface="inverse"/, 'gradient scheme still maps to the inverse surface');
  assert.doesNotMatch(gradientSurface, /background-image: var\(--gradient-background\)/, 'C80kb: the wrapper paints no Shopify gradient');
  assert.doesNotMatch(gradientSurface, /color-017ef066|class="[^"]*(?:^|[\s"])gradient(?:[\s"])/, 'C80kb: no color-*/gradient class on the wrapper');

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

      const swipe = await tab.evaluate(() => {
        const host = document.getElementById('shopify-section-mc-swipe');
        const track = host.querySelector('[data-plt-carousel-track]');
        const nav = host.querySelector('[data-plt-carousel-nav]');
        const items = [...track.children].map((el) => el.getBoundingClientRect());
        return {
          display: getComputedStyle(track).display,
          scrolls: track.scrollWidth > track.clientWidth + 1,
          navVisible: nav.getBoundingClientRect().height > 0 && getComputedStyle(nav).display !== 'none',
          tops: items.map((r) => Math.round(r.top)),
          widths: items.map((r) => Math.round(r.width)),
          track: Math.round(track.getBoundingClientRect().width),
        };
      });
      if (width < 1024) {
        assert.ok(swipe.scrolls, `${at}: swipe track does not scroll`);
        assert.ok(swipe.navVisible, `${at}: carousel nav hidden on mobile`);
        assert.ok(swipe.widths[0] < swipe.track * 0.9 && swipe.widths[0] > swipe.track * 0.6, `${at}: peek slide ${swipe.widths[0]} of ${swipe.track}`);
        await tab.click('#shopify-section-mc-swipe [data-plt-carousel-next]');
        await tab.waitForFunction(
          () => {
            const track = document.querySelector('#shopify-section-mc-swipe [data-plt-carousel-track]');
            return Math.abs(track.children[1].getBoundingClientRect().left - track.getBoundingClientRect().left) <= 1;
          },
          null,
          {timeout: 5000},
        );
      } else {
        assert.equal(swipe.display, 'grid', `${at}: swipe is not a grid on desktop`);
        assert.equal(swipe.scrolls, false, `${at}: desktop grid scrolls`);
        assert.equal(swipe.navVisible, false, `${at}: carousel nav visible on desktop`);
        assert.deepEqual(swipe.tops.slice(0, 4).every((t) => t === swipe.tops[0]), true, `${at}: four columns in the first row`);
        assert.ok(swipe.tops[4] > swipe.tops[0], `${at}: fifth column on a new row`);
      }

      const grid = await tab.evaluate(() => {
        const items = [...document.querySelectorAll('#shopify-section-mc-grid ul > li')].map((el) => Math.round(el.getBoundingClientRect().top));
        return items;
      });
      const perRow = grid.filter((t) => t === grid[0]).length;
      assert.equal(perRow, width < 1024 ? 2 : 3, `${at}: static grid columns`);

      const pageOverflow = await tab.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(pageOverflow, false, `${at}: horizontal page overflow`);
      assert.deepEqual(errors, [], `${at}: page errors`);
      await tab.close();
    }
  } finally {
    await browser.close();
  }
}
