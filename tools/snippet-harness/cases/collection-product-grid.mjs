/**
 * Harness: collection PDP grid shell (main-collection.liquid pattern) with DS card-product cells, plus the
 * row_cards_mobile variant (DS plt-product-card--row): one horizontal card per row below 40rem, vertical cards
 * in the Dawn grid on desktop.
 */
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';
import {itemsPerRowEstimate} from '../lib/grid-layout.mjs';

const money = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;

const media = (alt = 'Product photo') => ({
  alt,
  src: 'https://cdn.shopify.com/s/files/1/0533/2089/files/placeholder-images-product-1_large.png',
  width: 600,
  height: 600,
});

const baseProduct = {
  id: 1001,
  title: 'Cheesecake vibrator',
  type: 'Vibrators',
  url: '/products/cheesecake',
  vendor: 'Play Love Toys',
  available: true,
  price: 2499,
  price_min: 2499,
  price_max: 2499,
  compare_at_price: null,
  price_varies: false,
  compare_at_price_varies: false,
  quantity_price_breaks_configured: false,
  featured_media: media(),
  selected_or_first_available_variant: {
    price: 2499,
    compare_at_price: null,
    available: true,
    unit_price: null,
    unit_price_measurement: null,
  },
  metafields: {reviews: {rating: {value: null}, rating_count: 0}},
};

const collectionFlags = {
  show_vendor: true,
  show_type: true,
  collection_grid_free_badge: true,
  show_savings_percentage: true,
  media_aspect_ratio: 'square',
  pad_color: 'ffffff',
};

