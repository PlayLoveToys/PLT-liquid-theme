// WP-05 (C31a): sections/main-search.liquid results on the DS ProductGrid.
// WP-05 (C34): and its search form on <plt-predictive-search> (same element and bridge as the header, C21): no Dawn
// search sheet/script or search-form / predictive-search elements; `options[prefix]=last` still reaches the GET.
//
// Renders the real main-search section (schema stripped) three times: default columns (4 desktop / 2 mobile)
// with products, an article and a page; 6 desktop / 1 mobile without filters or sorting; and a search
// without results. The Dawn sheets
// the search page still loads are added unlayered (template-collection.css, component-facets.css). Checks, at
// 375, 768 and 1440 px: the section no longer loads the Dawn card, price and search sheets; the results are a `plt-product-grid` list without Dawn grid hooks; the column cap follows the
// section settings at the Dawn breakpoint (mobile count below 990 px, desktop count from 990 px); the cards
// of a row share the row height (no component-card.css); the sale price stays visible; article and page
// results are DS editorial cards in the same grid; nothing overflows the viewport.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';

const CASE = 'main-search-results';
const SUGGEST_URL = 'https://harness.test/search/suggest';
const money = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;

const photo = (fill, label) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="${fill}"/><text x="300" y="320" font-size="60" text-anchor="middle">${label}</text></svg>`,
  )}`;
const media = (alt, fill = '#e8e2d9', label = 'photo') => ({alt, src: photo(fill, label), width: 600, height: 600});

const variant = (overrides = {}) => ({
  id: 5001,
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
  object_type: 'product',
  id: 2000 + i,
  title: `Search result toy ${i}`,
  url: `/products/search-result-${i}`,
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

const article = {
  object_type: 'article',
  id: 42,
  title: 'How we pick materials for intimate toys',
  url: '/blogs/news/how-we-pick-materials',
  author: 'Play Love Toys',
  published_at: '2026-11-12',
  excerpt: '<p>Body-safe materials.</p>',
  content: '',
  comments_count: 0,
  blog: {title: 'News', url: '/blogs/news'},
  image: null,
};

const page = {object_type: 'page', id: 77, title: 'Shipping and returns', url: '/pages/shipping'};

const RESULTS = [
  product(1),
  product(2, {
    title: 'On-sale toy',
    price: 1999,
    price_min: 1999,
    price_max: 1999,
    compare_at_price: 2999,
    selected_or_first_available_variant: variant({price: 1999, compare_at_price: 2999}),
  }),
  product(3, {
    title: 'A toy with a very long product title that wraps over several lines in a narrow card',
  }),
  product(4),
  article,
  page,
  product(5),
  product(6),
];

const SECTIONS = {
  defaults: {columns_desktop: 4, columns_mobile: '2'},
  // Without filtering and sorting the section prints the result count itself.
  wide: {columns_desktop: 6, columns_mobile: '1', enable_filtering: false, enable_sorting: false},
};

// layout/theme.liquid sizes the root like Dawn (62.5% × body scale 1.1 × breakpoint scale, schema defaults),
// and the DS card minimum is in rem, so the column count depends on it.
const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --font-scale-widescreen: 1.2; --font-scale-fullhd: 1.3; }
  html { font-size: calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%); } }
  @media screen and (min-width: 1024px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%); } }
  @media screen and (min-width: 1216px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-widescreen) * 62.5%); } }
  @media screen and (min-width: 1408px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-fullhd) * 62.5%); } }
