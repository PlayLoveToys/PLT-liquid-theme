// WP-05 (C31c): sections/related-products.liquid on the DS ProductGrid without the Dawn card and price sheets.
//
// Renders the real related-products section (schema stripped) with the settings of the three product templates
// that use it (product: 4 desktop / 1 mobile; lingerie: 5 / 1 with vendor; promocional: 4 / 1, square images),
// the schema defaults (4 / 2) with a sale price and a long title, and the first paint before the recommendations
// load (no list). The sheets the section keeps (section-related-products.css) and the header's
// component-price.css (predictive search) are added unlayered; base.css sits in the legacy layer as in
// layout/theme.liquid. Checks, at 375, 768 and 1440 px: the section loads neither Dawn card nor price sheet; the
// <product-recommendations> contract (data-url with the limit, data-section-id, data-product-id) is unchanged;
// the recommendations are a `plt-product-grid` list without bullets or Dawn grid hooks, the column cap follows
// the settings at 750 px, every card fills its cell, the sale price stays visible and nothing overflows.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'related-products-product-grid';
const money = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;

const photo = (fill, label) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="${fill}"/><text x="300" y="320" font-size="60" text-anchor="middle">${label}</text></svg>`,
  )}`;
const media = (alt) => ({alt, src: photo('#e8e2d9', 'photo'), width: 600, height: 600});

const variant = (overrides = {}) => ({
  id: 7001,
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
  id: 5000 + i,
  title: `Related toy ${i}`,
  url: `/products/related-toy-${i}`,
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

const PRODUCTS = Array.from({length: 6}, (_, i) => {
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

const baseSettings = {
  heading: 'You may also like',
  heading_size: 'h1',
  products_to_show: 4,
  columns_desktop: 4,
  columns_mobile: '2',
  color_scheme: 'scheme-1',
  image_ratio: 'adapt',
  image_shape: 'default',
  show_secondary_image: false,
  show_vendor: false,
  show_rating: false,
  padding_top: 36,
  padding_bottom: 36,
};

// id → [title, settings (templates/*.json), recommended products, caps below / from 750 px]
const SECTIONS = {
  'rp-product': [
    'templates/product.json: 4 desktop / 1 mobile',
    {heading_size: 'h2', products_to_show: 4, columns_desktop: 4, columns_mobile: '1'},
    PRODUCTS.slice(0, 4),
    ['1', '4'],
  ],
  'rp-lingerie': [
    'templates/product.lingerie-product.json: 5 desktop / 1 mobile, vendor',
    {heading: 'Related Products', products_to_show: 5, columns_desktop: 5, columns_mobile: '1', show_vendor: true, padding_top: 20, padding_bottom: 20},
    PRODUCTS.slice(0, 5),
    ['1', '5'],
  ],
  'rp-promocional': [
    'templates/product.promocional-product.json: 4 desktop / 1 mobile, square images',
    {heading: 'Related Products', products_to_show: 4, columns_desktop: 4, columns_mobile: '1', image_ratio: 'square', show_vendor: true},
    PRODUCTS.slice(0, 4),
    ['1', '4'],
  ],
  'rp-defaults': [
    'Schema defaults: 4 desktop / 2 mobile, sale price and long title',
    {},
    PRODUCTS.slice(0, 4),
    ['2', '4'],
  ],
};

// layout/theme.liquid sizes the root like Dawn (62.5% × body scale 1.1 × breakpoint scale, schema defaults),
// and the DS card minimum is in rem, so the column count depends on it. The page width and paddings come from
// base.css (.page-width).
const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --font-scale-widescreen: 1.2; --font-scale-fullhd: 1.3; --page-width: 160rem; }
  html { font-size: calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%); } }
  @media screen and (min-width: 1024px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%); } }
  @media screen and (min-width: 1216px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-widescreen) * 62.5%); } }
  @media screen and (min-width: 1408px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-fullhd) * 62.5%); } }
