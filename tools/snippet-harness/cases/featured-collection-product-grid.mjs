// WP-05 (C31b + C33a): sections/featured-collection.liquid without a slider on the DS ProductGrid; with a slider
// (swipe_on_mobile / enable_desktop_slider) on the DS Carousel plt-carousel--grid-lg (C33a, 2026-12-20).
//
// Renders the real featured-collection section (schema stripped) six times: the 404 / list-collections
// configuration (5 desktop / 1 mobile, 10 of 12 products, view all); the defaults (4 desktop / 2 mobile) with a
// sale price and a long title; the editor placeholder (no collection, 3 desktop columns); a mobile + desktop
// slider (index / cart / page, DS Carousel); and the bulk quick add (markup only). The Dawn sheets the section keeps
// (template-collection.css) and component-price.css (another section of the page may load it) are
// added unlayered, base.css sits in the legacy layer as in layout/theme.liquid. Checks, at 375, 768 and 1440 px:
// the section loads the Dawn card and price sheets only for the bulk quick add; without a slider the products
// are a `plt-product-grid` list without Dawn grid hooks, the column cap follows the settings at the Dawn
// breakpoint (mobile count below 990 px, desktop count from 990 px; 2 on mobile for the placeholder), the cards
// of a row share the row height and the sale price stays visible; the slider is the DS Carousel
// (plt-carousel--grid-lg, data-plt-carousel) with one scrolling track below 64rem and a grid from 64rem; nothing
// overflows the viewport.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'featured-collection-product-grid';
const money = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;

const photo = (fill, label) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="${fill}"/><text x="300" y="320" font-size="60" text-anchor="middle">${label}</text></svg>`,
  )}`;
const media = (alt) => ({alt, src: photo('#e8e2d9', 'photo'), width: 600, height: 600});

const variant = (overrides = {}) => ({
  id: 6001,
  price: 2499,
  compare_at_price: null,
  available: true,
  unit_price: null,
  unit_price_measurement: null,
  quantity_rule: {min: 1, max: null, increment: 1},
  quantity_price_breaks: [],
  ...overrides,
});

const product = (i, overrides = {}) => ({
  id: 4000 + i,
  title: `Featured toy ${i}`,
  url: `/products/featured-toy-${i}`,
  vendor: 'Play Love Toys',
  type: 'Vibrators',
  available: true,
  price: 2499,
  price_min: 2499,
  price_max: 2499,
  compare_at_price: null,
  price_varies: false,
  compare_at_price_varies: false,
  'quantity_price_breaks_configured?': false,
  variants_count: 1,
  featured_media: media(`Toy ${i}`),
  media: [media(`Toy ${i}`)],
  selected_or_first_available_variant: variant(),
  metafields: {reviews: {rating: {value: null}, rating_count: 0}},
  ...overrides,
});

const PRODUCTS = Array.from({length: 12}, (_, i) => {
  if (i === 1) {
    return product(2, {
      title: 'On-sale toy',
      price: 1999,
      price_min: 1999,
      price_max: 1999,
      compare_at_price: 2999,
      selected_or_first_available_variant: variant({price: 1999, compare_at_price: 2999}),
    });
  }
  if (i === 2) {
    return product(3, {title: 'A toy with a very long product title that wraps over several lines in a narrow card'});
  }
  return product(i + 1);
});

const collection = (count) => ({
  title: 'Best sellers',
  url: '/collections/best-sellers',
  description: '',
  all_products_count: count,
  products: PRODUCTS.slice(0, count),
});

const baseSettings = {
  title: 'Best sellers',
  heading_size: 'h1',
  description: '',
  show_description: false,
  description_style: 'body',
  products_to_show: 4,
  columns_desktop: 4,
  columns_tablet: '4',
  columns_mobile: '2',
  enable_desktop_slider: false,
  swipe_on_mobile: false,
  full_width: false,
  show_view_all: true,
  view_all_style: 'solid',
  image_ratio: 'adapt',
  image_shape: 'default',
  show_secondary_image: false,
  show_vendor: true,
  show_rating: false,
  quick_add: 'none',
  color_scheme: 'scheme-1',
  padding_top: 36,
  padding_bottom: 36,
};