</style>`;

// Dawn sheets the section keeps (the search form and the card price no longer need one).
const DAWN_SHEETS = ['template-collection.css', 'component-facets.css'];
const DAWN_GRID_HOOKS = /class="[^"]*(?<![\w-])(?:grid|product-grid|grid__item|grid--[\w-]+)(?=[\s"])/;

const baseSettings = {
  image_ratio: 'adapt',
  image_shape: 'default',
  show_secondary_image: false,
  show_vendor: true,
  show_rating: false,
  enable_filtering: true,
  filter_type: 'horizontal',
  enable_sorting: true,
  article_show_date: true,
  article_show_author: false,
  padding_top: 36,
  padding_bottom: 36,
};

export default async ({engine}) => {
  const locale = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'locales', 'en.default.json'), 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, ''),
  );
  // Shopify pluralization: a `count` argument picks `one` / `other`.
  engine.registerFilter('t', (key, ...rest) => {
    const args = Object.fromEntries(rest.filter(Array.isArray));
    let value = key.split('.').reduce((node, part) => node?.[part], locale) ?? key;
    if (value && typeof value === 'object') value = Number(args.count) === 1 ? value.one : value.other;
    return String(value).replace(/{{\s*(\w+)\s*}}/g, (_, arg) => args[arg] ?? '');
  });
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
  engine.registerFilter('date', () => 'November 12, 2026');
  engine.registerFilter('truncate', (value, length = 50) => {
    const text = String(value ?? '');
    return text.length > length ? `${text.slice(0, length)}…` : text;
  });
  engine.registerFilter('truncatewords', (value) => String(value ?? ''));
  engine.registerFilter('strip_html', (value) => String(value ?? '').replace(/<[^>]+>/g, ' ').trim());

  const root = process.cwd();
  const source = fs.readFileSync(path.join(root, 'sections/main-search.liquid'), 'utf8');
  assert.doesNotMatch(source, /component-(?:card|price|search)\.css/, 'main-search must not load the Dawn card/price/search sheets');
  assert.doesNotMatch(source, /main-search\.js|<(?:main|predictive)-search/, 'main-search must not use the Dawn search elements');

  // R33: the C34 orphans stay retired — five Dawn search assets plus the predictive-search section (the `plt-`
  // lookbehind keeps plt-predictive-search.* references valid).
  for (const asset of ['component-search.css', 'main-search.js', 'search-form.js', 'predictive-search.js', 'component-predictive-search.css']) {
    assertRetiredAsset(root, asset);
  }
  const retiredSection = 'predictive-search.liquid';
  assert.equal(fs.existsSync(path.join(root, 'sections', retiredSection)), false, `sections/${retiredSection} must stay deleted`);
  const retiredSectionRef = new RegExp(`(?<!plt-)${retiredSection.replaceAll('.', '\\.')}`);
  for (const dir of ['assets', 'blocks', 'config', 'layout', 'sections', 'snippets', 'templates']) {
    for (const entry of fs.readdirSync(path.join(root, dir), {recursive: true, withFileTypes: true})) {
      if (!entry.isFile() || !/\.(?:liquid|json|js|css)$/.test(entry.name)) continue;
      const file = path.join(entry.parentPath ?? entry.path, entry.name);
      assert.ok(!retiredSectionRef.test(fs.readFileSync(file, 'utf8')), `${path.relative(root, file)} still references ${retiredSection}`);
    }
  }
  const deferSnippet = fs.readFileSync(path.join(root, 'snippets', '_global-scripts-defer.liquid'), 'utf8');
  assert.ok(!deferSnippet.includes('search-form.js'), '_global-scripts-defer must not load search-form.js');
  assert.match(source, /<ul class="plt-product-grid[^"]*" role="list">/);
  assert.match(source, /render 'card-product'/);
  const liquid = source
    .replace(/\{% schema %\}[\s\S]*/, '')
    .replace(/\{%-?\s*style\s*-?%\}/g, '<style>')
    .replace(/\{%-?\s*endstyle\s*-?%\}/g, '</style>');

  const render = (id, sectionSettings, search, predictive = true) =>
    engine.parseAndRender(liquid, {
      section: {id, settings: {...baseSettings, ...sectionSettings}},
      settings: {predictive_search_enabled: predictive, animations_reveal_on_scroll: true, currency_code_enabled: false},
      routes: {search_url: '/search', predictive_search_url: SUGGEST_URL},
      search,
    });

  const withResults = (results) => ({
    performed: true,
    terms: 'toy',
    results,
    results_count: results.length,
    filters: [],
    sort_by: 'relevance',
    default_sort_by: 'relevance',
    sort_options: [],
  });

  const html = {
    defaults: await render('search-defaults', SECTIONS.defaults, withResults(RESULTS)),
    wide: await render('search-wide', SECTIONS.wide, withResults(RESULTS)),
    empty: await render('search-empty', SECTIONS.defaults, {...withResults([]), terms: 'zzz'}),
    // Predictive search off: the same element without the bridge hooks; terms are escaped into the field.
    off: await render('search-off', SECTIONS.defaults, {...withResults(RESULTS), terms: 'lace & "silk"'}, false),
  };
  for (const [id, out] of Object.entries(html)) {
    assert.doesNotMatch(out, DAWN_GRID_HOOKS, `${id}: Dawn grid hook in the results`);
    assert.doesNotMatch(out, /component-(?:card|price|search)\.css/, `${id}: Dawn card/price/search sheet loaded`);
    // C34: the form is the DS element (Search Field inside), with none of the Dawn search markup.
    assert.doesNotMatch(out, /<(?:main|predictive)-search|<search-form|name="options\[prefix\]"/, `${id}: Dawn search element`);
    assert.doesNotMatch(
      out,
      /class="[^"]*(?<![\w-])(?:field|field__[\w-]+|search|search__[\w-]+|reset__button|predictive-search[\w-]*|loading-spinner)(?=[\s"])/,
      `${id}: Dawn search class`,
    );
    assert.match(out, /<plt-predictive-search\s+id="Search-In-Template"\s+action="\/search"\s+name="q"/, `${id}: element`);
    assert.match(out, /<form data-plt-fallback class="plt-search-field"[^>]*role="search">/, `${id}: fallback Search Field`);
    assert.match(out, /<div\s+class="template-search__search"\s+data-search-prefix="last"/, `${id}: prefix hook`);
  }
  for (const id of ['defaults', 'wide', 'empty']) {
    assert.match(html[id], /data-plt-predictive-search-bridge\s+data-search-url="https:\/\/harness\.test\/search\/suggest"\s+data-section-id="plt-predictive-search-results"/, `${id}: bridge hooks`);
  }
  assert.doesNotMatch(html.off, /data-plt-predictive-search-bridge|data-search-url/, 'off: bridge hooks');
  assert.match(html.defaults, /<input class="d-input" type="search" name="q" value="toy"[^>]*aria-label="Search"/);
  assert.match(html.off, /value="lace &amp; &(?:quot|#34);silk&(?:quot|#34);"/, 'off: terms escaped');
  assert.match(html.defaults, /--plt-product-grid-columns: 2;[\s\S]*min-width: 990px[\s\S]*--plt-product-grid-columns: 4;/);
  assert.match(html.wide, /--plt-product-grid-columns: 1;[\s\S]*min-width: 990px[\s\S]*--plt-product-grid-columns: 6;/);
  assert.match(html.wide, /8 results found for “toy”/);
  assert.match(html.empty, /No results found for “zzz”/);
  assert.doesNotMatch(html.empty, /<li\b/);

  const dawn = DAWN_SHEETS.map(
    (file) => `<style data-source="${file}">${fs.readFileSync(path.join(root, 'assets', file), 'utf8')}</style>`,
  ).join('\n');

  const section = (id, title, body) =>
    `<section class="case"><h3>${title}</h3><div id="shopify-section-${id}">${body}</div></section>`;

  return `${DAWN_ROOT}${dawn}
    ${section('search-defaults', 'Default columns (4 desktop / 2 mobile), products + article + page', html.defaults)}
    ${section('search-wide', '6 desktop / 1 mobile, no filtering or sorting', html.wide)}
    ${section('search-empty', 'No results', html.empty)}
    ${section('search-off', 'Predictive search off', html.off)}
