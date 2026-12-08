// WP-04 (C22a): the header bar on the DS Navbar primitives.
//
// Renders the real section (sections/header.liquid with its snippets, up to the JSON-LD) for the two inline menu
// types, with the production cascade: base.css in @layer legacy (render.mjs), then the sheets and inline styles the
// section and layout/theme.liquid load unlayered, and the production root scale. Checks that icon actions use
// `plt-navbar__icon-action`, that triggers no longer carry Dawn's header__menu-item classes, and the resulting
// geometry on mobile, tablet and desktop. The drawer keeps Dawn until C22c.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'header-bar';
const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');

const menu = {
  links: [
    {
      title: 'Shop',
      handle: 'shop',
      url: '/collections/all',
      child_active: true,
      links: [
        {
          title: 'All products',
          handle: 'all',
          url: '/collections/all',
          links: [{title: 'New', handle: 'new', url: '/collections/new', links: []}],
        },
      ],
    },
    {title: 'Lingerie', handle: 'lingerie', url: '/collections/lingerie', child_active: false, links: [{title: 'Sets', handle: 'sets', url: '/collections/sets', links: []}]},
    {title: 'About', handle: 'about', url: '/pages/about', current: true, links: []},
    {title: 'Blog', handle: 'blog', url: '/blogs/news', current: false, links: []},
  ],
};

