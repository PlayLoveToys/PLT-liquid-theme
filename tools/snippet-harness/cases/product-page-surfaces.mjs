// WP-03 (C80h): main-product, featured-product, buy-buttons, quick-order-list and the pickup availability drawer
// map color_scheme to a DS section surface (data-plt-surface via snippets/_plt-surface.liquid). The bulk quick
// add modal is covered by product-card-quick-add.
//
// Renders the three real sections (schema stripped) on scheme-1 (muted), scheme-2 (base), scheme-4 (inverse),
// scheme-ad2f… (accent), scheme-95e… (info) and the dark gradient scheme (inverse), with the scheme variables of
// layout/theme.liquid (config/settings_data.json colours) placed before theme.css. Static checks: surface on
// every wrapper, with no color-*/gradient class and no painted Shopify gradient (C80kb), alert nested on base.
// Browser checks at 375 and 1440 px: the DS surface wins over the scheme colours, product text reaches 4.5:1 on
// the ground it sits on, the product error is a status alert on a base surface, pickup-availability.js moves the
// surface to the drawer, and nothing overflows. DS inks that already miss 4.5:1 on a light ground outside any
// surface (the accent pink of links) are not held to the ratio on light grounds: they must be exactly that ink.
// Dawn link-styled triggers (size guide, share) take `text-base-content` on solid surfaces only.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'product-page-surfaces';
const money = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;
const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const sectionSource = (name) =>
  read(`sections/${name}.liquid`)
    .replace(/\{% schema %\}[\s\S]*/, '')
    .replace(/\{%-?\s*style\s*-?%\}/g, '<style>')
    .replace(/\{%-?\s*endstyle\s*-?%\}/g, '</style>');

// [scheme id, DS surface, label]
const SCHEMES = [
  ['scheme-1', 'muted', 'muted'],
  ['scheme-2', 'base', 'base'],
  ['scheme-4', 'inverse', 'inverse'],
  ['scheme-ad2f8c43-2813-482e-bb3a-201fafbcf40d', 'accent', 'accent'],
  ['scheme-95e7720f-18c1-4aad-ba85-bed2b4548b6f', 'info', 'info'],
  ['scheme-017ef066-9f36-43bb-9764-26433e015017', 'inverse', 'gradient'],
];

// The variables layout/theme.liquid prints per scheme, before theme.css.
function schemeCss() {
  const {current} = JSON.parse(read('config/settings_data.json').replace(/^\s*\/\*[\s\S]*?\*\//, ''));
  const rgb = (hex) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)).join(',');
  return SCHEMES.map(([id], i) => {
    const s = current.color_schemes[id].settings;
    return `${i ? '' : ':root, '}.color-${id} {
  --color-background: ${rgb(s.background)}; --gradient-background: ${s.background_gradient || s.background};
  --color-foreground: ${rgb(s.text)}; --color-shadow: ${rgb(s.shadow)};
  --color-button: ${rgb(s.button)}; --color-button-text: ${rgb(s.button_label)};
  --color-secondary-button: ${rgb(s.background)}; --color-secondary-button-text: ${rgb(s.secondary_button_label)};
  --color-link: ${rgb(s.secondary_button_label)}; --alpha-link: 1;
  --color-badge-foreground: ${rgb(s.text)}; --color-badge-background: ${rgb(s.background)}; --color-badge-border: ${rgb(s.text)};
  --plt-color-base-100: ${s.background}; --plt-color-base-200: ${s.background}; --plt-color-base-300: ${s.background};
  --plt-color-base-content: ${s.text}; --plt-color-neutral: ${s.text}; --plt-color-neutral-content: ${s.background};
}
.color-${id} { color: rgba(var(--color-foreground), 0.75); background-color: rgb(var(--color-background)); }`;
  }).join('\n');
}

// layout/theme.liquid: Dawn root scale (EX-4) and page width.
const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-heading-scale: 1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --page-width: 160rem; }
  html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%)); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%)); } }
  @media screen and (min-width: 1024px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%)); } }
