import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';
import {MARKET_LOCALES, loadLocale, translator} from '../lib/locale.mjs';

const theme = path.resolve(import.meta.dirname, '..', '..', '..');
// main-product and featured-product load these unlayered, so they win over theme.css layers.
const SECTION_CSS = ['component-product-variant-picker.css', 'section-main-product.css'];
// The unavailable option label each theme locale must produce for the "Pattern" fixture value.
const UNAVAILABLE_PATTERN = {
  'en.default': 'Pattern - Unavailable',
  es: 'Pattern: no disponible',
  fr: 'Pattern – indisponible',
};

export default async ({engine}) => {
  engine.registerFilter('image_url', image => image.url);
  const colors = [
    {id: 11, name: 'Pink & rose', selected: true, available: true, product_url: '/products/demo', swatch: {color: {rgb: '200, 20, 80'}}},
    {id: 12, name: 'Pattern', available: false, product_url: '/products/demo', swatch: {image: {url: '/swatch.png', width: 120, height: 80, presentation: {focal_point: '25% 70%'}}}},
    {id: 13, name: 'Other', available: true, product_url: '/products/other?x=1&y=2'},
  ];
  const sizes = [{id: 21, name: 'Small', selected: true, available: true, product_url: '/products/demo'}];
  const option = (position, name, values) => ({position, name, selected_value: values[0], values});
  const render = (id, shape, values) => engine.parseAndRender("{% render 'product-variant-picker', product: product, block: block, product_form_id: form_id, section: section %}", {
    product: {has_only_default_variant: false, options_with_values: [option(1, 'Color', values), option(2, 'Size', sizes)], selected_or_first_available_variant: {id: 101}},
    section: {id}, form_id: 'product-form-' + id, block: {settings: {picker_type: 'dropdown', swatch_shape: shape}},
  });
  const circle = await render('circle', 'circle', colors);
  const square = await render('square', 'square', colors.map(v => ({...v, selected: v.id === 13})));
  assert.match(circle, /aria-hidden="true">\s*<span\s+class="plt-swatch plt-swatch--circle"/);
  assert.match(circle, /data-plt-option-swatch="12">[\s\S]*?object-position: 25% 70%/);
  assert.match(circle, /data-option-value-id="13"/);
  assert.match(circle, /data-product-url="\/products\/other\?x=1&amp;y=2"/);
  assert.doesNotMatch(circle, /class="dropdown-swatch"|select__select|data-option-swatch-value|icon-caret\.svg/);
  assert.doesNotMatch(circle, /<template[^>]*data-plt-option-swatch="13"/);
  assert.match(square, /data-plt-dropdown-swatch-preview[^>]*><\/span>/);
  const noMedia = await render('nomedia', 'circle', colors);

  // Every market locale resolves through a theme locale file; render the picker once per file.
  for (const file of new Set(Object.values(MARKET_LOCALES))) {
    engine.registerFilter('t', translator(loadLocale(theme, file)));
    const localized = await render(`locale-${file}`, 'circle', colors);
    const label = localized.match(/data-option-value-id="12"\s*>([^<]*)</)?.[1].trim();
    assert.equal(label, UNAVAILABLE_PATTERN[file], `${file}: unavailable option label`);
  }
  engine.registerFilter('t', translator(loadLocale(theme, 'en.default')));

  const sectionCss = SECTION_CSS.map(
    file => `<style data-source="${file}">${fs.readFileSync(path.join(theme, 'assets', file), 'utf8')}</style>`,
  ).join('');
  return sectionCss +
    '<section id="circle"><form id="product-form-circle"></form>' + circle + '</section>' +
    '<section id="square"><form id="product-form-square"></form>' + square + '</section>' +
    '<section id="nomedia" class="product--no-media"><form id="product-form-nomedia"></form>' + noMedia + '</section>';
};

export async function verify({root}) {
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    const source = fs.readFileSync(path.join(root, 'assets/global.js'), 'utf8');
    const start = source.indexOf('class VariantSelects extends HTMLElement');
    const marker = "customElements.define('variant-selects', VariantSelects);";
    const end = source.indexOf(marker, start);
    assert(start >= 0 && end > start);
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      await page.goto(pathToFileURL(harnessOutPath(root, 'pdp-variant-dropdown-swatches')).href);
      const group = page.locator('#circle');
      const select = group.getByLabel('Color', {exact: true});
      const preview = group.locator('[data-plt-dropdown-swatch-preview]');
      assert.equal(await select.inputValue(), 'Pink & rose');
      assert.equal(await select.evaluate(el => el.form?.id), 'product-form-circle');
      assert.equal(await select.locator('option[data-option-value-id="12"]').isEnabled(), true);
      assert.match(await select.locator('option[data-option-value-id="12"]').textContent(), /Pattern/);
      assert.equal(await preview.locator('.plt-swatch').count(), 1);
      await page.evaluate(() => {
        window.PUB_SUB_EVENTS = {optionValueSelectionChange: 'options'};
        window.events = [];
        window.publish = (name, {data}) => window.events.push({name, ids: data.selectedOptionValues, url: data.target.dataset.productUrl});
      });
      await page.addScriptTag({content: source.slice(start, end + marker.length)});
      await page.keyboard.press('Tab');
      assert(await select.evaluate(el => el === document.activeElement));
      await select.selectOption('Pattern');
      assert.equal(await select.inputValue(), 'Pattern');
      assert.equal(await preview.locator('img').evaluate(el => getComputedStyle(el).objectPosition), '25% 70%');
      assert.equal(await preview.locator('img').getAttribute('width'), '120');
      assert.deepEqual(await page.evaluate(() => window.events.at(-1)), {name: 'options', ids: ['12', '21'], url: '/products/demo'});
      await select.selectOption('Other');
      assert.equal(await preview.locator('.plt-swatch').count(), 0);
      assert(await preview.isHidden());
      assert.deepEqual(await page.evaluate(() => window.events.at(-1)), {name: 'options', ids: ['13', '21'], url: '/products/other?x=1&y=2'});
      await page.locator('#square').getByLabel('Color', {exact: true}).selectOption('Pink & rose');
      assert.equal(await page.locator('#square [data-plt-dropdown-swatch-preview] .plt-swatch--square').count(), 1);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2));

      // Products without media: Dawn's .product--no-media rule turns the dropdown into a centred
      // flex column (section CSS loaded unlayered, as on the storefront).
      const noMedia = await page.evaluate(() => {
        const width = (el) => el.getBoundingClientRect().width;
        const wrapper = document.querySelector('#nomedia .product-form__input--dropdown');
        return {
          wrapper: width(wrapper),
          group: width(wrapper.querySelector('[data-plt-dropdown-swatch]')),
          select: width(wrapper.querySelector('select')),
          preview: width(wrapper.querySelector('[data-plt-dropdown-swatch-preview]')),
        };
      });
      // TODO(human): assert what a correct no-media dropdown looks like, using `noMedia` and `width`.

      await page.close();
    }
  } finally {
    await browser.close();
  }
}