// id → [title, settings, collection, expected caps below / from 990 px, expected cells]
const SECTIONS = {
  'fc-404': [
    '404 / list-collections: 5 desktop / 1 mobile, 10 of 12 products, view all',
    {products_to_show: 10, columns_desktop: 5, columns_mobile: '1'},
    collection(12),
    ['1', '5'],
    10,
  ],
  'fc-defaults': [
    'Defaults: 4 desktop / 2 mobile, sale price and long title',
    {products_to_show: 6, columns_desktop: 4, columns_mobile: '2'},
    collection(6),
    ['2', '4'],
    6,
  ],
  'fc-placeholder': [
    'Editor placeholder: no collection, 3 desktop columns',
    {columns_desktop: 3, columns_mobile: '1'},
    null,
    ['2', '3'],
    3,
  ],
};
const SLIDER = [
  'fc-slider',
  'Mobile + desktop slider (DS Carousel plt-carousel--grid-lg since C33a)',
  {products_to_show: 8, columns_desktop: 4, columns_mobile: '1', swipe_on_mobile: true, enable_desktop_slider: true},
  collection(8),
];

// layout/theme.liquid sizes the root like Dawn (62.5% × body scale 1.1 × breakpoint scale, schema defaults),
// and the DS card minimum is in rem, so the column count depends on it. The page width and the Dawn grid spacing
// (config/settings_data.json) size the Dawn slider slides.
const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --font-scale-widescreen: 1.2; --font-scale-fullhd: 1.3; --page-width: 160rem;
    --grid-desktop-vertical-spacing: 24px; --grid-desktop-horizontal-spacing: 40px; --grid-mobile-vertical-spacing: 12px; --grid-mobile-horizontal-spacing: 20px; }
  html { font-size: calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%); } }
  @media screen and (min-width: 1024px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%); } }
  @media screen and (min-width: 1216px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-widescreen) * 62.5%); } }
  @media screen and (min-width: 1408px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-fullhd) * 62.5%); } }
