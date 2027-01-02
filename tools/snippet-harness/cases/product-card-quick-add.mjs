// WP-05 (C32): card-product quick add `standard` on the DS — one variant adds from the card with the DS
// button (product-form contract), several variants or quantity rules open the DS Quick View
// (snippets/plt-quick-view.liquid + <plt-quick-view>) whose body assets/plt-quick-view-bridge.js fills with
// the product page's product-info. `bulk` stays Dawn.
//
// verify() loads the real product-form.js and plt-quick-view-bridge.js (Dawn globals stubbed), mocks the
// product page and /cart/add, and checks at 375 and 1440 px: DS buttons in the card actions, the trigger's
// link / accessible name, open by click and keyboard, the Dawn preprocessing of the injected product-info,
// focus, Escape and backdrop close with focus return, a fresh body on reopen, and add to cart from the
// card and from the quick view (dialog closes, then the cart drawer host renders).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'product-card-quick-add';
const SECTION = 'harness-quick-add';

const money = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;

const media = (alt = 'Product photo') => ({
  alt,
  src: 'https://cdn.shopify.com/s/files/1/0533/2089/files/placeholder-images-product-1_large.png',
  width: 600,
  height: 600,
});

const singleVariant = {
  id: 2001,
  title: 'Single-variant toy',
  url: '/products/single',
  vendor: 'Play Love Toys',
  available: true,
  price: 3499,
  price_min: 3499,
  price_max: 3499,
  compare_at_price: null,
  price_varies: false,
  compare_at_price_varies: false,
  quantity_price_breaks_configured: false,
  variants_count: 1,
  featured_media: media(),
  selected_or_first_available_variant: {
    id: 9101,
    price: 3499,
    compare_at_price: null,
    available: true,
    quantity_rule: {min: 1, max: null, increment: 1},
    quantity_price_breaks: [],
  },
  metafields: {reviews: {rating: {value: null}, rating_count: 0}},
};

const multiVariant = {
  ...singleVariant,
  id: 2002,
  title: 'Multi-variant toy',
  url: '/products/multi',
  variants_count: 3,
};

const quantityRules = {
  ...singleVariant,
  id: 2003,
  title: 'Pack of six',
  url: '/products/pack',
  selected_or_first_available_variant: {
    ...singleVariant.selected_or_first_available_variant,
    id: 9103,
    quantity_rule: {min: 6, max: null, increment: 6},
  },
};

const soldOut = {
  ...singleVariant,
  id: 2004,
  title: 'Sold out toy',
  url: '/products/sold-out',
  available: false,
  selected_or_first_available_variant: {...singleVariant.selected_or_first_available_variant, id: 9104, available: false},
};

// The product page the bridge fetches: Dawn product-info of main-product (section `template--main`).
const PRODUCT_PAGE = `<!doctype html><html><head><title>Multi-variant toy</title></head><body><main>
<product-info id="MainProduct-template--main" class="section-template--main-padding"
  data-section="template--main" data-product-id="2002" data-update-url="true" data-url="/products/multi">
  <div class="product grid grid--1-col grid--2-col-tablet">
    <div class="product__media-wrapper"><ul id="Slider-Gallery-template--main"><li id="Slide-template--main-1">photo</li></ul></div>
    <div class="product__info-wrapper" id="ProductInfo-template--main">
      <div class="product__title"><h1 class="theme-headline-lg">Multi-variant toy</h1><a href="/products/multi" class="product__title"><h2 class="theme-headline-lg">Multi-variant toy</h2></a></div>
      <div id="price-template--main">$34.99</div>
      <div class="plt-faq quick-add-hidden" id="description-template--main">Description</div>
      <pickup-availability>Pickup</pickup-availability>
      <product-modal id="ProductModal-template--main"></product-modal>
      <product-form data-section-id="template--main">
        <div data-plt-product-error role="alert" hidden><div class="d-alert d-alert-error"><span class="product-form__error-message"></span></div></div>
        <form id="product-form-template--main" method="post" action="/cart/add">
          <input type="hidden" name="id" value="9202" class="product-variant-id">
          <button id="ProductSubmitButton-template--main" type="submit" name="add" class="product-form__submit d-btn d-btn-block d-btn-primary">
            <span>Add to cart</span><div class="loading__spinner hidden static"></div>
          </button>
        </form>
      </product-form>
      <a href="/products/multi" class="link product__view-details animate-arrow">View full details</a>
    </div>
  </div>
</product-info></main></body></html>`;

