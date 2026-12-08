/**
 * JS-Q3: main-product quantity block markup (plt-quantity-selector + product-info data-*).
 * Scenarios: quantity rules (min/step/max) and cart_qty > 0 on the WC host.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const buildHostQuantity = async ({ engine }, opts) => {
  const {
    sectionId = 'main',
    cartQty = 0,
    min = 1,
    max = null,
    step = 1,
    productFormId = 'product-form-main',
    productTitle = 'Harness Product',
  } = opts;
  const decrease = await engine.parseAndRender(
    "{{ 'products.product.quantity.decrease' | t: product: product.title }}",
    { product: { title: productTitle } },
  );
  const increase = await engine.parseAndRender(
    "{{ 'products.product.quantity.increase' | t: product: product.title }}",
    { product: { title: productTitle } },
  );
  const inputLabel = await engine.parseAndRender(
    "{{ 'products.product.quantity.input_label' | t: product: product.title }}",
    { product: { title: productTitle } },
  );
  let html = await engine.parseAndRender(
    `{% render 'plt-quantity-selector',
      value: min,
      min: min,
      max: max,
      step: step,
      name: 'quantity',
      decrease_label: decrease_label,
      increase_label: increase_label,
      quantity_label: quantity_label,
      script_url: 'none'
    %}`,
  {
    min,
    max,
    step,
    decrease_label: decrease,
    increase_label: increase,
    quantity_label: inputLabel,
  },
  );
  let hostAttrs = ` data-cart-quantity="${cartQty}" data-min="${min}"`;
  if (max != null) hostAttrs += ` data-max="${max}"`;
  hostAttrs += ` data-form="${productFormId}"`;
  html = html.replace('<plt-quantity-selector', `<plt-quantity-selector${hostAttrs}`);
  html = html.replace(
    'data-plt-fallback',
    `data-plt-fallback form="${productFormId}"`,
  );
  const cartHidden = cartQty === 0 ? ' hidden' : '';
  return `
    <div id="Quantity-Form-${sectionId}" class="product-form__input product-form__quantity">
      <label class="quantity__label form__label">
        <span class="quantity__rules-cart${cartHidden}">(in cart: ${cartQty})</span>
      </label>
      <div class="price-per-item__container">${html}</div>
      <div class="quantity__rules caption" id="Quantity-Rules-${sectionId}">
        ${step > 1 ? `<span class="divider">multiples of ${step}</span>` : ''}
        ${min > 1 ? `<span class="divider">min ${min}</span>` : ''}
        ${max != null ? `<span class="divider">max ${max}</span>` : ''}
      </div>
    </div>`;
};

export default async function build({ engine }) {
  const sectionCss = fs.readFileSync(
    path.join(process.cwd(), 'assets', 'section-main-product.css'),
    'utf8',
  );
  const rulesCase = await buildHostQuantity(
    { engine },
    { cartQty: 0, min: 6, max: 30, step: 6, sectionId: 'rules' },
  );
  const cartCase = await buildHostQuantity(
    { engine },
    { cartQty: 3, min: 1, max: 10, step: 1, sectionId: 'cart' },
  );
  return `
    <style data-source="section-main-product.css">${sectionCss}</style>
    <section class="case" id="zone-pdp-quantity"><h3>Quantity rules (min 6, step 6, max 30)</h3>${rulesCase}</section>
    <section class="case"><h3>Cart qty &gt; 0 (data-cart-quantity=3)</h3>${cartCase}</section>
  `;
}

/**
 * Throws if the quantity host draws anything of its own around the design-system control.
 *
 * @param {object} measured
 * @param {{width: number, height: number}} measured.host     <plt-quantity-selector>
 * @param {{width: number, height: number}} measured.control  its inner .plt-quantity-selector
 * @param {{width: number, height: number}[]} measured.buttons  decrease / increase
 * @param {string} measured.before  computed `content` of host::before ('none' when absent)
 * @param {string} measured.after   computed `content` of host::after
 */
function assertNoLegacyFrame(measured) {
  const {before, after, host, control, buttons} = measured;
  if (before !== 'none' || after !== 'none') {
    throw new Error(
      `Quantity host pseudo-element content: ::before=${JSON.stringify(before)}, ::after=${JSON.stringify(after)}. Expected both to be 'none'.`,
    );
  }

  const widthTolerance = 1;
  if (Math.abs(host.width - control.width) > widthTolerance) {
    throw new Error(
      `Quantity host width ${host.width}px differs from control width ${control.width}px. Expected a difference of at most ${widthTolerance}px.`,
    );
  }

  if (buttons.length !== 2) {
    throw new Error(`Expected 2 quantity buttons, found ${buttons.length}.`);
  }

  const minButtonSize = 24;
  for (const [index, {width, height}] of buttons.entries()) {
    if (width < minButtonSize || height < minButtonSize) {
      throw new Error(
        `Quantity button ${index + 1} measures ${width} × ${height}px. Expected at least ${minButtonSize} × ${minButtonSize}px.`,
      );
    }
  }
}

export async function verify({root}) {
  // R24, R26: Dawn's minus and plus icons are retired. snippets/icon-accordion.liquid builds file names from the
  // merchant's icon setting (minus -> icon-minus.svg), so no section, block, snippet or template may offer or save those values.
  assertRetiredAsset(root, 'icon-minus.svg');
  assertRetiredAsset(root, 'icon-plus.svg');
  for (const dir of ['sections', 'blocks', 'snippets', 'templates']) {
    for (const file of fs.readdirSync(path.join(root, dir), {recursive: true})) {
      if (!/\.(?:liquid|json)$/.test(file)) continue;
      assert.doesNotMatch(fs.readFileSync(path.join(root, dir, file), 'utf8'), /['"](?:minus|plus)['"]/, `${dir}/${file}`);
    }
  }

  const htmlPath = harnessOutPath(root, 'main-product-quantity');
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1280, height: 900}});
    await page.goto(pathToFileURL(path.resolve(htmlPath)).href, {waitUntil: 'load'});
    // The bundle is an inline module: wait for the element to upgrade and render.
    await page.waitForSelector('#zone-pdp-quantity .plt-quantity-selector button');
    const measured = await page.evaluate(() => {
      const host = document.querySelector('#zone-pdp-quantity plt-quantity-selector');
      const size = (el) => {
        const {width, height} = el.getBoundingClientRect();
        return {width, height};
      };
      return {
        host: size(host),
        control: size(host.querySelector('.plt-quantity-selector')),
        buttons: [...host.querySelectorAll('.plt-quantity-selector button')].map(size),
        before: getComputedStyle(host, '::before').content,
        after: getComputedStyle(host, '::after').content,
      };
    });
    assertNoLegacyFrame(measured);
  } finally {
    await browser.close();
  }
}