</style>`;

const variant = {
  id: 901,
  title: 'Red',
  options: ['Red'],
  available: true,
  price: 1999,
  compare_at_price: 2999,
  sku: 'SURF-1',
  quantity_rule: {min: 1, max: null, increment: 1},
  quantity_price_breaks: [],
  store_availabilities: [{pick_up_enabled: true}],
};
const product = {
  id: 9,
  title: 'Surface toy',
  url: '/products/surface-toy',
  vendor: 'Play Love Toys',
  available: true,
  media: [],
  images: [],
  variants: [variant],
  variants_count: 1,
  selected_or_first_available_variant: variant,
  has_only_default_variant: false,
  price: 1999,
  price_min: 1999,
  price_max: 1999,
  compare_at_price: 2999,
  options_with_values: [
    {
      name: 'Size',
      position: 1,
      selected_value: 'S',
      values: [
        {id: 31, name: 'S', available: true, selected: true, swatch: null, product_url: null},
        {id: 32, name: 'L', available: false, selected: false, swatch: null, product_url: null},
      ],
    },
  ],
  description: '<p>Body safe, with a <a href="/pages/guide">care guide</a>.</p>',
  metafields: {reviews: {rating: {value: null}, rating_count: 0}},
};

const block = (type, settings = {}) => ({id: type, type, shopify_attributes: '', settings});
const BLOCKS = [
  block('title', {heading_size: 'h1'}),
  block('price'),
  block('sku', {text_style: 'body'}),
  block('variant_picker', {picker_type: 'button', swatch_shape: 'none'}),
  block('quantity_selector'),
  block('buy_buttons', {show_dynamic_checkout: false, show_gift_card_recipient: false}),
  block('description'),
  block('collapsible_tab', {heading: 'Care', content: '<p>Wash before use.</p>'}),
  block('text', {text: 'Ships discreetly', text_style: 'body'}),
  block('popup', {text: 'Size guide'}),
  block('share', {share_label: 'Share'}),
];

const SETTINGS = {padding_top: 36, padding_bottom: 36, media_size: 'medium', media_position: 'left'};

export default async ({engine}) => {
  engine.registerFilter('money', money);
  engine.registerFilter('money_with_currency', (cents) => `${money(cents)} USD`);
  engine.registerFilter('inline_asset_content', () => '');
  engine.registerFilter('placeholder_svg_tag', () => '<svg></svg>');
  engine.registerFilter('payment_terms', () => '');
  engine.registerFilter('item_count_for_variant', () => 0);
  engine.registerFilter('line_items_for', () => []);
  engine.registerFilter('image_url', () => '');
  engine.registerFilter('stylesheet_tag', (url) => `<link rel="stylesheet" href="${url}">`);

  const globals = (section) => ({section, product, cart: {}, settings: {}, shop: {shipping_policy: {body: ''}}, routes: {}, request: {}});
  const renderSection = (name, section) => engine.parseAndRender(sectionSource(name), {product}, {globals: globals(section)});
  const render = {
    'main-product': (id, color_scheme) =>
      renderSection('main-product', {id, blocks: BLOCKS, settings: {...SETTINGS, color_scheme, gallery_layout: 'stacked', mobile_thumbnails: 'hide'}}),
    'featured-product': (id, color_scheme, overrides = {}) =>
      renderSection('featured-product', {id, blocks: BLOCKS, settings: {...SETTINGS, color_scheme, product, secondary_background: false, ...overrides}}),
    'quick-order-list': (id, color_scheme) =>
      renderSection('quick-order-list', {id, blocks: [], settings: {...SETTINGS, color_scheme, variants_per_page: 50}}),
  };

  const out = [];
  for (const [scheme, surface, label] of SCHEMES) {
    for (const [name, renderIt] of Object.entries(render)) {
      const id = `${name}-${label}`;
      const html = await renderIt(id, scheme);
      // C80kb: the wrappers carry the DS surface and no color-*/gradient class, and paint no Shopify gradient.
      assert.doesNotMatch(html, new RegExp(`color-${scheme}`), `${id}: no color-* class (C80kb)`);
      assert.doesNotMatch(html, /background-image: var\(--gradient-background\)/, `${id}: no wrapper gradient (C80kb)`);
      if (name === 'main-product') {
        assert.match(html, new RegExp(`<product-info[^>]*class="section-${id}-padding"\\s+data-plt-surface="${surface}"`), `${id}: section surface`);
      }
      if (name === 'featured-product') {
        // The section and the box it holds.
        assert.match(html, new RegExp(`<section class="[^"]*"\\s+data-plt-surface="${surface}"`), `${id}: section surface`);
        assert.match(html, new RegExp(`<div class="featured-product [^"]*"\\s+data-plt-surface="${surface}"`), `${id}: box surface`);
      }
      if (name === 'quick-order-list') {
        assert.match(html, new RegExp(`<div\\s+class="quick-order-list-container"\\s+data-plt-surface="${surface}"`), `${id}: section surface`);
      }
      if (name !== 'quick-order-list') {
        assert.match(html, /<div class="rounded-box mb-4" data-plt-surface="base">\s*<div class="d-alert d-alert-error">/, `${id}: alert on base`);
      }
      if (name !== 'quick-order-list') {
        // Dawn link-styled controls take the surface ink only on a solid surface.
        const solid = ['inverse', 'accent', 'info'].includes(surface);
        const triggers = [...html.matchAll(/class="share-button__button(?: hidden)? ?([\w-]*)">/g)].map((match) => match[1]);
        assert.deepEqual(triggers, Array(2).fill(solid ? 'text-base-content' : ''), `${id}: share ink`);
      }
      if (name === 'main-product') {
        // The size guide trigger takes the surface ink only on a solid surface.
        const solid = ['inverse', 'accent', 'info'].includes(surface);
        assert.match(html, new RegExp(`class="product-popup-modal__button link ${solid ? 'text-base-content' : ''}"`), `${id}: popup ink`);
        // Only the product page shows pickup availability.
        assert.match(html, new RegExp(`data-product-page-color-scheme="gradient"\\s+data-product-page-surface="${surface}"`), `${id}: drawer surface (C80kb: trigger carries no color class)`);
      }
      out.push(`<div class="shopify-section section" id="shopify-section-${id}" data-label="${label}" data-surface="${surface}">${html}</div>`);
    }
  }

  // "Secondary background": the outer section carries no color class either (C80kb).
  const secondary = await render['featured-product']('secondary', 'scheme-4', {secondary_background: true});
  assert.match(secondary, /<section class="background-secondary" data-plt-surface="inverse"\s*>/, 'secondary background: no color class on the section');
  assert.match(secondary, /class="featured-product [^"]*"\s+data-plt-surface="inverse"/, 'secondary background: box');

  // Inside the bulk modal the list takes the surface but not the gradient.
  const modal = await engine.parseAndRender("{% render 'quick-order-list', product: product, is_modal: true %}", {product}, {
    globals: globals({id: 'modal', settings: {...SETTINGS, color_scheme: 'scheme-4', variants_per_page: 50}}),
  });
  assert.match(modal, /class="quick-order-list-container"\s+data-plt-surface="inverse"\s*>/, 'modal list');

  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    ${['base', 'muted', 'inverse', 'accent', 'info'].map((surface) => `<div data-plt-surface="${surface}" id="probe-${surface}">x</div>`).join('')}
    <a href="#" id="probe-link">reference link</a>
  </div>`;
  const sheets = ['component-pickup-availability.css', 'a-plt-custom-style.css']
    .map((file) => `<link rel="stylesheet" href="../../../assets/${file}">`)
    .join('');
  // The sections' own scripts are not part of this case; verify() loads pickup-availability.js itself.
  return `${DAWN_ROOT}${sheets}${probes}\n${out.join('\n').replace(/<script src="[^"]*"[^>]*><\/script>/g, '')}`;
};