// layout/theme.liquid root: Dawn box sizing and the Dawn root font scale (the DS sizes are in rem).
const DAWN_ROOT = `<style data-harness="dawn-root">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --font-scale-widescreen: 1.2; --font-scale-fullhd: 1.3; }
  *, *::before, *::after { box-sizing: inherit; }
  html { box-sizing: border-box; font-size: calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%); } }
  @media screen and (min-width: 1024px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%); } }
  @media screen and (min-width: 1216px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-widescreen) * 62.5%); } }
  @media screen and (min-width: 1408px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-fullhd) * 62.5%); } }
</style>`;

const DAWN_QUICK_ADD = /modal-opener|quick-add-modal|quick-add__submit|button--(?:secondary|full-width)|no-js-hidden|card--horizontal__quick-add|product-form__error-message-wrapper/;

export default async ({engine}) => {
  // R10: the Dawn progress bar sheet is retired; the bulk quick add progress bar keeps the base.css rules.
  assertRetiredAsset(process.cwd(), 'component-progress-bar.css');
  assert.match(
    fs.readFileSync(path.join(process.cwd(), 'assets/base.css'), 'utf8'),
    /\.progress-bar-value \{[^}]*animation: indeterminateAnimation/,
    'base.css must keep the progress bar rules used by snippets/progress-bar.liquid',
  );
  // R17: the Dawn quick add modal script is retired and nothing renders its element; bulk keeps modal-dialog / bulk-modal.
  assertRetiredAsset(process.cwd(), 'quick-add.js');
  for (const dir of ['blocks', 'layout', 'sections', 'snippets', 'templates']) {
    for (const file of fs.readdirSync(path.join(process.cwd(), dir), {recursive: true})) {
      if (!/\.(?:liquid|json)$/.test(file)) continue;
      const source = fs.readFileSync(path.join(process.cwd(), dir, file), 'utf8');
      assert.ok(!source.includes('<quick-add-modal'), `${dir}/${file} must not render <quick-add-modal>`);
    }
  }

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
    return `<img src="${url}" alt="${alt}" loading="lazy">`;
  });
  engine.registerFilter('inline_asset_content', () => '<svg aria-hidden="true"></svg>');
  engine.registerFilter('placeholder_svg_tag', () => '');

  const data = {
    settings: {currency_code_enabled: false},
    section: {id: SECTION},
    singleVariant,
    multiVariant,
    quantityRules,
    soldOut,
  };
  const card = (product, quickAdd = 'standard') =>
    engine.parseAndRender(
      `{% render 'card-product', card_product: ${product}, quick_add: '${quickAdd}', section_id: section.id %}`,
      data,
    );

  const single = await card('singleVariant');
  const multi = await card('multiVariant');
  const rules = await card('quantityRules');
  const sold = await card('soldOut');
  const bulk = await card('multiVariant', 'bulk');

  // Single variant: product-form + DS button, the buy-buttons contract.
  assert.match(single, /<product-form data-section-id="harness-quick-add">/);
  assert.match(single, /<div data-plt-product-error role="alert" hidden>\s*<div class="d-alert d-alert-error mb-4">/);
  assert.match(single, /<form id="quick-add-harness-quick-add2001" class="form" novalidate="novalidate" data-type="add-to-cart-form"/);
  assert.match(single, /name="id"\s+value="9101"\s+class="product-variant-id"/);
  assert.match(
    single,
    /id="quick-add-harness-quick-add2001-submit"\s+type="submit"\s+name="add"\s+class="d-btn d-btn-outline theme-bordered theme-elevated theme-label-bold"\s+aria-labelledby="quick-add-harness-quick-add2001-submit title-harness-quick-add-2001"/,
  );
  assert.match(single, /<span class="sold-out-message hidden">/);
  assert.match(single, /class="loading__spinner hidden static"/);
  assert.match(sold, /id="quick-add-harness-quick-add2004-submit"[^>]*disabled/);
  assert.match(sold, /name="id"\s+value="9104"\s+class="product-variant-id"\s+disabled/);

  // Several variants / quantity rules: DS Quick View with the Dawn trigger contract.
  for (const [out, product] of [
    [multi, multiVariant],
    [rules, quantityRules],
  ]) {
    const id = `quick-add-${SECTION}${product.id}-submit`;
    assert.match(out, new RegExp(`<plt-quick-view id="QuickView-${SECTION}-${product.id}">`));
    assert.match(
      out,
      new RegExp(
        `<a class="d-btn d-btn-outline theme-bordered theme-elevated theme-label-bold" href="${product.url}" data-quick-view-open id="${id}" aria-haspopup="dialog" aria-labelledby="${id} title-${SECTION}-${product.id}" data-product-url="${product.url}">Choose options</a>`,
      ),
    );
    assert.match(out, new RegExp(`<dialog class="d-modal" aria-label="Choose options for ${product.title}">`));
    assert.match(out, new RegExp(`<div data-plt-quick-view-body data-product-url="${product.url}" aria-busy="true"`));
    assert.match(out, new RegExp(`<a class="d-link d-link-hover theme-label-bold" href="${product.url}">View full details</a>`));
    assert.equal((out.match(/data-quick-view-open/g) || []).length, 1, 'one trigger');
    assert.doesNotMatch(out, /<script/, 'bundle comes from theme.liquid (script_url none)');
  }

  for (const [name, out] of Object.entries({single, multi, rules, sold})) {
    assert.doesNotMatch(out, DAWN_QUICK_ADD, `${name}: Dawn quick add markup`);
    assert.doesNotMatch(out, /component-volume-pricing\.css|quick-order-list\.css|quantity-popover\.css/, `${name}: bulk sheets`);
  }

  // Bulk stays Dawn (quick order list modal), with its sheets.
  assert.match(bulk, /<modal-opener[\s\S]*<modal-dialog[\s\S]*<bulk-modal/);
  assert.match(bulk, /component-volume-pricing\.css[\s\S]*quick-order-list\.css[\s\S]*quantity-popover\.css/);
  assert.doesNotMatch(bulk, /plt-quick-view/);
  // C80h: the bulk modal panel takes the DS surface of the section's color scheme (no gradient image: Dawn
  // paints it a solid colour). C80kb: no color-* class anywhere. Without a scheme there is no surface.
  assert.doesNotMatch(bulk, /data-plt-surface/, 'bulk modal without a scheme');
  const themed = await engine.parseAndRender(
    `{% render 'card-product', card_product: multiVariant, quick_add: 'bulk', section_id: section.id %}`,
    data,
    {globals: {section: {id: SECTION, settings: {color_scheme: 'scheme-4'}}}},
  );
  assert.match(themed, /class="quick-add-modal"/);
  assert.doesNotMatch(themed, /color-scheme-4/, 'C80kb: no color-* class on the modal');
  assert.match(
    themed,
    /class="quick-add-modal__content-info quick-add-modal__content-info--bulk"\s+data-plt-surface="inverse"\s*>/,
    'bulk modal panel surface',
  );

  const cell = (id, html) =>
    `<div class="harness-product-card-cell" id="${id}" style="width:16rem;max-width:100%">${html}</div>`;

  return `${DAWN_ROOT}
    <section class="case"><h3>Quick add — one variant (DS button)</h3>
      <div class="row">${cell('cell-single', single)}${cell('cell-sold', sold)}</div></section>
    <section class="case"><h3>Quick add — several variants / quantity rules (DS Quick View)</h3>
      <div class="row">${cell('cell-multi', multi)}${cell('cell-rules', rules)}</div></section>
    <template id="product-page">${PRODUCT_PAGE}</template>`;
};

