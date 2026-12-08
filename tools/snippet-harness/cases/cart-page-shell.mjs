// WP-07 (C50): the cart page (sections/main-cart-items.liquid + sections/main-cart-footer.liquid) on DS anatomy.
//
// Renders both real sections (schema stripped) as Shopify stacks them in templates/cart.json, under the Dawn root
// font scale, with base.css in the legacy layer and a-plt-custom-style.css unlayered (both as in layout/theme.liquid):
// a cart with two lines (one with an image, one without, a variant and a sale line), the empty cart, and a
// cart-level discount with the cart note. Markup: no Dawn page-width / h1 / cart-page-shell hooks; the lines are a
// `plt-cart-lines` list of <plt-cart-line> inside form#cart (the form the note and the checkout button target);
// translated remove label; the footer renders the DS CartSummary (ds-cart-summary) with the Shopify checkout button
// (`button#checkout[type=submit][name=checkout][form=cart]`), the estimated total in [data-cart-total] and the
// Section Rendering hooks ([data-cart-fragment], [data-cart-footer]). At 375 and 1440 px: the title, the lines and
// the summary share one column; the DS line list is unstyled with its 16px gap (the DS 1rem, compiled to px since EX-4; no theme margin on top); the title
// and empty text use the DS type scale; the checkout button fills the summary; the cart lines upgrade to the web
// component; no horizontal overflow and no page errors.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {Drop} from 'liquidjs';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'cart-page-shell';
const money = (cents) => `$${(Number(cents) / 100).toFixed(2)}`;

const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --font-scale-widescreen: 1.2; --font-scale-fullhd: 1.3; --page-width: 160rem; }
  html { font-size: calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%); } }
  @media screen and (min-width: 1024px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%); } }
  @media screen and (min-width: 1216px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-widescreen) * 62.5%); } }
</style>`;

const DAWN_HOOKS =
  /class="[^"]*(?<![\w-])(?:page-width|h[0-6]|cart-page[\w-]*|cart__[\w-]+|cart-items|totals[\w-]*|discounts[\w-]*|button|button--[\w-]+|field[\w-]*|link|underlined-link)(?=[\s"])/;

/** Shopify's CartDrop compares `== empty` by its lines. */
class CartDrop extends Drop {
  constructor(data) {
    super();
    Object.assign(this, data);
  }
  valueOf() {
    return this.items;
  }
}

const photo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" fill="#e8e2d9"/></svg>',
)}`;

const line = (overrides) => ({
  key: '41001:1',
  product: {title: 'Harness product', has_only_default_variant: true},
  variant: {title: 'Default Title'},
  url: '/products/harness',
  image: {alt: 'Harness product photo', width: 160, height: 160, src: photo},
  quantity: 1,
  final_line_price: 2499,
  original_line_price: 2499,
  ...overrides,
});

const CARTS = {
  lines: new CartDrop({
    item_count: 3,
    total_price: 6497,
    note: '',
    duties_included: false,
    taxes_included: true,
    cart_level_discount_applications: [],
    items: [
      line({}),
      line({
        key: '41002:1',
        product: {title: 'Second item with a much longer product title for the line', has_only_default_variant: false},
        variant: {title: 'Purple / One size'},
        url: '/products/second',
        image: null,
        quantity: 2,
        final_line_price: 3998,
        original_line_price: 4998,
      }),
    ],
  }),
  empty: new CartDrop({
    item_count: 0,
    total_price: 0,
    note: '',
    duties_included: false,
    taxes_included: false,
    cart_level_discount_applications: [],
    items: [],
  }),
  discount: new CartDrop({
    item_count: 1,
    total_price: 1999,
    note: 'Gift wrap, please',
    duties_included: true,
    taxes_included: false,
    cart_level_discount_applications: [{title: 'WELCOME10', total_allocated_amount: 500}],
    items: [line({final_line_price: 1999, original_line_price: 2499})],
  }),
};

