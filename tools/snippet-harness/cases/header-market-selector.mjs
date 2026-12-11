// WP-04 (C22b): header and drawer country/language selectors on the DS MarketSelector (ds-market-selector, U11).
//
// Renders the real section with 12 countries, the production root scale, base.css in @layer legacy and the sheets the
// header still loads, and drives the production scripts (global.js, details-disclosure.js). Checks the native
// localization forms, flags, currencies, popular countries first, the filter, focus out / Escape, the drawer (its
// MenuDrawer handlers must ignore the selector) and that every panel stays on screen.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'header-market-selector';
const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');

const country = ([iso_code, name, currency, symbol, popular = false]) => ({
  iso_code,
  name,
  currency: {iso_code: currency, symbol},
  'popular?': popular,
});
const countries = [
  ['AU', 'Australia', 'AUD', '$'],
  ['BE', 'Belgium', 'EUR', '€'],
  ['CA', 'Canada', 'CAD', '$', true],
  ['FR', 'France', 'EUR', '€'],
  ['DE', 'Germany', 'EUR', '€'],
  ['IE', 'Ireland', 'EUR', '€'],
  ['MX', 'México', 'MXN', '$'],
  ['NL', 'Netherlands', 'EUR', '€'],
  ['PT', 'Portugal', 'EUR', '€'],
  ['ES', 'Spain', 'EUR', '€'],
  ['GB', 'United Kingdom', 'GBP', '£'],
  ['US', 'United States', 'USD', '$', true],
].map(country);

const scope = {
  section: {
    id: 'header-harness',
    blocks: [],
    settings: {
      logo_position: 'middle-left',
      mobile_logo_position: 'center',
      menu: {links: [{title: 'Blog', handle: 'blog', url: '/blogs/news', links: []}]},
      menu_type_desktop: 'mega',
      sticky_header_type: 'none',
      color_scheme: 'scheme-4',
      enable_country_selector: true,
      enable_language_selector: true,
      margin_bottom: 0,
      padding_top: 20,
      padding_bottom: 12,
    },
  },
  settings: {predictive_search_enabled: false, inputs_shadow_vertical_offset: 0},
  shop: {name: 'Play Love Toys', customer_accounts_enabled: true},
  routes: {root_url: '/', cart_url: '/cart', search_url: '/search', account_login_url: '/account/login'},
  request: {page_type: 'page'},
  search: {terms: ''},
  cart: {item_count: 0},
  localization: {
    country: countries.at(-1),
    language: {iso_code: 'en', endonym_name: 'english'},
    available_countries: countries,
    available_languages: [
      {iso_code: 'en', endonym_name: 'english'},
      {iso_code: 'es', endonym_name: 'español'},
    ],
  },
};

const productionRoot = `<style data-harness="production-root">
  :root { --font-body-scale: 1.1; }
  *, *::before, *::after { box-sizing: inherit; }
  html { box-sizing: border-box; font-size: max(62.5%, calc(1.1 * 0.8 * 62.5%)); }
  body { margin: 0; font-size: max(16px, 1.5rem); letter-spacing: 0.06rem; min-height: 100vh; }
  .color-scheme-4 { --color-foreground: 255,255,255; --color-background: 28,34,40; }
  @media screen and (min-width: 1216px) { html { font-size: calc(1.1 * 1.2 * 62.5%); } }
</style>`;
const sheet = (file) => `<style data-source="${file}">${read(`assets/${file}`)}</style>`;

export default async ({engine}) => {
  engine.registerFilter('inline_asset_content', (file) => read(path.join('assets', file)).trim());
  engine.registerFilter('stylesheet_tag', () => '');
  const source = read('sections/header.liquid');
  const bar = source
    .slice(0, source.indexOf('{%- capture same_as_raw -%}'))
    .replace(/\{%-? style -?%\}/g, '<style>')
    .replace(/\{%-? endstyle -?%\}/g, '</style>')
    .replace(/<link rel="stylesheet"[^\n]*\n/g, '')
    .replace(/<script src=[^\n]*\n/g, '');
  const html = await engine.parseAndRender(bar, scope, {globals: scope});
  return `${productionRoot}
${['component-list-menu.css', 'component-menu-drawer.css', 'plt-header-nav-compat.css'].map(sheet).join('\n')}
<script>document.documentElement.classList.add('js')</script>
<div class="shopify-section section-header" id="stage">${html}</div>
<button id="outside">Outside</button>
<script>window.Shopify = {}; ${read('assets/global.js')}</script>
<script>${read('assets/details-disclosure.js')}</script>`;
};