export async function verify({root}) {
  const productForm = fs.readFileSync(path.join(root, 'assets/product-form.js'), 'utf8');
  const bridge = fs.readFileSync(path.join(root, 'assets/plt-quick-view-bridge.js'), 'utf8');
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(pathToFileURL(harnessOutPath(root, CASE)).href);
      await page.waitForFunction(() => customElements.get('plt-quick-view'));

      // Dawn globals product-form.js uses (global.js / pubsub.js / _global-constants are not loaded here).
      await page.evaluate(() => {
        window.__requests = [];
        window.__rendered = [];
        window.routes = {cart_add_url: '/cart/add', cart_url: '/cart'};
        window.PUB_SUB_EVENTS = {cartUpdate: 'cart-update', cartError: 'cart-error'};
        window.publish = () => Promise.resolve();
        window.fetchConfig = () => ({method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/javascript'}});
        window.CartPerformance = {createStartingMarker: () => 0, measureFromMarker() {}, measureFromEvent() {}, measure: (_n, fn) => fn()};
        window.PltCartDrawerHost = {
          getSectionsToRender: () => [],
          setActiveElement: (element) => (window.__activeElement = element?.id ?? null),
          renderContents: (response) => window.__rendered.push(response.id),
        };
        window.fetch = async (url, options = {}) => {
          window.__requests.push(String(url));
          if (String(url).includes('/cart/add')) {
            const id = options.body?.get?.('id');
            return new Response(JSON.stringify({id: Number(id), quantity: 1}), {headers: {'Content-Type': 'application/json'}});
          }
          await new Promise((resolve) => setTimeout(resolve, 50));
          return new Response(document.getElementById('product-page').innerHTML, {headers: {'Content-Type': 'text/html'}});
        };
      });
      await page.addScriptTag({content: productForm});
      await page.addScriptTag({content: bridge});

      // Card actions: DS buttons laid out by the DS card actions (no Dawn full-width quick add button).
      const layout = await page.evaluate(() => {
        const box = (el) => el.getBoundingClientRect();
        const s = (el) => getComputedStyle(el);
        const pick = (cell) => {
          const root = document.getElementById(cell);
          const button = root.querySelector('[data-quick-view-open], button[name="add"]');
          const actions = button.closest('.plt-media-card__actions');
          const b = box(button);
          const a = box(actions);
          return {
            inside: b.width > 40 && b.left >= a.left - 1 && b.right <= a.right + 1,
            height: Math.round(b.height),
            radius: s(button).borderTopLeftRadius,
            border: s(button).borderTopStyle,
            fontSize: parseFloat(s(button).fontSize),
            display: s(button).display,
            dialogOpen: root.querySelector('dialog')?.open ?? null,
          };
        };
        return {single: pick('cell-single'), multi: pick('cell-multi'), rules: pick('cell-rules')};
      });
      for (const [name, value] of Object.entries(layout)) {
        assert(value.inside, `${width} ${name}: button inside the card actions (${JSON.stringify(value)})`);
        assert.equal(value.border, 'solid', `${width} ${name}: DS outline button`);
        assert(value.fontSize >= 14, `${width} ${name}: CTA label at least 14px under the Dawn root scale (${value.fontSize})`);
        assert.notEqual(value.display, 'none', `${width} ${name}: visible`);
      }
      assert.equal(layout.multi.dialogOpen, false);
      assert.deepEqual(
        [layout.multi.radius, layout.multi.height],
        [layout.single.radius, layout.single.height],
        `${width}: both quick add modes share the DS button`,
      );

      const trigger = page.getByRole('link', {name: 'Choose options Multi-variant toy'});
      assert.equal(await trigger.count(), 1, `${width}: trigger name includes the product title`);
      assert.equal(await trigger.getAttribute('href'), '/products/multi', 'no-JS path: product page');
      assert.equal(await trigger.getAttribute('aria-haspopup'), 'dialog');

      const state = () =>
        page.evaluate(() => {
          const root = document.getElementById('QuickView-harness-quick-add-2002');
          const dialog = root.querySelector('dialog');
          const body = root.querySelector('[data-plt-quick-view-body]');
          const info = body.querySelector('product-info');
          const box = dialog.querySelector('.d-modal-box').getBoundingClientRect();
          return {
            open: dialog.open,
            hostOpen: root.open,
            busy: body.getAttribute('aria-busy'),
            infoId: info?.id ?? null,
            section: info?.dataset.section ?? null,
            original: info?.dataset.originalSection ?? null,
            updateUrl: info?.dataset.updateUrl ?? null,
            priceId: Boolean(body.querySelector('#price-quickadd-template--main')),
            submitId: Boolean(body.querySelector('#ProductSubmitButton-quickadd-template--main')),
            h1: dialog.querySelectorAll('h1').length,
            titleLink: body.querySelector('.product__title > h2 > a')?.getAttribute('href') ?? null,
            titleText: body.querySelector('.product__title')?.textContent.trim() ?? null,
            removed: body.querySelectorAll('.quick-add-hidden, pickup-availability, product-modal').length,
            galleryRole: body.querySelector('[id^="Slider-Gallery"]')?.getAttribute('role') ?? null,
            focusInside: dialog.contains(document.activeElement),
            focusId: document.activeElement?.id ?? null,
            boxInside: box.left >= 0 && box.right <= window.innerWidth + 1,
            bodyOverflow: getComputedStyle(document.documentElement).overflow + '/' + getComputedStyle(document.body).overflow,
            requests: window.__requests.slice(),
          };
        });

      // Open by click: dialog first, then the product-info body.
      await trigger.click();
      await page.waitForFunction(() => document.querySelector('#QuickView-harness-quick-add-2002 product-info'));
      let open = await state();
      assert.equal(open.open, true, `${width}: dialog open`);
      assert.equal(open.hostOpen, true);
      assert.equal(open.busy, 'false');
      assert.equal(open.infoId, 'MainProduct-quickadd-template--main', 'section ids prefixed');
      assert.equal(open.section, 'quickadd-template--main');
      assert.equal(open.original, 'template--main', 'variant renders keep the real section');
      assert.equal(open.updateUrl, 'false', 'no URL switching from the quick view');
      assert(open.priceId && open.submitId, 'inner ids prefixed');
      assert.equal(open.h1, 0, 'no page h1 inside the quick view');
      assert.equal(open.titleLink, '/products/multi', 'title links to the product page');
      assert.equal(open.titleText, 'Multi-variant toy');
      assert.equal(open.removed, 0, 'pickup availability, media modal and quick-add-hidden blocks removed');
      assert.equal(open.galleryRole, 'presentation');
      assert.equal(open.focusInside, true, `${width}: focus moves into the dialog`);
      assert(open.boxInside, `${width}: modal box inside the viewport`);
      assert.deepEqual(open.requests, ['/products/multi']);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2), true, `${width}: horizontal overflow`);

      // Escape closes, focus returns to the trigger, the body goes back to its loading state.
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => document.getElementById('QuickView-harness-quick-add-2002').open === false);
      let closed = await state();
      assert.equal(closed.infoId, null, 'body reset on close');
      assert.equal(closed.busy, 'true');
      assert.equal(closed.focusId, 'quick-add-harness-quick-add2002-submit', `${width}: focus back on the trigger`);

      // Keyboard: Enter on the focused trigger opens it again, with a fresh request.
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('#QuickView-harness-quick-add-2002 product-info'));
      open = await state();
      assert.equal(open.open, true, `${width}: Enter opens`);
      assert.equal(open.requests.length, 2, 'fresh body on reopen');

      // Backdrop closes.
      await page.mouse.click(5, 5);
      await page.waitForFunction(() => document.getElementById('QuickView-harness-quick-add-2002').open === false);

      // Add to cart from the quick view: the dialog closes, then the cart drawer renders.
      await trigger.click();
      await page.waitForFunction(() => document.querySelector('#QuickView-harness-quick-add-2002 product-info'));
      await page.locator('#ProductSubmitButton-quickadd-template--main').click();
      await page.waitForFunction(() => window.__rendered.length === 1);
      closed = await state();
      assert.equal(closed.open, false, `${width}: quick view closed after add`);
      assert.equal(await page.evaluate(() => window.__rendered[0]), 9202);
      assert.equal(await page.evaluate(() => window.__activeElement), 'quick-add-harness-quick-add2002-submit', 'drawer returns focus to the trigger');

      // Add to cart from the card (one variant).
      await page.locator('#quick-add-harness-quick-add2001-submit').click();
      await page.waitForFunction(() => window.__rendered.length === 2);
      assert.equal(await page.evaluate(() => window.__rendered[1]), 9101);
      assert(await page.evaluate(() => window.__requests.filter((url) => url.includes('/cart/add')).length === 2));

      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