<script>
  window.__harnessRequests = [];
  window.fetch = async (url) => {
    window.__harnessRequests.push(String(url));
    return new Response('', {status: 200, headers: {'Content-Type': 'text/html'}});
  };
</script>
<script>${fs.readFileSync(path.join(root, 'assets/plt-predictive-search-bridge.js'), 'utf8')}</script>`;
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

      const read = (id) =>
        tab.evaluate((sectionId) => {
          const host = document.getElementById(`shopify-section-${sectionId}`);
          const grid = host.querySelector('ul.plt-product-grid');
          const status = host.querySelector('.template-search__header > p[role="status"]')?.textContent.trim();
          if (!grid) return {grid: false, status};
          const cells = [...grid.children];
          if (cells.length === 0) return {grid: true, cells: 0, status};
          const rows = new Map();
          for (const li of cells) {
            const r = li.getBoundingClientRect();
            const key = Math.round(r.top);
            if (!rows.has(key)) rows.set(key, []);
            rows.get(key).push(li);
          }
          const firstRow = [...rows.values()][0];
          const fill = cells.map((li) => {
            const card = li.querySelector('.plt-product-card, .plt-editorial-card');
            return {
              kind: card?.classList.contains('plt-product-card') ? 'product' : card ? 'editorial' : 'none',
              li: li.getBoundingClientRect().height,
              card: card ? card.getBoundingClientRect().height : 0,
            };
          });
          const sale = [...grid.querySelectorAll('.plt-product-card')].find((c) => c.textContent.includes('On-sale toy'));
          const salePrice = sale.querySelector('.plt-product-card__price');
          const saleBox = salePrice.getBoundingClientRect();
          const gridBox = grid.getBoundingClientRect();
          return {
            grid: true,
            display: getComputedStyle(grid).display,
            listStyle: getComputedStyle(grid).listStyleType,
            cap: getComputedStyle(grid).getPropertyValue('--plt-product-grid-columns').trim(),
            columns: firstRow.length,
            fill,
            sale: {
              text: salePrice.textContent.replace(/\s+/g, ' ').trim(),
              visible: saleBox.width > 0 && saleBox.height > 0 && getComputedStyle(salePrice).visibility !== 'hidden',
            },
            overflow: gridBox.right > document.documentElement.clientWidth + 1,
          };
        }, id);

      // C34: the form is the upgraded DS element, visible inside the viewport, and a submit keeps options[prefix]=last.
      await tab.waitForFunction(() => customElements.get('plt-predictive-search') && document.querySelector('#Search-In-Template input[role=combobox]'));
      await tab.evaluate(() => {
        window.__submitted = [];
        window.addEventListener('submit', (event) => {
          window.__submitted.push([...new FormData(event.target).entries()]);
          event.preventDefault();
        });
      });
      const field = await tab.locator('#shopify-section-search-defaults #Search-In-Template input[role=combobox]').boundingBox();
      assert.ok(field && field.width > 150 && field.x >= 0 && field.x + field.width <= width, `${width}px: search field box ${JSON.stringify(field)}`);
      await tab.fill('#shopify-section-search-defaults #Search-In-Template input[role=combobox]', 'toy');
      await tab.click('#shopify-section-search-defaults #Search-In-Template form.plt-predictive-search button[type=submit]');
      assert.deepEqual(await tab.evaluate(() => window.__submitted), [[['q', 'toy'], ['options[prefix]', 'last']]], `${width}px: submitted form`);

      const defaults = await read('search-defaults');
      const wide = await read('search-wide');
      const empty = await read('search-empty');
      const pageOverflow = await tab.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      const at = `${width}px`;

      for (const [label, result, cap] of [
        ['defaults', defaults, width < 990 ? '2' : '4'],
        ['wide', wide, width < 990 ? '1' : '6'],
      ]) {
        assert.equal(result.grid, true, `${at} ${label}: no plt-product-grid`);
        assert.equal(result.display, 'grid', `${at} ${label}: grid display`);
        assert.equal(result.listStyle, 'none', `${at} ${label}: list bullets`);
        assert.equal(result.cap, cap, `${at} ${label}: column cap`);
        assert.ok(result.columns >= 1 && result.columns <= Number(cap), `${at} ${label}: ${result.columns} columns over cap ${cap}`);
        assert.equal(result.overflow, false, `${at} ${label}: grid overflows the viewport`);
        assert.ok(result.sale.visible, `${at} ${label}: sale price hidden`);
        assert.match(result.sale.text, /\$19\.99/, `${at} ${label}: sale price text`);
        assert.deepEqual(
          result.fill.map((cell) => cell.kind),
          ['product', 'product', 'product', 'product', 'editorial', 'editorial', 'product', 'product'],
          `${at} ${label}: result kinds`,
        );
        for (const [i, cell] of result.fill.entries()) {
          assert.ok(Math.abs(cell.card - cell.li) <= 1, `${at} ${label}: card ${i + 1} is ${cell.card}px in a ${cell.li}px cell`);
        }
      }
      // The default caps fit: 2 columns on phones and tablets, 4 on desktop.
      assert.equal(defaults.columns, width < 990 ? 2 : 4, `${at} defaults: columns`);
      assert.equal(wide.columns === 1, width < 990, `${at} wide: one column below 990px only`);

      // As before the migration, a search without results keeps an empty list.
      assert.equal(empty.cells, 0, `${at} empty: result cells rendered`);
      assert.match(empty.status ?? '', /No results found/, `${at} empty: status`);
      assert.equal(pageOverflow, false, `${at}: horizontal page overflow`);
      assert.deepEqual(errors, [], `${at}: page errors`);
      await tab.close();
    }
  } finally {
    await browser.close();
  }
}