</style>`;

// Kept by the section, plus the header's component-price.css (predictive search enabled).
const DAWN_SHEETS = ['section-related-products.css', 'component-price.css'];
const DAWN_GRID_HOOKS = /class="[^"]*(?<![\w-])(?:grid|product-grid|grid__item|grid--[\w-]+)(?=[\s"])/;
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
  const source = fs.readFileSync(path.join(root, 'sections/related-products.liquid'), 'utf8');
  assert.match(source, /class="plt-product-grid list-none m-0 p-0"/);
  assert.match(source, /render 'card-product'/);
  const liquid = source
    .replace(/\{% schema %\}[\s\S]*/, '')
    .replace(/\{%-?\s*style\s*-?%\}/g, '<style>')
    .replace(/\{%-?\s*endstyle\s*-?%\}/g, '</style>');

  const render = (id, sectionSettings, products) =>
    engine.parseAndRender(liquid, {
      section: {id, settings: {...baseSettings, ...sectionSettings}},
      product: {id: 9001},
      routes: {product_recommendations_url: '/recommendations/products'},
      recommendations: products
        ? {performed: true, products_count: products.length, products}
        : {performed: false, products_count: 0, products: []},
      settings: {card_style: 'standard', animations_reveal_on_scroll: false, currency_code_enabled: false},
    });

  const html = {};
  for (const [id, [, settings, products, caps]] of Object.entries(SECTIONS)) {
    const out = await render(id, settings, products);
    const limit = settings.products_to_show ?? baseSettings.products_to_show;
    assert.doesNotMatch(out, DAWN_CARD_SHEETS, `${id}: Dawn card/price sheet loaded`);
    assert.match(out, /section-related-products\.css/, `${id}: section sheet`);
    assert.match(
      out,
      new RegExp(
        `<product-recommendations\\s+class="related-products page-width[^"]*"\\s+data-url="/recommendations/products\\?limit=${limit}"\\s+data-section-id="${id}"\\s+data-product-id="9001"`,
      ),
      `${id}: product-recommendations contract`,
    );
    assert.match(out, /<ul\s+class="plt-product-grid list-none m-0 p-0"\s+role="list"/, `${id}: no ProductGrid`);
    assert.doesNotMatch(out, DAWN_GRID_HOOKS, `${id}: Dawn grid hook`);
    assert.doesNotMatch(out, /list-style:\s*none/, `${id}: local list reset`);
    assert.match(
      out,
      new RegExp(`--plt-product-grid-columns: ${caps[0]};[\\s\\S]*min-width: 750px[\\s\\S]*--plt-product-grid-columns: ${caps[1]};`),
      `${id}: column caps`,
    );
    assert.equal((out.match(/<li\b/g) ?? []).length, products.length, `${id}: cells`);
    assert.match(out, /class="plt-product-card/, `${id}: ProductCard`);
    html[id] = out;
  }

  // First paint: the section renders the empty custom element that global.js ProductRecommendations fills.
  const pending = await render('rp-pending', {}, null);
  assert.match(pending, /<product-recommendations[^>]*data-section-id="rp-pending"[^>]*data-product-id="9001"/, 'pending: element');
  assert.doesNotMatch(pending, /<ul|<h2/, 'pending: list or heading before the recommendations load');
  assert.doesNotMatch(pending, DAWN_CARD_SHEETS, 'pending: Dawn card/price sheet loaded');

  const dawn = DAWN_SHEETS.map(
    (file) => `<style data-source="${file}">${fs.readFileSync(path.join(root, 'assets', file), 'utf8')}</style>`,
  ).join('\n');

  // "tag": "section" → Shopify wraps the output in <section id="shopify-section-<id>">.
  const section = (id, title, body) =>
    `<div class="case"><h3>${title}</h3><section id="shopify-section-${id}" class="shopify-section section">${body}</section></div>`;

  return `${DAWN_ROOT}${dawn}
    ${Object.entries(SECTIONS)
      .map(([id, [title]]) => section(id, title, html[id]))
      .join('\n')}`;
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

      for (const [id, [, , products, caps]] of Object.entries(SECTIONS)) {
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
          const style = getComputedStyle(grid);
          return {
            host: getComputedStyle(host.querySelector('product-recommendations')).display,
            display: style.display,
            listStyle: style.listStyleType,
            margin: style.margin,
            padding: style.padding,
            cap: style.getPropertyValue('--plt-product-grid-columns').trim(),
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

        const cap = width < 750 ? caps[0] : caps[1];
        assert.equal(result.host, 'block', `${at} ${id}: product-recommendations display`);
        assert.equal(result.display, 'grid', `${at} ${id}: grid display`);
        assert.equal(result.listStyle, 'none', `${at} ${id}: list bullets`);
        assert.equal(result.margin, '0px', `${at} ${id}: list margin`);
        assert.equal(result.padding, '0px', `${at} ${id}: list padding`);
        assert.equal(result.cap, cap, `${at} ${id}: column cap`);
        assert.ok(result.columns >= 1 && result.columns <= Number(cap), `${at} ${id}: ${result.columns} columns over cap ${cap}`);
        assert.equal(result.cells, products.length, `${at} ${id}: cells`);
        assert.equal(result.overflow, false, `${at} ${id}: grid overflows the viewport`);
        for (const [i, cell] of result.fill.entries()) {
          assert.ok(cell.card > 0, `${at} ${id}: cell ${i + 1} without a product card`);
          assert.ok(Math.abs(cell.card - cell.li) <= 1, `${at} ${id}: card ${i + 1} is ${cell.card}px in a ${cell.li}px cell`);
        }
        if (width < 750) assert.equal(result.columns, Number(caps[0]), `${at} ${id}: mobile columns`);
        if (width === 1440) assert.equal(result.columns, Number(caps[1]), `${at} ${id}: desktop columns`);
        if (id === 'rp-defaults') {
          assert.ok(result.sale?.visible, `${at} ${id}: sale price hidden`);
          assert.match(result.sale.text, /\$19\.99/, `${at} ${id}: sale price text`);
        }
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