export async function verify({root}) {
  for (const file of ['localization-form.js', 'localization-country-flags.js', 'component-localization-form.css']) {
    assertRetiredAsset(root, file);
  }

  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  const shot = (page, name) =>
    page.screenshot({path: path.join(path.dirname(harnessOutPath(root, CASE)), `${CASE}-${name}.png`)});
  try {
    for (const width of [375, 768, 990, 1440]) {
      const drawer = width < 990;
      const suffix = drawer ? 'Mobile' : '';
      const page = await browser.newPage({viewport: {width, height: 800}});
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(pathToFileURL(harnessOutPath(root, CASE)).href);
      if (drawer) {
        await page.click('.header__icon--menu');
        await page.waitForTimeout(500);
      }
      const details = (kind) => page.locator(`details:has(button[form="Header${kind}${suffix}-${kind.toLowerCase()}"])`).last();
      const isOpen = (locator) => locator.evaluate((el) => el.open);
      const inView = async (locator, tag) => {
        const box = await locator.locator('ul').boundingBox();
        assert(box.x >= 0 && box.x + box.width <= width && box.y >= 0 && box.y + box.height <= 800, `${width} ${tag}: panel on screen ${JSON.stringify(box)}`);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${width} ${tag}: no overflow`);
      };

      const country = details('Country');
      const summary = country.locator('summary');
      assert.match(await summary.innerText(), /^🇺🇸\s+\$ USD$/u, `${width}: flag and currency`);
      assert.match(await summary.getAttribute('aria-label'), /United States \(USD\)/);
      const {height} = await summary.boundingBox();
      assert(height >= (drawer ? 44 : 24), `${width}: target ${height}px`);

      const ink = await summary.evaluate((el) => {
        const {color, backgroundColor, borderTopColor} = getComputedStyle(el);
        return {color, backgroundColor, borderTopColor};
      });
      const light = (color) => {
        const [r, g, b, alpha = 1] = color.match(/[\d.]+/g).map(Number);
        return alpha > 0.5 && Math.min(r, g, b) > 200;
      };
      assert(!(light(ink.color) && light(ink.backgroundColor)), `${width}: readable summary ${JSON.stringify(ink)}`);
      if (drawer) assert(!light(ink.borderTopColor), `${width}: visible outline on the light drawer`);

      await summary.click();
      assert(await isOpen(country), `${width}: opens`);
      assert.equal(await country.locator('ul').evaluate((el) => el.scrollWidth - el.clientWidth), 0, `${width}: filter inside the panel`);
      await page.waitForTimeout(300);
      await inView(country, 'country');
      await shot(page, `${width}-country`);
      const options = () => country.locator('[data-plt-market-option]').evaluateAll((items) => items.filter((el) => el.checkVisibility()).map((el) => el.querySelector('button').value));
      assert.deepEqual((await options()).slice(0, 3), ['CA', 'US', 'AU'], `${width}: popular first`);
      assert.equal((await options()).length, 12);
      const empty = country.locator('[data-plt-market-empty]');
      assert.equal(await empty.isVisible(), false, `${width}: no empty message before filtering`);
      const filter = country.locator('[data-plt-market-filter]');
      await filter.fill('mexico');
      assert.deepEqual(await options(), ['MX'], `${width}: filter ignores accents`);
      await filter.fill('zzz');
      assert(await empty.isVisible(), `${width}: empty message`);
      await filter.fill('spain');

      const submitted = page.evaluate(
        () => new Promise((resolve) => document.addEventListener('submit', (event) => {
          event.preventDefault();
          resolve([event.target.id, event.submitter.name, event.submitter.value]);
        }, {once: true})),
      );
      await country.locator('button[value="ES"]').click();
      assert.deepEqual(await submitted, [`HeaderCountry${suffix}-country`, 'country_code', 'ES']);

      await page.keyboard.press('Escape');
      await page.waitForTimeout(600);
      assert.equal(await isOpen(country), false, `${width}: Escape closes`);
      assert(await summary.evaluate((el) => el === document.activeElement), `${width}: focus returns`);
      assert.equal(await summary.getAttribute('aria-expanded'), 'false');
      if (drawer) assert(await page.locator('#Details-menu-drawer-container').evaluate((el) => el.open), `${width}: drawer stays open`);

      const language = details('Language');
      await summary.click();
      await language.locator('summary').click();
      await page.waitForTimeout(100);
      assert.deepEqual([await isOpen(country), await isOpen(language)], [false, true], `${width}: one panel at a time`);
      await inView(language, 'language');
      await shot(page, `${width}-language`);
      if (!drawer) {
        await page.focus('#outside');
        await page.waitForTimeout(100);
        assert.equal(await isOpen(language), false, `${width}: closes on focus out`);
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
