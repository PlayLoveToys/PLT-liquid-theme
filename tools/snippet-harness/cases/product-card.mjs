// WP-05 (C30): snippets/card-product.liquid on the DS ProductCard contract.
//
// Renders the real card-product snippet (regular, sale with the collection savings badge, sold out,
// "From" price, volume pricing range, unit price, rating, secondary image on hover and the editor
// placeholder) next to the Dawn sheets the consumer sections still load unlayered:
// component-price.css (also loaded site-wide by the header with predictive search), component-card.css
// and template-collection.css. Checks, at 375 and 1440 px: the card price is the product-card-price
// adapter (no Dawn price hooks), so the current price of a product on sale stays visible with the DS
// accent font and primary colour and only the compare-at price is struck; the rating is a daisyUI
// d-rating of half stars (lit up to the rounded rating, warning colour) with the review count; the
// secondary image is the DS hover layer (hidden at rest, shown on hover, empty alt); and the badges.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'product-card';
const money = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;
// Built from parts: Tailwind v4 also scans this file and a literal would add an unused utility.
const STRUCK = ['line', 'through'].join('-');

// Inline SVG photos: the harness page has no network.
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

const baseProduct = {
  id: 1001,
  title: 'Cheesecake vibrator',
  url: '/products/cheesecake',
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
  featured_media: media('Product photo'),
  media: [media('Product photo')],
  selected_or_first_available_variant: variant(),
  metafields: {reviews: {rating: {value: null}, rating_count: 0}},
};

const ratingValue = (rating, scaleMax = 5) => ({rating, scale_max: scaleMax, toString: () => String(rating)});

const FIXTURES = {
  regular: {...baseProduct},
  onSale: {
    ...baseProduct,
    id: 1002,
    title: 'On-sale toy',
    price: 1999,
    price_min: 1999,
    price_max: 1999,
    compare_at_price: 2999,
    selected_or_first_available_variant: variant({price: 1999, compare_at_price: 2999}),
  },
  freeShipping: {
    ...baseProduct,
    id: 1010,
    title: 'Free-shipping toy',
    price: 9999,
    price_min: 9999,
    price_max: 9999,
    compare_at_price: 12999,
    selected_or_first_available_variant: variant({price: 9999, compare_at_price: 12999}),
  },
  soldOut: {
    ...baseProduct,
    id: 1003,
    title: 'Sold-out toy',
    available: false,
    selected_or_first_available_variant: variant({available: false}),
  },
  rated: {
    ...baseProduct,
    id: 1004,
    title: 'Rated toy',
    metafields: {reviews: {rating: {value: ratingValue(4.5)}, rating_count: 12}},
  },
  ratedLow: {
    ...baseProduct,
    id: 1005,
    title: 'Rated toy 3.2',
    metafields: {reviews: {rating: {value: ratingValue(3.2)}, rating_count: 3}},
  },
  ratedHigh: {
    ...baseProduct,
    id: 1006,
    title: 'Rated toy 3.8',
    metafields: {reviews: {rating: {value: ratingValue(3.8)}, rating_count: 7}},
  },
  fromPrice: {
    ...baseProduct,
    id: 1007,
    title: 'Toy in sizes',
    price: 1499,
    price_min: 1499,
    price_max: 3999,
    price_varies: true,
    selected_or_first_available_variant: variant({price: 1499}),
  },
  volume: {
    ...baseProduct,
    id: 1008,
    title: 'Bulk toy',
    price: 1000,
    price_min: 1000,
    price_max: 2000,
    'quantity_price_breaks_configured?': true,
    selected_or_first_available_variant: variant({price: 1000}),
  },
  unit: {
    ...baseProduct,
    id: 1009,
    title: 'Lubricant 100 ml',
    selected_or_first_available_variant: variant({
      unit_price: 2499,
      unit_price_measurement: {reference_value: 100, reference_unit: 'ml'},
    }),
  },
  twoPhotos: {
    ...baseProduct,
    id: 1010,
    title: 'Toy with two photos',
    featured_media: media('Front', '#f3d6e0', 'front'),
    media: [media('Front', '#f3d6e0', 'front'), media('Back', '#cde3f6', 'back')],
  },
};