</style>`;

// Kept by the section, plus component-price.css, which another section of the page may load.
const DAWN_SHEETS = ['template-collection.css', 'component-price.css'];
const DAWN_GRID_HOOKS = /class="[^"]*(?<![\w-])(?:grid|product-grid|grid__item|grid--[\w-]+|slider|slider__slide)(?=[\s"])/;
const DAWN_CARD_SHEETS = /component-(?:card|price)\.css/;

export default async ({engine}) => {
  engine.registerFilter('money', money);
  engine.registerFilter('money_with_currency', (cents) => `${money(cents)} USD`);
  engine.registerFilter('image_url', (source) => {
    if (!source) return '';
    if (typeof source === 'string') return source;
    return source.src || source.url || '';
  });
  engine.registerFilter('image_tag', (url, ...rest) => {
    const opts = Object.fromEntries(rest.filter(Array.isArray));
    return `<img src="${url}" alt="${opts.alt ?? ''}" loading="${opts.loading ?? 'lazy'}">`;
  });
  engine.registerFilter(
    'placeholder_svg_tag',
    (name, cls) => `<svg class="${cls ?? ''}" data-placeholder="${name}" viewBox="0 0 525 525" xmlns="http://www.w3.org/2000/svg"><rect width="525" height="525" fill="#ddd"/></svg>`,
  );
  engine.registerFilter('inline_asset_content', () => '');
  engine.registerFilter('stylesheet_tag', (url) => `<link rel="stylesheet" href="${url}">`);
  engine.registerFilter('escape', (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;'),
  );

  const root = process.cwd();
  const source = fs.readFileSync(path.join(root, 'sections/featured-collection.liquid'), 'utf8');
  assert.match(source, /class="plt-product-grid[^"]*"/);
  assert.match(source, /render 'card-product'/);
  // Shopify Liquid keeps a backslash inside a string literal (liquidjs drops it), so `w-4\/5` reaches the page as a
  // class no Tailwind rule matches: the mobile slides lost their width (2026-12-20 regression).
  assert.doesNotMatch(source, /'[^'\n]*\\\/[^'\n]*'/, 'featured-collection: backslash-escaped slash in a Liquid string');
  const liquid = source
    .replace(/\{% schema %\}[\s\S]*/, '')
    .replace(/\{%-?\s*style\s*-?%\}/g, '<style>')
    .replace(/\{%-?\s*endstyle\s*-?%\}/g, '</style>');

  const render = (id, sectionSettings, sectionCollection) =>
    engine.parseAndRender(liquid, {
      section: {id, settings: {...baseSettings, ...sectionSettings, collection: sectionCollection}},
      settings: {
        page_width: 1600,
        card_style: 'standard',
        animations_reveal_on_scroll: false,
        currency_code_enabled: false,
      },
    });

  const html = {};
  for (const [id, [, settings, sectionCollection, caps, cells]] of Object.entries(SECTIONS)) {
    const out = await render(id, settings, sectionCollection);
    assert.doesNotMatch(out, DAWN_CARD_SHEETS, `${id}: Dawn card/price sheet loaded`);
    assert.match(out, /<ul\s+id="Slider-[\w-]+"\s+class="plt-product-grid list-none m-0 p-0"/, `${id}: no ProductGrid`);
    assert.doesNotMatch(out, DAWN_GRID_HOOKS, `${id}: Dawn grid or slider hook`);
    assert.doesNotMatch(out, /slider-buttons/, `${id}: slider buttons without a slider`);
    assert.match(
      out,
      new RegExp(`--plt-product-grid-columns: ${caps[0]};[\\s\\S]*min-width: 990px[\\s\\S]*--plt-product-grid-columns: ${caps[1]};`),
      `${id}: column caps`,
    );
    assert.equal((out.match(/<li\b/g) ?? []).length, cells, `${id}: cells`);
    html[id] = out;
  }
  assert.match(html['fc-404'], /href="\/collections\/best-sellers"[^>]*d-btn d-btn-primary/, 'fc-404: view all');
  assert.doesNotMatch(html['fc-defaults'], /collection__view-all/, 'fc-defaults: view all without more products');

  // Slider: DS Carousel (C33a), without the Dawn card and price sheets.
  const [sliderId, sliderTitle, sliderSettings, sliderCollection] = SLIDER;
  html[sliderId] = await render(sliderId, sliderSettings, sliderCollection);
  assert.doesNotMatch(html[sliderId], DAWN_CARD_SHEETS, 'slider: Dawn card/price sheet loaded');
  assert.doesNotMatch(html[sliderId], /<slider-component|slider-buttons|slider-counter/, 'slider: no Dawn SliderComponent');
  assert.doesNotMatch(html[sliderId], /component-slider\.css/, 'slider: no component-slider.css');
  assert.match(html[sliderId], /<section\s+class="plt-carousel plt-carousel--grid-lg"\s+style="--plt-carousel-columns: 4;"\s+data-plt-carousel\s*>/, 'slider: DS grid-lg carousel');
  assert.equal((html[sliderId].match(/<li id="Slide-fc-slider-\d+" class="[^"]*">/g) ?? []).length, 8, 'slider: 8 slides');
  assert.match(html[sliderId], /data-plt-carousel-prev/, 'slider: prev button');
  assert.match(html[sliderId], /data-plt-carousel-next/, 'slider: next button');
  assert.doesNotMatch(html[sliderId], /class="plt-product-grid/, 'slider: ProductGrid inside the carousel');

  // Bulk quick add keeps the Dawn card and price sheets (volume pricing popover and modal price, C32).
  const bulk = await render('fc-bulk', {quick_add: 'bulk'}, collection(4));
  assert.match(bulk, /component-card\.css[\s\S]*component-price\.css/, 'bulk: Dawn card/price sheets for the quick add');
  assert.match(bulk, /class="plt-product-grid list-none m-0 p-0"/, 'bulk: ProductGrid');
  assert.match(bulk, /quick-add\.css[\s\S]*quick-add-bulk\.js/, 'bulk: Dawn quick add sheet and script');
  assert.doesNotMatch(bulk, /plt-quick-view-bridge\.js/);

  // Standard quick add (C32): DS Quick View bridge, no Dawn quick add sheet/script, no Dawn card/price sheets.
  const standard = await render('fc-standard', {quick_add: 'standard'}, collection(4));
  assert.doesNotMatch(standard, DAWN_CARD_SHEETS, 'standard: Dawn card/price sheet loaded');
  assert.doesNotMatch(standard, /quick-add\.(?:css|js)|quick-add-bulk\.js|component-volume-pricing\.css|quick-order-list\.css|quantity-popover\.css/);
  assert.match(standard, /<script src="[^"]*product-form\.js" defer="defer"><\/script>/);
  assert.match(standard, /<script src="[^"]*plt-quick-view-bridge\.js" defer="defer"><\/script>/);
  assert.doesNotMatch(standard, /modal-opener|quick-add-modal|quick-add__submit|button--secondary/);

  const dawn = DAWN_SHEETS.map(
    (file) => `<style data-source="${file}">${fs.readFileSync(path.join(root, 'assets', file), 'utf8')}</style>`,
  ).join('\n');

  // "tag": "section" → Shopify wraps the output in <section id="shopify-section-<id>">.
  const section = (id, title, body) =>
    `<div class="case"><h3>${title}</h3><section id="shopify-section-${id}" class="shopify-section section">${body}</section></div>`;

  return `${DAWN_ROOT}${dawn}
    ${Object.entries(SECTIONS)
      .map(([id, [title]]) => section(id, title, html[id]))
      .join('\n')}
    ${section(sliderId, sliderTitle, html[sliderId])}`;
};

export async function verify({root}) {
  const out = fs.readFileSync(harnessOutPath(root, CASE), 'utf8');
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 768, 1440]) {
      const tab = await browser.newPage({viewport: {width, height: 900}, reducedMotion: 'reduce'});
      const errors = [];
      tab.on('pageerror', (error) => errors.push(error.message));
      await tab.setContent(out, {waitUntil: 'load'});
      const at = `${width}px`;

      for (const [id, [, , , caps, cells]] of Object.entries(SECTIONS)) {
        const result = await tab.evaluate((sectionId) => {
          const host = document.getElementById(`shopify-section-${sectionId}`);
          const grid = host.querySelector('ul.plt-product-grid');
          const items = [...grid.children];
          const rows = new Map();
          for (const li of items) {
            const key = Math.round(li.getBoundingClientRect().top);
            if (!rows.has(key)) rows.set(key, []);
            rows.get(key).push(li);
          }
          const fill = items.map((li) => {
            const card = li.querySelector('.plt-product-card');
            return {li: li.getBoundingClientRect().height, card: card ? card.getBoundingClientRect().height : 0};
          });
          const salePrice = [...grid.querySelectorAll('.plt-product-card')]
            .find((c) => c.textContent.includes('On-sale toy'))
            ?.querySelector('.plt-product-card__price');
          const saleBox = salePrice?.getBoundingClientRect();
          const gridBox = grid.getBoundingClientRect();
          return {
            display: getComputedStyle(grid).display,
            listStyle: getComputedStyle(grid).listStyleType,
            cap: getComputedStyle(grid).getPropertyValue('--plt-product-grid-columns').trim(),
            columns: [...rows.values()][0].length,
            cells: items.length,
            fill,
            sale: salePrice
              ? {
                  text: salePrice.textContent.replace(/\s+/g, ' ').trim(),
                  visible: saleBox.width > 0 && saleBox.height > 0 && getComputedStyle(salePrice).visibility !== 'hidden',
                }
              : null,
            overflow: gridBox.right > document.documentElement.clientWidth + 1 || gridBox.left < -1,
          };
        }, id);

        const cap = width < 990 ? caps[0] : caps[1];
        assert.equal(result.display, 'grid', `${at} ${id}: grid display`);
        assert.equal(result.listStyle, 'none', `${at} ${id}: list bullets`);
        assert.equal(result.cap, cap, `${at} ${id}: column cap`);
        assert.ok(result.columns >= 1 && result.columns <= Number(cap), `${at} ${id}: ${result.columns} columns over cap ${cap}`);
        assert.equal(result.cells, cells, `${at} ${id}: cells`);
        assert.equal(result.overflow, false, `${at} ${id}: grid overflows the viewport`);
        for (const [i, cell] of result.fill.entries()) {
          assert.ok(cell.card > 0, `${at} ${id}: cell ${i + 1} without a product card`);
          assert.ok(Math.abs(cell.card - cell.li) <= 1, `${at} ${id}: card ${i + 1} is ${cell.card}px in a ${cell.li}px cell`);
        }
        if (id === 'fc-defaults') {
          assert.ok(result.sale?.visible, `${at} ${id}: sale price hidden`);
          assert.match(result.sale.text, /\$19\.99/, `${at} ${id}: sale price text`);
          // The default caps fit: 2 columns on phones and tablets, 4 on desktop.
          assert.equal(result.columns, width < 990 ? 2 : 4, `${at} ${id}: columns`);
        }
        if (id === 'fc-404') assert.equal(result.columns === 1, width < 990, `${at} ${id}: one column below 990px only`);
        if (id === 'fc-placeholder') assert.equal(result.columns, width < 990 ? 2 : 3, `${at} ${id}: columns`);
      }

      // The slider is a DS Carousel (C33a): below 64rem a scrolling track, from 64rem a grid.
      const slider = await tab.evaluate(() => {
        const host = document.getElementById('shopify-section-fc-slider');
        const carousel = host.querySelector('.plt-carousel--grid-lg');
        const track = host.querySelector('[data-plt-carousel-track]');
        const nav = host.querySelector('[data-plt-carousel-nav]');
        const slides = [...track.children];
        const tops = slides.map((li) => Math.round(li.getBoundingClientRect().top));
        const cols = new Set(slides.map((li) => Math.round(li.getBoundingClientRect().left))).size;
        return {
          carousel: !!carousel,
          trackDisplay: getComputedStyle(track).display,
          rows: new Set(tops).size,
          cols,
          scrolls: track.scrollWidth > track.clientWidth + 1,
          navVisible: nav && getComputedStyle(nav).display !== 'none',
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        };
      });
      assert.ok(slider.carousel, `${at} slider: no plt-carousel--grid-lg`);
      if (width < 1024) {
        assert.ok(slider.navVisible, `${at} slider: nav hidden below 64rem`);
        assert.equal(slider.rows, 1, `${at} slider: carousel wraps rows`);
        assert.ok(slider.scrolls, `${at} slider: track does not scroll below 64rem`);
      } else {
        assert.ok(slider.cols > 1, `${at} slider: grid-lg not in grid mode from 64rem (cols=${slider.cols})`);
      }
      assert.equal(slider.overflow, false, `${at} slider: horizontal overflow`);

      const pageOverflow = await tab.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(pageOverflow, false, `${at}: horizontal page overflow`);
      assert.deepEqual(errors, [], `${at}: page errors`);
      await tab.close();
    }
  } finally {
    await browser.close();
  }
}
