// WP-05 (C80e): featured-collection, related-products, glossary-related-products and main-collection-banner map
// color_scheme to a DS section surface (data-plt-surface via snippets/_plt-surface.liquid); their product cards
// sit on their own `base` surface, except with the bulk quick add, whose Dawn controls take the scheme's ink.
//
// Renders the four real sections (schema stripped) on scheme-1 (muted), scheme-2 (base), scheme-4 (inverse),
// scheme-ad2f… (accent) and scheme-95e… (info) with the Shopify scheme rules of layout/theme.liquid placed before
// theme.css and the sheets each section loads (plus component-price.css, which another section may load, and the layout's
// a-plt-custom-style.css). Static checks: surface on
// every section wrapper and on every card. Browser checks at 375 and 1440 px: the DS surface wins over the scheme
// colours, cards are light on every surface, and heading, description, view all, slider counter and card text
// reach 4.5:1 against the ground they sit on; no horizontal page overflow. Two DS inks that already miss 4.5:1
// on a light ground outside any surface (the accent pink of links and the struck compare-at price) are not held
// to the ratio on light grounds: they must be exactly the DS ink, so the surfaces change neither.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'product-section-surfaces';
const money = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const sectionSource = (name) =>
  read(`sections/${name}.liquid`)
    .replace(/\{% schema %\}[\s\S]*/, '')
    .replace(/\{%-?\s*style\s*-?%\}/g, '<style>')
    .replace(/\{%-?\s*endstyle\s*-?%\}/g, '</style>');

// [scheme id, DS surface, background, text]: config/settings_data.json colours.
const SCHEMES = [
  ['scheme-1', 'muted', '#f4f4f4', '0,0,0'],
  ['scheme-2', 'base', '#ffffff', '35,31,32'],
  ['scheme-4', 'inverse', '#1c2228', '255,255,255'],
  ['scheme-ad2f8c43-2813-482e-bb3a-201fafbcf40d', 'accent', '#f4436c', '255,255,255'],
  ['scheme-95e7720f-18c1-4aad-ba85-bed2b4548b6f', 'info', '#0c7489', '255,255,255'],
];

// The rules layout/theme.liquid prints before theme.css (same specificity as the surfaces, so order decides).
const SCHEME_CSS = SCHEMES.map(
  ([id, , bg, text], i) => `${i ? '' : ':root, '}.color-${id} {
  --color-background: ${[1, 3, 5].map((at) => Number.parseInt(bg.slice(at, at + 2), 16)).join(',')};
  --gradient-background: ${bg}; --color-foreground: ${text}; --color-link: ${text}; --alpha-link: 1;
  --plt-color-base-100: ${bg}; --plt-color-base-200: ${bg}; --plt-color-base-300: ${bg};
  --plt-color-base-content: rgb(${text}); --plt-color-neutral: rgb(${text}); --plt-color-neutral-content: ${bg};
}
.color-${id} { color: rgba(var(--color-foreground), 0.75); background-color: rgb(var(--color-background)); }`,
).join('\n');

// layout/theme.liquid: Dawn root scale (EX-4) and page width.
const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --page-width: 160rem; }
  html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%)); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%)); } }
  @media screen and (min-width: 1024px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%)); } }
</style>`;

const photo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#e8e2d9"/></svg>',
)}`;
const media = {alt: 'Toy', src: photo, width: 600, height: 600};

const product = (i, overrides = {}) => ({
  id: 8000 + i,
  title: `Surface toy ${i}`,
  url: `/products/surface-toy-${i}`,
  vendor: 'Play Love Toys',
  available: true,
  price: 2499,
  price_min: 2499,
  price_max: 2499,
  compare_at_price: null,
  price_varies: false,
  compare_at_price_varies: false,
  'quantity_price_breaks_configured?': false,
  variants_count: 1,
  featured_image: {src: photo, alt: 'Toy'},
  featured_media: media,
  media: [media],
  selected_or_first_available_variant: {
    id: 9000 + i,
    price: 2499,
    available: true,
    unit_price: null,
    unit_price_measurement: null,
    quantity_rule: {min: 1, max: null, increment: 1},
    quantity_price_breaks: [],
  },
  metafields: {reviews: {rating: {value: null}, rating_count: 0}},
  ...overrides,
});
const PRODUCTS = [
  product(1, {price: 1999, price_min: 1999, compare_at_price: 2999}),
  product(2),
  product(3, {available: false}),
  product(4),
];