const scope = (menuType) => ({
  section: {
    id: 'header-harness',
    blocks: [],
    settings: {
      logo_position: 'middle-left',
      mobile_logo_position: 'center',
      menu,
      menu_type_desktop: menuType,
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
  cart: {item_count: 3},
  localization: {
    country: {iso_code: 'US', name: 'United States', currency: {iso_code: 'USD', symbol: '$'}},
    language: {iso_code: 'en', endonym_name: 'english'},
    available_countries: [
      {iso_code: 'US', name: 'United States', currency: {iso_code: 'USD', symbol: '$'}},
      {iso_code: 'CA', name: 'Canada', currency: {iso_code: 'CAD', symbol: '$'}},
    ],
    available_languages: [
      {iso_code: 'en', endonym_name: 'english'},
      {iso_code: 'es', endonym_name: 'español'},
    ],
  },
});

// layout/theme.liquid: root scale (body_scale 110) and the DS typography floors (EX-4).
const productionRoot = `<style data-harness="production-root">
  :root { --font-body-scale: 1.1; --plt-text-body: max(16px, clamp(1.0625rem, calc(1.0417rem + 0.1042vw), 1.125rem)); }
  *, *::before, *::after { box-sizing: inherit; }
  html { box-sizing: border-box; font-size: max(62.5%, calc(1.1 * 0.8 * 62.5%)); }
  body { margin: 0; font-size: max(16px, 1.5rem); letter-spacing: 0.06rem; }
  .color-scheme-4 { --color-foreground: 255,255,255; --color-background: 28,34,40; }
  @media screen and (min-width: 769px) { html { font-size: calc(1.1 * 62.5%); } }
  @media screen and (min-width: 1024px) { html { font-size: calc(1.1 * 1.1 * 62.5%); } }
  @media screen and (min-width: 1216px) { html { font-size: calc(1.1 * 1.2 * 62.5%); } }
  @media screen and (min-width: 1408px) { html { font-size: calc(1.1 * 1.3 * 62.5%); } }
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
  const render = (menuType) => engine.parseAndRender(bar, scope(menuType), {globals: scope(menuType)});
  const mega = await render('mega');
  const dropdown = await render('dropdown');

  return `${productionRoot}
${['component-list-menu.css', 'component-menu-drawer.css', 'component-localization-form.css', 'plt-header-nav-compat.css'].map(sheet).join('\n')}
<template id="mega"><div class="shopify-section section-header">${mega}</div></template>
<template id="dropdown"><div class="shopify-section section-header">${dropdown}</div></template>
<div id="stage"></div>
<script>
  document.documentElement.classList.add('js');
  document.getElementById('stage').append(
    document.getElementById(location.hash.slice(1) || 'mega').content.cloneNode(true),
  );
</script>`;
};

export async function verify({root}) {
  // R20/R21: Dawn's cart icons are retired. snippets/icon-accordion.liquid builds file names from the merchant's icon
  // setting (cart_empty -> icon-cart-empty.svg, cart -> icon-cart.svg), so no section or block may offer those values.
  assertRetiredAsset(root, 'icon-cart-empty.svg');
  assertRetiredAsset(root, 'icon-cart.svg');
  for (const dir of ['sections', 'blocks', 'snippets', 'templates']) {
    for (const file of fs.readdirSync(path.join(root, dir), {recursive: true})) {
      if (!/\.(?:liquid|json)$/.test(file)) continue;
      const source = fs.readFileSync(path.join(root, dir, file), 'utf8');
      assert.doesNotMatch(source, /['"]cart[_-]empty['"]/, `${dir}/${file}`);
      // 'cart' is also a template name and a form id: only a schema option, a saved icon setting or a render argument counts.
      assert.doesNotMatch(source, /"(?:value|default|icon(?:_\d+)?)"\s*:\s*"cart"|\bicon:\s*['"]cart['"]/, `${dir}/${file}`);
    }
  }

  // Nothing of the bar is left in the compat sheet: it only serves the Dawn drawer until C22c.
  const compat = fs.readFileSync(path.join(root, 'assets/plt-header-nav-compat.css'), 'utf8');
  assert.doesNotMatch(compat, /header__|icon-caret|localization|\.header\b/);

  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  const url = pathToFileURL(harnessOutPath(root, CASE)).href;
  try {
    for (const type of ['mega', 'dropdown']) {
      for (const width of [375, 768, 990, 1440]) {
        const tag = `${type} ${width}px`;
        const page = await browser.newPage({viewport: {width, height: 800}});
        await page.goto(`${url}#${type}`);
        const st = await page.evaluate(() => {
          const visible = (selector) =>
            [...document.querySelectorAll(`#stage ${selector}`)].filter((el) => el.checkVisibility());
          const info = (el) => {
            const style = getComputedStyle(el);
            const {left, right, top, width: w, height: h} = el.getBoundingClientRect();
            return {
              id: el.id,
              left,
              right,
              middle: top + h / 2,
              width: w,
              height: h,
              color: style.color,
              font: parseFloat(style.fontSize),
              underline: style.textDecorationLine,
              dawn: /(?:^|\s)(?:header__menu-item|list-menu__item)(?:\s|$)/.test(el.className),
            };
          };
          const svg = (el) => [...el.querySelectorAll('svg')].find((node) => node.checkVisibility());
          return {
            overflow: document.documentElement.scrollWidth - innerWidth,
            header: info(document.querySelector('#stage .header')),
            icons: visible('.header__icon').map((el) => ({
              ...info(el),
              ds: el.classList.contains('plt-navbar__icon-action'),
              glyph: info(svg(el)),
            })),
            triggers: visible(':is(a, button, summary)[id^="HeaderMenu-"]').map((el) => ({
              ...info(el),
              label: info(el.querySelector('span')),
              caret: el.querySelector('svg') && info(el.querySelector('svg')),
            })),
            selectors: visible('.disclosure__button').map(info),
          };
        });

        assert.equal(st.overflow, 0, `${tag}: no horizontal overflow`);
        // Menu, search and cart; account from 750px; no menu toggle from 990px.
        assert.equal(st.icons.length, width === 768 ? 4 : 3, `${tag}: visible icons`);
        for (const icon of st.icons) {
          assert(icon.ds, `${tag}: icon on plt-navbar__icon-action`);
          assert.equal(icon.color, 'rgb(255, 255, 255)', `${tag}: white icon on the gradient`);
          assert(Math.abs(icon.middle - st.icons[0].middle) < 1.5, `${tag}: icons on one row`);
          if (width < 990) {
            assert(icon.width >= 44 && icon.height >= 44, `${tag}: target ${icon.width}x${icon.height}`);
            assert.deepEqual([icon.glyph.width, icon.glyph.height], [20, 20], `${tag}: 20px glyph`);
          }
        }

        if (width < 990) {
          assert(st.header.height <= 74, `${tag}: header ${st.header.height}px`);
          assert.equal(st.triggers.length, 0, `${tag}: inline menu hidden`);
        } else {
          assert.deepEqual(st.triggers.map(({id}) => id), ['HeaderMenu-shop', 'HeaderMenu-lingerie', 'HeaderMenu-about', 'HeaderMenu-blog'], tag);
          for (const trigger of st.triggers) {
            const name = `${tag} ${trigger.id}`;
            assert.equal(trigger.dawn, false, `${name}: no Dawn menu item classes`);
            assert.equal(trigger.color, 'rgb(255, 255, 255)', `${name}: white`);
            assert(trigger.font >= 16 && trigger.font < 17, `${name}: DS body size, got ${trigger.font}px`);
            assert.equal(trigger.underline, 'none', `${name}: the trigger itself is not underlined`);
            const current = ['HeaderMenu-shop', 'HeaderMenu-about'].includes(trigger.id);
            assert.equal(trigger.label.underline, current ? 'underline' : 'none', `${name}: only the active label is underlined`);
            assert(Math.abs(trigger.middle - st.triggers[0].middle) < 1.5, `${name}: one row`);
            if (trigger.caret) {
              assert(trigger.caret.width >= 10 && trigger.caret.height >= 6, `${name}: caret visible`);
              assert(trigger.caret.left >= trigger.label.right && trigger.caret.right <= trigger.right, `${name}: caret after the label`);
            }
          }
          assert.equal(st.triggers.filter(({caret}) => caret).length, 2, `${tag}: carets on the items with children`);
          // Country, language and search: one centred, evenly spaced row.
          assert.equal(st.selectors.length, 2, tag);
          const row = [...st.selectors, st.icons[0]];
          assert(row.every((el) => Math.abs(el.middle - row[0].middle) < 1.5), `${tag}: selectors and search aligned`);
          for (const [i, el] of row.slice(1).entries()) {
            const gap = el.left - row[i].right;
            assert(gap >= 5 && gap <= 9, `${tag}: gap ${gap}px`);
          }
          assert(st.triggers.at(-1).right <= st.selectors[0].left, `${tag}: menu clear of the selectors`);
        }

        // The mega menu caret follows aria-expanded, driven by <plt-navbar>.
        if (type === 'mega' && width >= 990) {
          const rotate = () => page.$eval('#HeaderMenu-shop svg', (el) => getComputedStyle(el).rotate);
          assert.match(await rotate(), /^(none|0deg)$/, `${tag}: caret down when closed`);
          await page.focus('#HeaderMenu-shop');
          await page.waitForFunction(() => document.getElementById('HeaderMenu-shop').getAttribute('aria-expanded') === 'true');
          assert.equal(await rotate(), '180deg', `${tag}: caret flips when open`);
          await page.keyboard.press('Escape');
          await page.waitForFunction(() => document.getElementById('HeaderMenu-shop').getAttribute('aria-expanded') === 'false');
        }
        await page.locator('#stage').screenshot({
          path: path.join(path.dirname(harnessOutPath(root, CASE)), `${CASE}-${type}-${width}.png`),
        });
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