export async function verify({root}) {
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  const css = schemeCss();
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      const pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      await page.goto(pathToFileURL(harnessOutPath(root, CASE)).href);
      await page.evaluate((text) => {
        const el = document.createElement('style');
        el.textContent = text;
        document.head.prepend(el);
      }, css);
      // Show the product error, as product-form.js does.
      await page.evaluate(() => {
        for (const error of document.querySelectorAll('[data-plt-product-error]')) {
          error.hidden = false;
          error.querySelector('.product-form__error-message').textContent = 'Inventory changed';
        }
      });

      const report = await page.evaluate(() => {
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
          '.product__title h1',
          '.product__title:not(a) > h2',
          '[data-plt-price-current]',
          '.product__sku',
          '.quantity__label > span[aria-hidden]',
          'plt-quantity-selector input',
          '.product__description p',
          '.d-collapse-title h2',
          '.d-collapse-title h3',
          '.product__text',
          '.product-popup-modal__button',
          '.product__view-details',
          '.share-button summary',
          'variant-selects legend',
          'variant-selects input:checked + label',
          '.quick-order-list__table th',
          '.variant-item__name',
          '.quick-order-list__total-items p',
        ].join(',');

        const background = (el) => getComputedStyle(el).backgroundColor;
        const dsLink = getComputedStyle(document.getElementById('probe-link')).color;
        const failures = [];
        const seen = {};
        for (const host of document.querySelectorAll('.shopify-section')) {
          const {label, surface} = host.dataset;
          const expected = background(document.getElementById(`probe-${surface}`));
          // C80kb: wrappers carry no color-* class; check every surface wrapper except the nested base alert.
          for (const wrapper of host.querySelectorAll('[data-plt-surface]')) {
            if (wrapper.closest('[data-plt-product-error]')) continue;
            if (background(wrapper) !== expected) failures.push(`${host.id}: ground ${background(wrapper)} != ${expected}`);
          }
          for (const el of host.querySelectorAll(TEXT)) {
            const box = el.getBoundingClientRect();
            if (box.width < 2 || box.height < 2 || !el.checkVisibility({visibilityProperty: true})) continue;
            seen[label] = (seen[label] ?? 0) + 1;
            const ratio = contrast(el);
            // On a light ground the merchant link colour of these schemes is the DS link ink itself.
            const dsInk = getComputedStyle(el).color === dsLink && luminance(ground(el)) > 0.8;
            if (ratio < 4.5 && !dsInk) {
              failures.push(`${host.id}: ${el.tagName.toLowerCase()}.${el.classList[0] ?? ''} ${ratio.toFixed(2)}:1`);
            }
          }
          const alertHost = host.querySelector('[data-plt-product-error] [data-plt-surface="base"]');
          if (alertHost) {
            if (background(alertHost) !== background(document.getElementById('probe-base'))) {
              failures.push(`${host.id}: alert surface ${background(alertHost)}`);
            }
            if (!alertHost.querySelector('.d-alert-error').checkVisibility()) failures.push(`${host.id}: alert hidden`);
          }
        }
        return {failures: [...new Set(failures)], seen};
      });

      for (const [, , label] of SCHEMES) {
        assert.ok(report.seen[label] >= 15, `${width} ${label}: only ${report.seen[label]} texts measured`);
      }
      assert.deepEqual(report.failures, [], `${width}px: surfaces`);
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2),
        `${width}: horizontal overflow`,
      );

      // The real pickup-availability.js moves the drawer to <body>: it must take the scheme and the surface along.
      await page.evaluate(() => {
        window.fetch = async () => ({
          text: async () => `<div class="shopify-section">
            <pickup-availability-preview><button id="ShowPickupAvailabilityDrawer" type="button">Check other stores</button></pickup-availability-preview>
            <pickup-availability-drawer><div class="pickup-availability-header"><h2>Surface toy</h2>
            <button type="button">Close</button></div></pickup-availability-drawer></div>`,
        });
        const host = document.querySelector('#shopify-section-main-product-inverse pickup-availability');
        for (const other of document.querySelectorAll('pickup-availability')) if (other !== host) other.remove();
        host.setAttribute('available', '');
      });
      await page.addScriptTag({path: path.join(root, 'assets/pickup-availability.js')});
      await page.waitForSelector('body > pickup-availability-drawer[data-plt-surface="inverse"]', {state: 'attached'});
      assert.equal(
        await page.evaluate(() => getComputedStyle(document.querySelector('body > pickup-availability-drawer')).backgroundColor),
        await page.evaluate(() => getComputedStyle(document.getElementById('probe-inverse')).backgroundColor),
        `${width}: drawer ground`,
      );
      assert.deepEqual(pageErrors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