const FEATURED = {
  title: 'Best sellers',
  heading_size: 'h1',
  description: '<p>Our favourites, with a <a href="/pages/guide">buying guide</a>.</p>',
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
  padding_top: 36,
  padding_bottom: 36,
  collection: {
    title: 'Best sellers',
    url: '/collections/best-sellers',
    description: '',
    all_products_count: 8,
    products: PRODUCTS,
  },
};

export default async ({engine}) => {
  engine.registerFilter('money', money);
  engine.registerFilter('money_with_currency', (cents) => `${money(cents)} USD`);
  engine.registerFilter('image_url', (source) => (typeof source === 'string' ? source : source?.src ?? ''));
  engine.registerFilter('image_tag', (url, ...rest) => {
    const opts = Object.fromEntries(rest.filter(Array.isArray));
    return `<img src="${url}" alt="${opts.alt ?? ''}" class="${opts.class ?? ''}" width="600" height="600">`;
  });
  engine.registerFilter('inline_asset_content', () => '');
  engine.registerFilter('placeholder_svg_tag', () => '<svg></svg>');
  engine.registerFilter('stylesheet_tag', (url) => `<link rel="stylesheet" href="${url}">`);

  const settings = {card_style: 'standard', animations_reveal_on_scroll: false, currency_code_enabled: false, page_width: 1600};
  const sections = {
    featured: sectionSource('featured-collection'),
    related: sectionSource('related-products'),
    glossary: sectionSource('glossary-related-products'),
    banner: sectionSource('main-collection-banner'),
  };
  const renderFeatured = (id, color_scheme, overrides = {}) =>
    engine.parseAndRender(sections.featured, {section: {id, settings: {...FEATURED, color_scheme, ...overrides}}, settings});
  const render = {
    featured: renderFeatured,
    related: (id, color_scheme) =>
      engine.parseAndRender(sections.related, {
        section: {id, settings: {...FEATURED, heading: 'You may also like', color_scheme, columns_mobile: '1'}},
        product: {id: 1},
        routes: {product_recommendations_url: '/recommendations/products'},
        recommendations: {performed: true, products_count: PRODUCTS.length, products: PRODUCTS},
        settings,
      }),
    glossary: (id, color_scheme) =>
      engine.parseAndRender(sections.glossary, {
        section: {id, settings: {...FEATURED, title: 'Related products', products: PRODUCTS, color_scheme}},
        settings,
      }),
    banner: (id, color_scheme) =>
      engine.parseAndRender(sections.banner, {
        section: {id, settings: {color_scheme, show_collection_description: true, show_collection_image: false}},
        collection: {title: 'Vibrators', description: '<p>All of them, with a <a href="/pages/guide">guide</a>.</p>'},
        settings,
      }),
  };

  const out = [];
  for (const [scheme, surface] of SCHEMES) {
    for (const [name, renderSection] of Object.entries(render)) {
      const id = `${name}-${surface}`;
      const html = await renderSection(id, scheme);
      // C80kb: the section wrapper carries the DS surface and no color-*/gradient class.
      assert.match(html, new RegExp(`data-plt-surface="${surface}"`), `${id}: section surface`);
      assert.doesNotMatch(html, new RegExp(`color-${scheme}`), `${id}: no color-* class (C80kb)`);
      if (name !== 'banner') {
        const cards = html.match(/<article\b[^>]*>/g) ?? [];
        assert.equal(cards.length, PRODUCTS.length, `${id}: cards`);
        for (const card of cards) assert.match(card, /data-plt-surface="base"/, `${id}: card on base`);
      }
      out.push(`<section id="shopify-section-${id}" class="shopify-section section">${html}</section>`);
    }
    // Both view all variants and the Dawn slider (counter) on every surface.
    for (const [id, overrides] of [
      [`outline-${surface}`, {view_all_style: 'outline'}],
      [`link-${surface}`, {view_all_style: 'link'}],
      [`slider-${surface}`, {swipe_on_mobile: true, enable_desktop_slider: true, columns_desktop: 2, columns_mobile: '1'}],
    ]) {
      out.push(`<section id="shopify-section-${id}" class="shopify-section section">${await renderFeatured(id, scheme, overrides)}</section>`);
    }
  }

  // The editor placeholder cards sit on base too.
  const placeholder = await renderFeatured('placeholder', 'scheme-4', {collection: null, columns_desktop: 3});
  const placeholderCards = placeholder.match(/<article\b[^>]*>/g) ?? [];
  assert.equal(placeholderCards.length, 3, 'placeholder cards');
  for (const card of placeholderCards) assert.match(card, /data-plt-surface="base"/, 'placeholder card on base');

  // Bulk quick add stays on Dawn: its cards follow the section surface (and the scheme's ink).
  const bulk = await renderFeatured('bulk', 'scheme-4', {quick_add: 'bulk'});
  assert.doesNotMatch(bulk, /<article\b[^>]*data-plt-surface/, 'bulk cards follow the section surface');

  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    ${SCHEMES.map(([, surface]) => `<div data-plt-surface="${surface}" id="probe-${surface}">x</div>`).join('')}
  </div>
  <link rel="stylesheet" href="../../../assets/component-price.css">
  <link rel="stylesheet" href="../../../assets/a-plt-custom-style.css">
  <div id="reference" style="padding:8px">
    <a href="#" class="ref-link">reference link</a>
    <div class="plt-product-card"><span class="plt-product-card__compare-price ref-compare">$29.99</span></div>
  </div>`;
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

      const report = await page.evaluate((surfaces) => {
        const ctx = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {
          willReadFrequently: true,
        });
        const rgba = (color) => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
          return [r, g, b, a / 255];
        };
        const over = (top, bottom) => top.slice(0, 3).map((c, i) => c * top[3] + bottom[i] * (1 - top[3]));
        const ground = (el) => {
          const layers = [];
          for (let node = el; node; node = node.parentElement) {
            const layer = rgba(getComputedStyle(node).backgroundColor);
            if (layer[3] > 0) layers.push(layer);
            if (layer[3] === 1) break;
          }
          return layers.reduceRight((below, layer) => over(layer, below), [255, 255, 255]);
        };
        const luminance = (rgb) => {
          const [r, g, b] = rgb.map((c) => {
            const v = c / 255;
            return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const contrast = (el) => {
          const bg = ground(el);
          const fg = over(rgba(getComputedStyle(el).color), bg);
          const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
          return (hi + 0.05) / (lo + 0.05);
        };

        const TEXT = [
          '.title',
          '.collection__description p',
          '.collection__description a',
          '.collection__view-all a',
          '.slider-counter--current',
          '.related-products__heading',
          '.collection-hero__title',
          '.collection-hero__description p',
          '.collection-hero__description a',
          '.plt-media-card__title a',
          '.plt-media-card__meta',
          '.plt-product-card__price',
          '.plt-product-card__compare-price',
          '.plt-media-card__body > .d-badge',
        ].join(',');

        const failures = [];
        const seen = {};
        const inkOf = (selector) => getComputedStyle(document.querySelector(selector)).color;
        const DS_LINK = inkOf('#reference .ref-link');
        const DS_COMPARE = inkOf('#reference .ref-compare');
        const isDsLightInk = (el) => {
          const ink = getComputedStyle(el).color;
          const lightGround = luminance(ground(el)) > 0.8;
          if (!lightGround) return false;
          if (el.matches('a') && ink === DS_LINK) return true;
          return el.matches('.plt-product-card__compare-price') && ink === DS_COMPARE;
        };
        for (const surface of surfaces) {
          const probe = getComputedStyle(document.getElementById(`probe-${surface}`));
          const light = getComputedStyle(document.getElementById('probe-base')).backgroundColor;
          const hosts = [...document.querySelectorAll('.shopify-section')].filter((s) => s.id.endsWith(`-${surface}`));
          for (const host of hosts) {
            const wrapper = host.querySelector(':scope > [data-plt-surface]');
            if (getComputedStyle(wrapper).backgroundColor !== probe.backgroundColor) {
              failures.push(`${host.id}: wrapper ground ${getComputedStyle(wrapper).backgroundColor}`);
            }
            for (const card of host.querySelectorAll('article')) {
              if (getComputedStyle(card).backgroundColor !== light) {
                failures.push(`${host.id}: card ground ${getComputedStyle(card).backgroundColor}`);
              }
            }
            for (const el of host.querySelectorAll(TEXT)) {
              const box = el.getBoundingClientRect();
              if (!box.width || !box.height) continue;
              seen[surface] = (seen[surface] ?? 0) + 1;
              const ratio = contrast(el);
              if (ratio < 4.5 && !isDsLightInk(el)) {
                failures.push(`${host.id}: ${el.tagName.toLowerCase()}.${el.classList[0] ?? ''} ${ratio.toFixed(2)}:1`);
              }
            }
          }
        }
        return {failures: [...new Set(failures)], seen};
      }, SCHEMES.map(([, surface]) => surface));

      for (const [, surface] of SCHEMES) {
        assert.ok(report.seen[surface] > 40, `${width} ${surface}: only ${report.seen[surface]} texts measured`);
      }
      assert.deepEqual(report.failures, [], `${width}px: surfaces`);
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