export default async ({engine}) => {
  engine.registerFilter('money', money);
  engine.registerFilter('money_with_currency', (cents) => `${money(cents)} USD`);
  engine.registerFilter('image_url', (img) => (img?.src ? img.src : ''));
  engine.registerFilter('json', (v) => JSON.stringify(v));
  engine.registerFilter('escape', (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;'),
  );

  const root = process.cwd();
  // R5, R6, R7, R8: the Dawn cart sheets are retired from the theme, not merely unused by these sections.
  assertRetiredAsset(root, 'component-cart.css');
  assertRetiredAsset(root, 'component-cart-items.css');
  assertRetiredAsset(root, 'component-totals.css');
  assertRetiredAsset(root, 'component-discounts.css');
  // R18: the Dawn cart page script is retired and nothing renders its elements (plt-cart-drawer-bridge.js owns the lines).
  assertRetiredAsset(root, 'cart.js');
  for (const dir of ['assets', 'blocks', 'layout', 'sections', 'snippets', 'templates']) {
    for (const file of fs.readdirSync(path.join(root, dir), {recursive: true})) {
      if (!/\.(?:liquid|json|js)$/.test(file)) continue;
      const source = fs.readFileSync(path.join(root, dir, file), 'utf8');
      assert.doesNotMatch(source, /<cart-(?:items|remove-button|note)\b/, `${dir}/${file} must not render the Dawn cart elements`);
    }
  }
  const read = (file) => fs.readFileSync(path.join(root, file), 'utf8').replace(/\{% schema %\}[\s\S]*/, '');
  const items = read('sections/main-cart-items.liquid');
  const footer = read('sections/main-cart-footer.liquid');

  const shop = {shipping_policy: {body: 'Policy', url: '/policies/shipping-policy'}};
  const routes = {cart_url: '/cart', all_products_collection_url: '/collections/all'};
  const render = async (cart, extra = {}) => {
    const ctx = {cart, shop, routes, settings: {show_cart_note: false}, additional_checkout_buttons: false, ...extra};
    return {
      items: await engine.parseAndRender(items, ctx),
      footer: await engine.parseAndRender(footer, ctx),
    };
  };

  const html = {
    lines: await render(CARTS.lines),
    empty: await render(CARTS.empty),
    discount: await render(CARTS.discount, {
      settings: {show_cart_note: true},
      additional_checkout_buttons: true,
      content_for_additional_checkout_buttons: '<div data-harness="dynamic-checkout">Shop Pay</div>',
    }),
  };

  for (const [id, out] of Object.entries(html)) {
    const both = out.items + out.footer;
    assert.doesNotMatch(both, DAWN_HOOKS, `${id}: Dawn class hook`);
    assert.doesNotMatch(both, /(?:section|component)-[\w-]+\.css|<style\b/, `${id}: Dawn sheet or inline style`);
    assert.match(out.items, /<div\s+class="mx-auto max-w-3xl py-3 px-3"\s+data-cart-fragment\s*>/, `${id}: items fragment`);
    assert.match(out.items, /<h1 class="m-0 theme-headline-sm">\s*Your cart\s*<\/h1>/, `${id}: title`);
    assert.match(out.items, /href="\/collections\/all"[^>]*>\s*Continue shopping/, `${id}: continue shopping`);
    assert.match(out.footer, /data-cart-footer\s+class="mx-auto max-w-3xl py-3 px-3"/, `${id}: footer hook`);
  }

  // Lines: form#cart (note and checkout target it) around a DS line list; one <plt-cart-line> per Shopify line.
  const {items: linesItems, footer: linesFooter} = html.lines;
  assert.match(linesItems, /<form action="\/cart" method="post" id="cart">\s*<ul class="plt-cart-lines">/, 'lines: cart form');
  assert.equal((linesItems.match(/<plt-cart-line\b/g) ?? []).length, 2, 'lines: one plt-cart-line per line');
  assert.match(linesItems, /&quot;remove&quot;:&quot;Remove&quot;/, 'lines: translated remove label');
  assert.match(linesItems, /&quot;compareAtPrice&quot;:&quot;\$49\.98&quot;/, 'lines: compare-at line price');
  assert.match(linesItems, /&quot;variantTitle&quot;:&quot;Purple \/ One size&quot;/, 'lines: variant title');
  assert.doesNotMatch(linesFooter, /\shidden\b/, 'lines: footer hidden');

  // Footer: DS CartSummary with the Shopify checkout contract.
  assert.match(
    linesFooter,
    /<aside\s+class="d-card bg-base-100 theme-bordered theme-elevated plt-cart-summary"\s*>\s*<div class="d-card-body">\s*<h2 class="d-card-title theme-headline-sm">Order summary<\/h2>/,
    'summary: anatomy',
  );
  assert.match(
    linesFooter,
    /<div class="plt-cart-summary__row theme-label-bold">\s*<span>Estimated total<\/span>\s*<span data-cart-total>\$64\.97 USD<\/span>/,
    'summary: total row',
  );
  assert.match(linesFooter, /<p class="theme-meta">\s*Taxes included\. Discounts and <a href="\/policies\/shipping-policy">shipping<\/a>/, 'summary: tax note with the policy link');
  const checkout = linesFooter.match(/<button\s[^>]*id="checkout"[^>]*>([\s\S]*?)<\/button>/);
  assert.ok(checkout, 'summary: checkout button');
  for (const attr of ['type="submit"', 'name="checkout"', 'form="cart"', 'class="d-btn d-btn-primary d-btn-block theme-bordered theme-elevated theme-label-bold"']) {
    assert.ok(checkout[0].includes(attr), `summary: checkout ${attr}`);
  }
  assert.doesNotMatch(checkout[0], /\sdisabled\b/, 'summary: checkout disabled with lines');
  assert.equal(checkout[1].trim(), 'Check out', 'summary: checkout label');
  assert.match(linesFooter, /<form action="\/cart" method="post">\s*<label for="cart-discount-code"[^>]*>Discount code<\/label>\s*<div class="d-join flex w-full">\s*<input[^>]*name="discount"[^>]*id="cart-discount-code"[^>]*class="d-input d-join-item w-full"/, 'summary: labelled discount form');
  assert.doesNotMatch(linesFooter, /Cart-note|data-harness="dynamic-checkout"/, 'summary: note or extra buttons off by setting');

  // Empty cart: Dawn's empty message and link, footer hidden and checkout disabled, no cart form.
  assert.match(html.empty.items, /<p class="theme-body-lg mb-4">\s*Your cart is empty\s*<\/p>/, 'empty: message');
  assert.doesNotMatch(html.empty.items, /id="cart"|plt-cart-line/, 'empty: cart form');
  assert.match(html.empty.footer, /data-cart-footer\s+class="[^"]*"\s+hidden/, 'empty: footer hidden');
  assert.match(html.empty.footer, /id="checkout"[^>]*\sdisabled/, 'empty: checkout disabled');
  assert.match(html.empty.footer, /Taxes, discounts and <a href="\/policies\/shipping-policy">shipping<\/a>/, 'empty: tax note');

  // Cart-level discount, cart note and dynamic checkout buttons.
  const discount = html.discount.footer;
  assert.match(discount, /<textarea\s+class="d-textarea box-border w-full"\s+name="note"\s+form="cart"\s+id="Cart-note"[^>]*>Gift wrap, please<\/textarea>/, 'discount: cart note');
  assert.match(discount, /<h2 class="d-card-title theme-headline-sm">Order summary<\/h2>\s*<div>\s*<h3[^>]*>Discounts applied<\/h3>/, 'discount: applied list inside the summary');
  assert.match(discount, /<span>WELCOME10<\/span>[\s\S]*−\$5\.00/, 'discount: title and amount');
  assert.doesNotMatch(discount, /name="discount"/, 'discount: code form while a discount applies');
  assert.match(discount, /Duties included\. Taxes, discounts and <a href="\/policies\/shipping-policy">shipping<\/a>/, 'discount: duties note');
  assert.match(
    discount,
    /<div class="d-card-actions"><button[\s\S]*?id="checkout"[\s\S]*?<\/button><div class="w-full">\s*<div data-harness="dynamic-checkout">/,
    'discount: dynamic checkout buttons after the checkout action',
  );

  const sheet = (file, layered) => {
    const css = fs.readFileSync(path.join(root, 'assets', file), 'utf8');
    return `<style data-source="${file}">${layered ? `@layer legacy {${css}}` : css}</style>`;
  };
  // Shopify wraps each section in <div id="shopify-section-<id>" class="shopify-section">.
  const page = (id, title, out) =>
    `<div class="case" data-case="${id}"><h3>${title}</h3>` +
    `<div id="shopify-section-${id}-items" class="shopify-section">${out.items}</div>` +
    `<div id="shopify-section-${id}-footer" class="shopify-section">${out.footer}</div></div>`;

  return `${DAWN_ROOT}${sheet('a-plt-custom-style.css', false)}
    ${page('lines', 'Two lines (sale, variant, no image)', html.lines)}
    ${page('empty', 'Empty cart', html.empty)}
    ${page('discount', 'Cart-level discount, note and dynamic checkout', html.discount)}`;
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
      await tab.waitForFunction(() => customElements.get('plt-cart-line') && document.querySelector('plt-cart-line article'));
      const at = `${width}px`;

      const result = await tab.evaluate(() => {
        const px = (el, prop) => Number.parseFloat(getComputedStyle(el)[prop]);
        const probe = (cls) => {
          const el = document.createElement('span');
          el.className = cls;
          document.body.append(el);
          const size = px(el, 'fontSize');
          el.remove();
          return size;
        };
        const box = (el) => el.getBoundingClientRect();
        const lines = document.querySelector('[data-case="lines"]');
        const list = lines.querySelector('ul.plt-cart-lines');
        const items = [...list.children];
        const title = lines.querySelector('h1');
        const summary = lines.querySelector('aside.plt-cart-summary');
        const checkout = summary.querySelector('#checkout');
        const empty = document.querySelector('[data-case="empty"]');
        return {
          headline: probe('theme-headline-sm'),
          body: probe('theme-body-lg'),
          title: {size: px(title, 'fontSize'), left: box(title).left},
          list: {
            style: getComputedStyle(list).listStyleType,
            margin: getComputedStyle(list).margin,
            padding: getComputedStyle(list).padding,
            gap: px(list, 'rowGap'),
            marginTop: px(items[1], 'marginTop'),
            gapBetween: box(items[1]).top - box(items[0]).bottom,
            left: box(list).left,
            width: box(list).width,
            upgraded: [...list.querySelectorAll('plt-cart-line')].every((el) => el.querySelector('article.plt-cart-line plt-quantity-selector')),
            remove: [...list.querySelectorAll('.plt-cart-line__remove')].map((b) => b.getAttribute('aria-label')),
          },
          summary: {
            display: getComputedStyle(summary).display,
            left: box(summary).left,
            width: box(summary).width,
            checkout: box(checkout).width,
            body: (() => {
              const body = summary.querySelector('.d-card-body');
              return body.clientWidth - px(body, 'paddingLeft') - px(body, 'paddingRight');
            })(),
            checkoutBg: getComputedStyle(checkout).backgroundColor,
            total: summary.querySelector('[data-cart-total]').textContent.trim(),
          },
          note: (() => {
            const scope = document.querySelector('[data-case="discount"]');
            const note = box(scope.querySelector('#Cart-note'));
            const card = box(scope.querySelector('aside.plt-cart-summary'));
            return {left: note.left - card.left, right: note.right - card.right};
          })(),
          emptyText: px(empty.querySelector('p.theme-body-lg'), 'fontSize'),
          emptyFooter: empty.querySelector('[data-cart-footer]').getBoundingClientRect().height,
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        };
      });

      assert.equal(result.title.size, result.headline, `${at}: title on the DS headline scale`);
      assert.equal(result.emptyText, result.body, `${at}: empty text on the DS body scale`);
      assert.equal(result.list.style, 'none', `${at}: list bullets`);
      assert.equal(result.list.margin, '0px', `${at}: list margin`);
      assert.equal(result.list.padding, '0px', `${at}: list padding`);
      assert.ok(Math.abs(result.list.gap - 16) < 0.5, `${at}: DS line gap ${result.list.gap}px (want the DS 16px)`);
      assert.equal(result.list.marginTop, 0, `${at}: theme margin between lines`);
      assert.ok(Math.abs(result.list.gapBetween - result.list.gap) < 1, `${at}: lines ${result.list.gapBetween}px apart`);
      assert.ok(result.list.upgraded, `${at}: plt-cart-line did not upgrade`);
      assert.deepEqual(
        result.list.remove,
        ['Remove: Harness product', 'Remove: Second item with a much longer product title for the line'],
        `${at}: remove buttons`,
      );
      assert.equal(result.summary.display !== 'none', true, `${at}: summary hidden`);
      assert.ok(Math.abs(result.summary.left - result.list.left) <= 1, `${at}: summary and lines in one column (${result.summary.left} vs ${result.list.left})`);
      assert.ok(Math.abs(result.summary.width - result.list.width) <= 1, `${at}: summary ${result.summary.width}px, lines ${result.list.width}px`);
      assert.ok(Math.abs(result.summary.checkout - result.summary.body) <= 1, `${at}: checkout ${result.summary.checkout}px in a ${result.summary.body}px card body content box`);
      assert.notEqual(result.summary.checkoutBg, 'rgba(0, 0, 0, 0)', `${at}: checkout without the primary fill`);
      assert.equal(result.summary.total, '$64.97 USD', `${at}: total`);
      assert.ok(Math.abs(result.note.left) <= 1 && Math.abs(result.note.right) <= 1, `${at}: cart note ${JSON.stringify(result.note)} off the summary edges`);
      assert.equal(result.emptyFooter, 0, `${at}: empty cart footer visible`);
      assert.equal(result.overflow, false, `${at}: horizontal page overflow`);
      assert.deepEqual(errors, [], `${at}: page errors`);
      await tab.close();
    }
  } finally {
    await browser.close();
  }
}