export default async ({engine}) => {
  engine.registerFilter('money', money);
  engine.registerFilter('money_with_currency', (cents) => `${money(cents)} USD`);
  engine.registerFilter('image_url', (source, ...args) => {
    if (!source) return '';
    if (typeof source === 'string') return source;
    return source.src || source.url || '';
  });
  engine.registerFilter('image_tag', (url, ...rest) => {
    const opts = Object.fromEntries(rest.filter(Array.isArray));
    const alt = opts.alt ?? '';
    const loading = opts.loading ?? 'lazy';
    const style = opts.style ?? '';
    return `<img src="${url}" alt="${alt}" loading="${loading}"${style ? ` style="${style}"` : ''}>`;
  });
  const data = {
    settings: {currency_code_enabled: false, card_style: 'card'},
    section: {id: 'harness-collection-grid'},
    products: Array.from({length: 8}, (_, i) => ({
      ...baseProduct,
      id: 1001 + i,
      title: `Catalog item ${i + 1}`,
      type: i % 2 === 0 ? 'Vibrators' : 'Accessories',
      price: 1999 + i * 100,
      price_min: 1999 + i * 100,
      selected_or_first_available_variant: {
        ...baseProduct.selected_or_first_available_variant,
        price: 1999 + i * 100,
      },
    })),
  };

  // The real collection sections pass the row variant to the cards and cap the cells at full width below 40rem.
  for (const file of ['sections/main-collection.liquid', 'sections/main-collection-sanity.liquid']) {
    const source = fs.readFileSync(path.join(process.cwd(), file), 'utf8');
    if (!/row_mobile: row_cards_mobile/.test(source)) throw new Error(`${file}: card-product without row_mobile`);
    if (!/<li\{% if row_cards_mobile %\} class="max-sm:w-full max-sm:max-w-full"\{% endif %\}>/.test(source)) {
      throw new Error(`${file}: grid cell without the mobile full-width cap`);
    }
    if (!/class="plt-product-grid list-none m-0 p-0"/.test(source)) throw new Error(`${file}: no plt-product-grid`);
    if (/grid--\d+-col/.test(source)) throw new Error(`${file}: Dawn grid--N-col classes remain`);
    if (!/"id": "row_cards_mobile"[\s\S]*?"default": true/.test(source)) throw new Error(`${file}: row_cards_mobile setting`);
    // The section's id-scoped column count outranks the DS `:has(.plt-product-card--row)` rule, so the section
    // must set one column for row cards on phones itself (otherwise two ~130px row cards share a row).
    if (
      !/@media screen and \(max-width: 640px\) \{\s*#shopify-section-\{\{ section\.id \}\} \.plt-product-grid:has\(\.plt-product-card--row\) \{\s*--plt-product-grid-columns: 1;/.test(
        source,
      )
    ) {
      throw new Error(`${file}: no one-column rule for row cards below 640px`);
    }
    // #product-grid-container already carries .page-width; a nested one doubles the side gutter on phones.
    if (/class="collection[^"]*\bpage-width\b/.test(source)) throw new Error(`${file}: nested .page-width on .collection`);
  }

  const rowCards = [];
  for (const product of data.products.slice(0, 4)) {
    rowCards.push(
      await engine.parseAndRender(
        `{% render 'card-product',
          card_product: product,
          show_vendor: true,
          show_type: true,
          collection_grid_free_badge: true,
          show_savings_percentage: true,
          media_aspect_ratio: 'square',
          pad_color: 'ffffff',
          row_mobile: true
        %}`,
        {product, settings: data.settings, section: data.section, ...collectionFlags},
      ),
    );
  }
  if (!rowCards.every((html) => /class="d-card [^"]*plt-product-card plt-product-card--row"/.test(html))) {
    throw new Error('row_mobile: card without plt-product-card--row');
  }

  const cards = [];
  for (const product of data.products) {
    cards.push(
      await engine.parseAndRender(
        `{% render 'card-product',
          card_product: product,
          show_vendor: true,
          show_type: true,
          collection_grid_free_badge: true,
          show_savings_percentage: true,
          media_aspect_ratio: 'square',
          pad_color: 'ffffff'
        %}`,
        {product, settings: data.settings, section: data.section, ...collectionFlags},
      ),
    );
  }

  /* Stack #38 badge styles (harness preview only; production CSS comes from merged #37/#39) */
  const stackPreviewCss = `
    .plt-product-card__media-link { position: relative; display: block; }
    .plt-product-card__collection-free-badge {
      position: absolute; top: 0.5rem; left: 0.5rem; z-index: 1; pointer-events: none;
      border: 0; background-color: hsl(346deg 89% 61%); color: #fff;
      font-size: 0.75rem; line-height: 1.25; padding: 0.2rem 0.45rem; gap: 0.25rem;
    }
  `;

  const templateCollectionCss = fs.readFileSync(
    path.join(process.cwd(), 'assets', 'template-collection.css'),
    'utf8',
  );

  return `
    <style data-harness-preview>${stackPreviewCss}</style>
    <style data-source="template-collection.css">${templateCollectionCss}</style>
    <style>
      .case:first-of-type .plt-product-grid { --plt-product-grid-columns: 2; }
      @media (min-width: 990px) { .case:first-of-type .plt-product-grid { --plt-product-grid-columns: 4; } }
      @media (min-width: 1200px) { .case:first-of-type .plt-product-grid { --plt-product-grid-columns: 5; } }
    </style>
    <section class="case">
      <h3>Collection product grid (2/4 + 5 widescreen; free ship, type, % OFF)</h3>
      <div class="collection" style="max-width:72rem;margin:0 auto">
        <ul
          class="plt-product-grid list-none m-0 p-0"
          role="list"
        >
          ${cards.map((html) => `<li>${html}</li>`).join('\n')}
        </ul>
      </div>
    </section>
    <section class="case">
      <h3>Collection grid with horizontal cards on mobile (row_cards_mobile)</h3>
      <div class="collection collection--rows" style="max-width:72rem;margin:0 auto">
        <ul
          class="plt-product-grid list-none m-0 p-0"
          role="list"
        >
          ${rowCards.map((html) => `<li class="max-sm:w-full max-sm:max-w-full">${html}</li>`).join('\n')}
        </ul>
      </div>
    </section>`;
};