const DAWN_SHEETS = ['component-price.css', 'component-card.css', 'template-collection.css'];
// Dawn price and rating hooks that the Dawn sheets style (and that hid the sale price, #37/C13a).
const DAWN_PRICE_HOOKS =
  /class="[^"]*(?<![\w-])(?:price(?:--|__|-item)[\w-]*|price|unit-price|rating(?:-star|-text)?|caption)(?=[\s"])/;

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
    const alt = opts.alt ?? '';
    const loading = opts.loading ?? 'lazy';
    const style = opts.style ?? '';
    return `<img src="${url}" alt="${alt}" loading="${loading}"${style ? ` style="${style}"` : ''}>`;
  });
  engine.registerFilter('placeholder_svg_tag', (name, className = '') =>
    `<svg class="${className}" viewBox="0 0 100 100" role="img" aria-label="${name}"><rect width="100" height="100" fill="#e8e2d9"/><text x="50" y="54" text-anchor="middle" fill="#888" font-size="8">${name}</text></svg>`,
  );

  const root = process.cwd();
  const source = fs.readFileSync(path.join(root, 'snippets/card-product.liquid'), 'utf8');
  assert.match(source, /render 'product-card-price', product: card_product, show_savings_percentage: show_savings_percentage/);
  assert.match(source, /render 'product-card-price', placeholder: true/);
  assert.doesNotMatch(source, /render 'price'/);
  assert.doesNotMatch(source, /component-rating\.css|component-price\.css/);

  const data = {settings: {currency_code_enabled: false, free_shipping_threshold: 75}, section: {id: 'harness-product-card'}, ...FIXTURES};
  const render = async (template) => {
    const html = await engine.parseAndRender(template, data);
    assert.doesNotMatch(html, DAWN_PRICE_HOOKS, `Dawn price/rating hook in: ${template}`);
    return html;
  };

  const regular = await render(`{% render 'card-product', card_product: regular, show_vendor: true %}`);
  const square = await render(`{% render 'card-product', card_product: regular, media_aspect_ratio: 'square' %}`);
  // Both Shopify image_url branches must leave image fit to the shared DS CSS.
  for (const html of [regular, square]) {
    assert.match(html, /class="plt-media-card__media[^"]*"/);
    assert.match(html, /<img\b[^>]*loading="lazy"/);
    assert.doesNotMatch(html, /<img\b[^>]*\bstyle=/);
  }
  const cards = {
    regular,
    sale: await render(
      `{% render 'card-product', card_product: onSale, show_vendor: true, show_type: true, show_savings_percentage: true, collection_grid_free_badge: true %}`,
    ),
    freeShip: await render(
      `{% render 'card-product', card_product: freeShipping, show_vendor: true, collection_grid_free_badge: true %}`,
    ),
    freeShipRow: await render(
      `{% render 'card-product', card_product: freeShipping, show_vendor: true, collection_grid_free_badge: true, row_mobile: true %}`,
    ),
    sold: await render(`{% render 'card-product', card_product: soldOut, show_vendor: true %}`),
    rated: await render(`{% render 'card-product', card_product: rated, show_vendor: true, show_rating: true %}`),
    ratedLow: await render(`{% render 'card-product', card_product: ratedLow, show_rating: true %}`),
    ratedHigh: await render(`{% render 'card-product', card_product: ratedHigh, show_rating: true %}`),
    ratingOff: await render(`{% render 'card-product', card_product: rated, show_rating: false %}`),
    from: await render(`{% render 'card-product', card_product: fromPrice %}`),
    volume: await render(`{% render 'card-product', card_product: volume %}`),
    unit: await render(`{% render 'card-product', card_product: unit %}`),
    hover: await render(`{% render 'card-product', card_product: twoPhotos, show_secondary_image: true %}`),
    hoverSquare: await render(
      `{% render 'card-product', card_product: twoPhotos, show_secondary_image: true, media_aspect_ratio: 'square' %}`,
    ),
    hoverOff: await render(`{% render 'card-product', card_product: twoPhotos, show_secondary_image: false %}`),
    hoverOnePhoto: await render(`{% render 'card-product', card_product: regular, show_secondary_image: true %}`),
    placeholder: await render(`{% render 'card-product', show_vendor: true, placeholder_image: 'product-apparel-1' %}`),
  };

  const dawn = DAWN_SHEETS.map(
    (file) => `<style data-source="${file}">${fs.readFileSync(path.join(root, 'assets', file), 'utf8')}</style>`,
  ).join('\n');
  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <span id="probe-accent" style="font-family:var(--plt-font-accent);color:var(--plt-color-primary)">x</span>
    <span id="probe-warning" class="bg-warning">x</span>
  </div>`;

  // plt-product-card is an inline-size container: give each card a width from its cell, like a grid track.
  const cell = (id, title, html) =>
    `<section class="case" id="case-${id}"><h3>${title}</h3><div class="row"><div style="width:16rem;max-width:100%">${html}</div></div></section>`;

  return `${dawn}${probes}
    ${cell('regular', 'Regular', cards.regular)}
    ${cell('sale', 'On sale: badge, savings %, type, Free badge', cards.sale)}
    ${cell('free-ship', 'Free shipping from $75 (collection grid)', cards.freeShip)}
    ${cell('free-ship-row', 'Free shipping, row card on phones', cards.freeShipRow)}
    ${cell('sold', 'Sold out', cards.sold)}
    ${cell('rated', 'Rating 4.5 (12)', cards.rated)}
    ${cell('rated-low', 'Rating 3.2 → 3', cards.ratedLow)}
    ${cell('rated-high', 'Rating 3.8 → 4', cards.ratedHigh)}
    ${cell('rating-off', 'show_rating off', cards.ratingOff)}
    ${cell('from', 'From price (variants differ)', cards.from)}
    ${cell('volume', 'Volume pricing range', cards.volume)}
    ${cell('unit', 'Unit price', cards.unit)}
    ${cell('hover', 'Secondary image on hover', cards.hover)}
    ${cell('hover-square', 'Secondary image on hover (square)', cards.hoverSquare)}
    ${cell('hover-off', 'show_secondary_image off', cards.hoverOff)}
    ${cell('hover-one', 'show_secondary_image with one photo', cards.hoverOnePhoto)}
    ${cell('placeholder', 'Placeholder / onboarding', cards.placeholder)}`;
};

export async function verify({root}) {
  const html = fs.readFileSync(harnessOutPath(root, CASE), 'utf8');
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}, reducedMotion: 'reduce'});
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setContent(html, {waitUntil: 'load'});

      const probe = await page.evaluate(() => {
        const s = (id) => getComputedStyle(document.getElementById(id));
        return {accent: s('probe-accent').fontFamily, primary: s('probe-accent').color, warning: s('probe-warning').backgroundColor};
      });
      const read = (id) =>
        page.evaluate((caseId) => {
          const root = document.getElementById(`case-${caseId}`);
          const card = root.querySelector('.plt-product-card');
          const box = (el) => el.getBoundingClientRect();
          const style = (el) => (el ? getComputedStyle(el) : null);
          const visible = (el) => Boolean(el && box(el).width > 0 && box(el).height > 0 && style(el).visibility !== 'hidden' && style(el).display !== 'none');
          const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : null);
          const price = card.querySelector('.plt-product-card__price');
          const current = card.querySelector('[data-plt-price-current]');
          const compare = card.querySelector('[data-plt-price-compare]');
          const savings = card.querySelector('[data-plt-price-savings]');
          const unit = card.querySelector('[data-plt-unit-price]');
          const rating = card.querySelector('[data-plt-rating]');
          const stars = rating ? [...rating.querySelectorAll('.d-rating > span')] : [];
          const hover = card.querySelector('.plt-product-card__hover-media');
          const cardBox = box(card);
          const inside = (el) => {
            const b = box(el);
            return b.left >= cardBox.left - 1 && b.right <= cardBox.right + 1;
          };
          return {
            priceFont: style(price)?.fontFamily,
            priceColor: style(price)?.color,
            priceInside: price ? inside(price) : null,
            current: text(current),
            currentVisible: visible(current),
            currentDecoration: style(current)?.textDecorationLine,
            compare: text(compare),
            compareVisible: visible(compare),
            compareDecoration: style(compare)?.textDecorationLine,
            savings: savings && {text: text(savings), visible: visible(savings), inside: inside(savings)},
            unit: text(unit),
            badges: [...card.querySelectorAll('.plt-media-card__body > .d-badge')].map((el) => ({text: text(el), visible: visible(el), sale: el.classList.contains('d-badge-secondary')})),
            type: text(card.querySelector('.plt-product-card__type')),
            freeBadge: visible(card.querySelector('[data-plt-free-shipping]')),
            freeShipping: (() => {
              const el = card.querySelector('[data-plt-free-shipping]');
              if (!el) return null;
              const media = card.querySelector('.plt-media-card__media');
              const b = box(el);
              const m = media ? box(media) : null;
              const overlapsMedia = Boolean(m && b.left < m.right && b.right > m.left && b.top < m.bottom && b.bottom > m.top);
              return {
                text: text(el),
                visible: visible(el),
                inBody: Boolean(el.closest('.plt-media-card__body')),
                overlapsMedia,
                inside: inside(el),
                fontSize: parseFloat(style(el).fontSize),
                color: style(el).color,
                iconHidden: el.querySelector('svg')?.getAttribute('aria-hidden'),
                iconSize: Math.round(box(el.querySelector('svg')).width),
              };
            })(),
            srOnly: [...card.querySelectorAll('.plt-product-card__price .sr-only')].map((el) => ({text: text(el), width: box(el).width})),
            rating: rating && {
              label: rating.querySelector('.d-rating').getAttribute('aria-label'),
              role: rating.querySelector('.d-rating').getAttribute('role'),
              count: text(rating.querySelector('[aria-hidden="true"]:not(.d-mask)')),
              countSr: text(rating.querySelector('.sr-only')),
              stars: stars.map((el) => ({
                opacity: style(el).opacity,
                width: Math.round(box(el).width * 10) / 10,
                height: Math.round(box(el).height * 10) / 10,
                color: style(el).backgroundColor,
                current: el.getAttribute('aria-current'),
                hidden: el.getAttribute('aria-hidden'),
              })),
            },
            hover: hover && {
              opacity: style(hover).opacity,
              hidden: hover.getAttribute('aria-hidden'),
              alt: hover.querySelector('img')?.getAttribute('alt'),
              src: hover.querySelector('img')?.getAttribute('src')?.slice(0, 40),
              coversMedia: (() => {
                const m = box(hover.parentElement);
                const h = box(hover);
                return Math.abs(m.width - h.width) < 1 && Math.abs(m.height - h.height) < 1;
              })(),
            },
          };
        }, id);

      const expectDsPrice = (state, label) => {
        assert.equal(state.priceFont, probe.accent, `${width} ${label}: price font is the DS accent font`);
        assert.equal(state.priceColor, probe.primary, `${width} ${label}: price colour is the DS primary`);
        assert(state.currentVisible, `${width} ${label}: current price visible`);
        assert.equal(state.currentDecoration, 'none', `${width} ${label}: current price not struck`);
        assert(state.priceInside, `${width} ${label}: price inside the card`);
        for (const sr of state.srOnly) assert(sr.width <= 1, `${width} ${label}: sr-only label "${sr.text}" is visually hidden`);
      };

      let state = await read('regular');
      expectDsPrice(state, 'regular');
      assert.equal(state.current, '$24.99');
      assert.equal(state.compare, null);
      assert.deepEqual(state.badges, []);
      assert.deepEqual(state.srOnly.map((sr) => sr.text), ['Regular price']);

      // Sale: Dawn `.price--on-sale .price__regular { display: none }` no longer applies.
      state = await read('sale');
      expectDsPrice(state, 'sale');
      assert.equal(state.current, '$19.99');
      assert.equal(state.compare, '$29.99');
      assert(state.compareVisible);
      assert.equal(state.compareDecoration, STRUCK);
      assert.deepEqual(state.savings, {text: '33% OFF', visible: true, inside: true});
      assert.deepEqual(state.badges, [{text: 'Sale', visible: true, sale: true}]);
      assert.deepEqual(state.srOnly.map((sr) => sr.text), ['Sale price', 'Regular price']);
      assert.equal(state.type, 'Vibrators');
      assert.equal(state.freeBadge, false, 'Free shipping line only from $75');

      // Free shipping: a readable line under the price in the card body, never on the photo. Read under
      // Dawn's 62.5% root (layout/theme.liquid) so a rem size that would shrink to ~9px fails here.
      await page.evaluate(() => (document.documentElement.style.fontSize = '62.5%'));
      for (const id of ['free-ship', 'free-ship-row']) {
        state = await read(id);
        const free = state.freeShipping;
        assert(free, `${width} ${id}: free shipping line rendered`);
        assert.equal(free.text, 'Free shipping', `${width} ${id}: translated label`);
        assert(free.visible, `${width} ${id}: free shipping visible`);
        assert(free.inBody, `${width} ${id}: free shipping in the card body`);
        assert.equal(free.overlapsMedia, false, `${width} ${id}: free shipping does not cover the photo`);
        assert(free.inside, `${width} ${id}: free shipping inside the card`);
        assert(free.fontSize >= 14, `${width} ${id}: free shipping at least 14px (${free.fontSize})`);
        assert.equal(free.color, probe.primary, `${width} ${id}: free shipping in the DS primary`);
        assert.equal(free.iconHidden, 'true', `${width} ${id}: truck icon hidden from screen readers`);
        assert(free.iconSize >= 20, `${width} ${id}: truck icon at least 20px (${free.iconSize})`);
      }
      await page.evaluate(() => (document.documentElement.style.fontSize = ''));

      state = await read('sold');
      expectDsPrice(state, 'sold out');
      assert.equal(state.current, '$24.99');
      assert.deepEqual(state.badges, [{text: 'Sold out', visible: true, sale: false}]);

      state = await read('from');
      expectDsPrice(state, 'from');
      assert.equal(state.current, 'From $14.99');

      state = await read('volume');
      expectDsPrice(state, 'volume');
      assert.equal(state.current, '$10.00 - $20.00');
      assert.equal(state.compare, null);

      state = await read('unit');
      expectDsPrice(state, 'unit');
      assert.match(state.unit, /^Unit price \$24\.99 \/\s+per\s+100ml$/);

      state = await read('placeholder');
      expectDsPrice(state, 'placeholder');
      assert.equal(state.current, '$19.99');
      assert.equal(state.compare, null);

      // Rating: d-rating of half stars, lit up to the Dawn-rounded rating.
      const expectRating = (rating, lit, label, count) => {
        assert(rating, `${width} ${label}: rating rendered`);
        assert.equal(rating.role, 'img');
        assert.equal(rating.label, label);
        assert.equal(rating.count, `(${count})`);
        assert.equal(rating.countSr, `${count} total reviews`);
        assert.equal(rating.stars.length, 10, 'five stars in halves');
        rating.stars.forEach((star, index) => {
          assert.equal(star.hidden, 'true');
          assert.equal(star.color, probe.warning, `${width} ${label}: star ${index + 1} uses the DS warning colour`);
          assert.equal(star.opacity, index < lit ? '1' : '0.2', `${width} ${label}: half ${index + 1} lit=${index < lit}`);
          assert.equal(star.current, index === lit - 1 ? 'true' : null);
          assert(star.width > 0 && Math.abs(star.width * 2 - star.height) < 0.6, `${width} ${label}: half-star box ${star.width}x${star.height}`);
        });
      };
      expectRating((await read('rated')).rating, 9, '4.5 out of 5 stars', 12);
      expectRating((await read('rated-low')).rating, 6, '3.2 out of 5 stars', 3);
      expectRating((await read('rated-high')).rating, 8, '3.8 out of 5 stars', 7);
      assert.equal((await read('rating-off')).rating, null);

      // Secondary image: DS hover layer over the photo, decorative, shown on hover.
      for (const id of ['hover', 'hover-square']) {
        state = await read(id);
        assert.deepEqual(
          {...state.hover, src: state.hover.src.startsWith('data:image/svg+xml')},
          {opacity: '0', hidden: 'true', alt: '', src: true, coversMedia: true},
          `${width} ${id}: hover media at rest`,
        );
        await page.hover(`#case-${id} .plt-product-card`);
        assert.equal((await read(id)).hover.opacity, '1', `${width} ${id}: hover media shown on hover`);
        await page.mouse.move(0, 0);
      }
      assert.match(await page.$eval('#case-hover .plt-media-card__media > img', (img) => img.alt), /^Front$/);
      assert.equal((await read('hover-off')).hover, null);
      assert.equal((await read('hover-one')).hover, null);

      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2),
        `${width}: horizontal overflow`,
      );
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