export async function verify({root}) {
  const htmlPath = harnessOutPath(root, 'collection-product-grid');
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const [label, viewport] of [
      ['desktop', {width: 1440, height: 900}],
      ['mobile', {width: 390, height: 844}],
    ]) {
      const page = await browser.newPage({viewport});
      await page.goto(pathToFileURL(htmlPath).href, {waitUntil: 'load'});
      const rows = await page.evaluate(() => {
        const ul = document.querySelector('.collection--rows ul.plt-product-grid');
        const ulBox = ul.getBoundingClientRect();
        const cards = [...ul.querySelectorAll('.plt-product-card--row')].map((card) => {
          const box = card.getBoundingClientRect();
          const mediaBox = card.querySelector('.plt-media-card__media').getBoundingClientRect();
          const bodyBox = card.querySelector('.plt-media-card__body').getBoundingClientRect();
          return {
            display: getComputedStyle(card).display,
            top: Math.round(box.top),
            width: box.width,
            mediaRight: mediaBox.right,
            mediaWidth: mediaBox.width,
            bodyLeft: bodyBox.left,
            bodyTop: bodyBox.top,
            mediaTop: mediaBox.top,
            right: box.right,
          };
        });
        return {cards, ulWidth: ulBox.width, ulRight: ulBox.right, overflow: document.documentElement.scrollWidth > window.innerWidth + 1};
      });
      if (rows.overflow) throw new Error(`[${label}] horizontal page overflow`);
      if (rows.cards.length !== 4) throw new Error(`[${label}] expected 4 row cards, got ${rows.cards.length}`);
      const rowTops = new Set(rows.cards.map((c) => c.top));
      if (label === 'mobile') {
        if (rowTops.size !== rows.cards.length) throw new Error(`[${label}] row cards: expected one card per row`);
        for (const [i, c] of rows.cards.entries()) {
          if (c.display !== 'grid') throw new Error(`[${label}] row card ${i + 1}: display=${c.display}, expected grid`);
          if (c.mediaRight > c.bodyLeft + 1) throw new Error(`[${label}] row card ${i + 1}: photo is not left of the details`);
          if (Math.abs(c.mediaTop - c.bodyTop) > 1) throw new Error(`[${label}] row card ${i + 1}: photo and details not side by side`);
          if (c.width < rows.ulWidth * 0.95) throw new Error(`[${label}] row card ${i + 1}: ${c.width.toFixed(0)}px of ${rows.ulWidth.toFixed(0)}px`);
          if (c.right > rows.ulRight + 1) throw new Error(`[${label}] row card ${i + 1}: past the grid`);
          if (c.mediaWidth < c.width * 0.3 || c.mediaWidth > c.width * 0.5) {
            throw new Error(`[${label}] row card ${i + 1}: photo column ${c.mediaWidth.toFixed(0)}px of ${c.width.toFixed(0)}px`);
          }
        }
      } else {
        if (rowTops.size !== 1) throw new Error(`[${label}] row cards: expected the four cards on one row`);
        for (const [i, c] of rows.cards.entries()) {
          if (c.display === 'grid') throw new Error(`[${label}] row card ${i + 1}: still horizontal on desktop`);
          if (c.bodyTop < c.mediaTop + 10) throw new Error(`[${label}] row card ${i + 1}: details not below the photo`);
        }
      }

      const result = await page.evaluate(() => {
        const ul = document.querySelector('.collection:not(.collection--rows) ul.plt-product-grid');
        const display = getComputedStyle(ul).display;
        const ulWidth = ul.getBoundingClientRect().width;
        const items = [...ul.querySelectorAll('li')].map((el) => {
          const r = el.getBoundingClientRect();
          return {top: r.top, left: r.left, width: r.width, height: r.height};
        });
        return {display, items, ulWidth};
      });

      if (result.display !== 'grid') {
        throw new Error(`[${label}] collection grid display=${result.display}, expected grid`);
      }

      const perRow = itemsPerRowEstimate(result.items);
      if (label === 'desktop' && perRow < 4) {
        throw new Error(`[${label}] expected ≥4 items on first row, got ${perRow}`);
      }
      // Mobile: regresión principal era display:grid (1 ítem por fila a ancho completo).
      if (label === 'mobile') {
        const maxItemWidth = Math.max(...result.items.map((it) => it.width));
        if (maxItemWidth > result.ulWidth * 0.92) {
          throw new Error(
            `[${label}] single column collapse: max item ${maxItemWidth.toFixed(0)}px ≈ full row`,
          );
        }
      }
    }
  } finally {
    await browser.close();
  }
}