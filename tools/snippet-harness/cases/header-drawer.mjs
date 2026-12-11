// WP-04 (C22c): the header drawer on the DS Navbar modal drawer (<plt-navbar> + dialog[data-plt-navbar-drawer] + d-menu).
//
// Renders the real section (sections/header.liquid with its snippets, up to the JSON-LD) for the `mega` and `drawer`
// menu types with a three-level menu, the production cascade (base.css in @layer legacy, then theme.css and the sheets
// the header still loads) and the production scripts (global.js, details-disclosure.js, the DS bundle). Checks the
// modal behaviour, the three levels by keyboard, Escape order, the selectors inside the drawer, the breakpoint change
// and opening without JavaScript.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'header-drawer';
const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');

const link = (title, handle, extra = {}) => ({title, handle, url: `/collections/${handle}`, links: [], ...extra});
const menu = {
  links: [
    link('Shop', 'shop', {
      child_active: true,
      links: [
        link('All products', 'all', {child_active: true, links: [link('New', 'new', {current: true}), link('Sale', 'sale')]}),
        link('Collections', 'collections'),
      ],
    }),
    link('About', 'about', {current: true}),
    link('A very long menu entry that has to wrap inside the narrow drawer panel', 'long'),
  ],
};

const countries = [
  {iso_code: 'US', name: 'United States', currency: {iso_code: 'USD', symbol: '$'}},
  {iso_code: 'CA', name: 'Canada', currency: {iso_code: 'CAD', symbol: '$'}},
];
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
  settings: {
    predictive_search_enabled: false,
    inputs_shadow_vertical_offset: 0,
    social_instagram_link: 'https://instagram.com/playlovetoys',
    social_youtube_link: 'https://youtube.com/playlovetoys',
  },
  shop: {name: 'Play Love Toys', customer_accounts_enabled: true},
  routes: {root_url: '/', cart_url: '/cart', search_url: '/search', account_url: '/account', account_login_url: '/account/login'},
  request: {page_type: 'page'},
  search: {terms: ''},
  cart: {item_count: 0},
  localization: {
    country: countries[0],
    language: {iso_code: 'en', endonym_name: 'english'},
    available_countries: countries,
    available_languages: [
      {iso_code: 'en', endonym_name: 'english'},
      {iso_code: 'es', endonym_name: 'español'},
    ],
  },
});

const productionRoot = `<style data-harness="production-root">
  :root { --font-body-scale: 1.1; --plt-text-body: max(16px, clamp(1.0625rem, calc(1.0417rem + 0.1042vw), 1.125rem)); }
  *, *::before, *::after { box-sizing: inherit; }
  html { box-sizing: border-box; font-size: max(62.5%, calc(1.1 * 0.8 * 62.5%)); }
  body { margin: 0; font-size: max(16px, 1.5rem); letter-spacing: 0.06rem; min-height: 2000px; }
  .color-scheme-4 { --color-foreground: 255,255,255; --color-background: 28,34,40; }
  @media screen and (min-width: 769px) { html { font-size: calc(1.1 * 62.5%); } }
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
  const render = (menuType) => engine.parseAndRender(bar, scope(menuType), {globals: scope(menuType)});

  return `${productionRoot}
${sheet('component-list-menu.css')}
<script>document.documentElement.classList.add('js')</script>
<div id="stage"><div class="shopify-section section-header">${await render('mega')}</div></div>
<template id="drawer-type"><div class="shopify-section section-header">${await render('drawer')}</div></template>
<button id="outside" onclick="this.dataset.clicked = 'true'" style="position:fixed;right:8px;bottom:8px">Outside</button>
<script>
  if (location.hash === '#drawer') {
    document.getElementById('stage').replaceChildren(document.getElementById('drawer-type').content.cloneNode(true));
  }
  window.Shopify = {};
</script>
<script>${read('assets/global.js')}</script>
<script>${read('assets/details-disclosure.js')}</script>`;
};

const state = (page) =>
  page.evaluate(() => {
    const dialog = document.getElementById('menu-drawer');
    const toggle = document.querySelector('[data-plt-navbar-toggle]');
    return {
      open: dialog.open,
      modal: dialog.matches(':modal'),
      expanded: toggle.getAttribute('aria-expanded'),
      label: toggle.getAttribute('aria-label'),
      overflow: document.body.style.overflow,
      focus: document.activeElement?.id || document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName,
      toggleFocused: document.activeElement === toggle,
      scrollY: window.scrollY,
    };
  });

// WCAG contrast of an element's text against the first opaque background behind it.
const contrast = (locator) =>
  locator.evaluate((el) => {
    const rgb = (color) => {
      const canvas = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d');
      canvas.fillStyle = color;
      canvas.fillRect(0, 0, 1, 1);
      return [...canvas.getImageData(0, 0, 1, 1).data];
    };
    const luminance = ([r, g, b]) => {
      const f = (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    let node = el;
    let background = [255, 255, 255, 255];
    while (node && node.nodeType === 1) {
      const value = rgb(getComputedStyle(node).backgroundColor);
      if (value[3] > 200) {
        background = value;
        break;
      }
      node = node.parentElement;
    }
    const [a, b] = [luminance(rgb(getComputedStyle(el).color)), luminance(background)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  });

export async function verify({root}) {
  for (const file of ['component-menu-drawer.css', 'plt-header-nav-compat.css']) assertRetiredAsset(root, file);
  assert.doesNotMatch(fs.readFileSync(path.join(root, 'assets/global.js'), 'utf8'), /MenuDrawer\b|menu-opening|submenu-open/);

  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  const url = pathToFileURL(harnessOutPath(root, CASE)).href;
  const shot = (page, name) =>
    page.screenshot({path: path.join(path.dirname(harnessOutPath(root, CASE)), `${CASE}-${name}.png`)});
  const settle = (page) => page.waitForTimeout(100);

  try {
    for (const [type, width] of [['mega', 375], ['mega', 768], ['drawer', 1440]]) {
      const tag = `${type} ${width}px`;
      const page = await browser.newPage({viewport: {width, height: 800}});
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(`${url}#${type}`);
      const toggle = page.locator('[data-plt-navbar-toggle]');
      const dialog = page.locator('#menu-drawer');
      const summary = (id) => page.locator(`#HeaderDrawer-${id}`);

      assert.equal(await dialog.isVisible(), false, `${tag}: closed on load`);
      assert.equal(await toggle.getAttribute('aria-controls'), 'menu-drawer');
      const box = await toggle.boundingBox();
      // 44px up to 989px; on desktop it matches the other DS icon actions of the bar.
      const cart = await page.locator('#cart-icon-bubble').boundingBox();
      assert.deepEqual([box.width, box.height], [cart.width, cart.height], `${tag}: same box as the cart action`);
      assert(box.width >= (width < 990 ? 44 : 40), `${tag}: toggle ${box.width}x${box.height}`);
      assert.equal(await toggle.evaluate((el) => getComputedStyle(el).color), 'rgb(255, 255, 255)', `${tag}: white toggle on the gradient`);

      // Open: a modal dialog on the left with the page locked.
      await page.evaluate(() => window.scrollTo(0, 40));
      await toggle.evaluate((el) => el.focus({preventScroll: true}));
      await page.keyboard.press('Enter');
      await settle(page);
      let now = await state(page);
      assert.deepEqual([now.open, now.modal, now.expanded, now.label, now.overflow], [true, true, 'true', 'Close', 'hidden'], `${tag}: open`);
      assert(await dialog.evaluate((el) => el.contains(document.activeElement)), `${tag}: focus moves into the drawer`);
      const panel = await dialog.boundingBox();
      assert.deepEqual([panel.x, panel.y, panel.width, panel.height], [0, 0, Math.min(384, width), 800], `${tag}: drawer geometry`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${tag}: no horizontal overflow`);
      assert.equal(await dialog.evaluate((el) => el.firstElementChild.scrollWidth - el.firstElementChild.clientWidth), 0, `${tag}: nothing wider than the panel`);
      await shot(page, `${type}-${width}-open`);

      // Items: DS body size, 44px targets, readable, the current one included.
      const items = await dialog.locator('nav :is(a, summary)').evaluateAll((all) =>
        all
          .filter((el) => el.checkVisibility())
          .map((el) => ({id: el.id, height: el.getBoundingClientRect().height, font: parseFloat(getComputedStyle(el).fontSize)})),
      );
      assert.deepEqual(items.map(({id}) => id), ['HeaderDrawer-shop', 'HeaderDrawer-about', 'HeaderDrawer-long'], tag);
      for (const item of items) assert(item.height >= 44 && item.font >= 16, `${tag}: ${item.id} ${item.height}px / ${item.font}px`);
      assert.equal(await page.locator('#HeaderDrawer-about').getAttribute('aria-current'), 'page');
      for (const target of ['#HeaderDrawer-shop span', '#HeaderDrawer-about span', '#HeaderDrawer-long']) {
        const ratio = await contrast(page.locator(target));
        assert(ratio >= 4.5, `${tag}: ${target} contrast ${ratio}`);
      }
      assert.equal(await page.locator('#HeaderDrawer-shop span').evaluate((el) => getComputedStyle(el).textDecorationLine), 'underline', `${tag}: active parent`);

      // Three levels by keyboard.
      await summary('shop').focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(300);
      await summary('shop-all').focus();
      await page.keyboard.press('Enter');
      // daisyUI animates ::details-content open.
      await page.locator('#HeaderDrawer-shop-all-new').waitFor({state: 'visible'});
      await page.waitForTimeout(300);
      for (const id of ['shop-all-new', 'shop-all-sale', 'shop-collections']) {
        assert(await page.locator(`#HeaderDrawer-${id}`).isVisible(), `${tag}: ${id} visible`);
        const {height} = await page.locator(`#HeaderDrawer-${id}`).boundingBox();
        assert(height >= 44, `${tag}: ${id} target ${height}`);
      }
      assert.equal(await summary('shop').getAttribute('aria-expanded'), 'true');
      assert.equal(await summary('shop').getAttribute('aria-controls'), 'link-shop');
      assert.equal(await summary('shop-all').getAttribute('aria-controls'), 'childlink-all');
      assert((await contrast(page.locator('#HeaderDrawer-shop-all-new span'))) >= 4.5, `${tag}: current grandchild readable`);
      await shot(page, `${type}-${width}-levels`);

      // Escape closes the innermost submenu first, then the drawer, which returns focus and unlocks the page.
      await page.locator('#HeaderDrawer-shop-all-new').focus();
      await page.keyboard.press('Escape');
      await settle(page);
      now = await state(page);
      assert.deepEqual([now.open, now.focus], [true, 'HeaderDrawer-shop-all'], `${tag}: Escape closes level 3`);
      assert.equal(await summary('shop-all').getAttribute('aria-expanded'), 'false');
      await page.keyboard.press('Escape');
      await settle(page);
      now = await state(page);
      assert.deepEqual([now.open, now.focus], [true, 'HeaderDrawer-shop'], `${tag}: Escape closes level 2`);
      await page.keyboard.press('Escape');
      await settle(page);
      now = await state(page);
      assert.deepEqual([now.open, now.expanded, now.label, now.overflow, now.toggleFocused, now.scrollY], [false, 'false', 'Menu', '', true, 40], `${tag}: Escape closes the drawer`);

      // Focus stays in the drawer while it is open.
      await toggle.click();
      for (let i = 0; i < 20; i += 1) {
        await page.keyboard.press('Tab');
        assert(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('#menu-drawer')), `${tag}: Tab ${i}`);
      }

      // A market selector inside the drawer: panel inside it, Escape closes only the selector.
      for (const kind of ['Country', 'Language']) {
        const selector = page.locator(`#menu-drawer details:has(button[form="Header${kind}Mobile-${kind.toLowerCase()}"])`);
        if (width >= 990) {
          // large-up-hide: with the drawer menu type the bar already carries the selectors.
          assert.equal(await selector.isVisible(), false, `${tag}: ${kind} lives in the bar`);
          continue;
        }
        await selector.locator('summary').click();
        await page.waitForTimeout(300);
        const list = await selector.locator('ul').boundingBox();
        assert(list.x >= 0 && list.x + list.width <= panel.width && list.y >= 0 && list.y + list.height <= 800, `${tag}: ${kind} panel inside the drawer ${JSON.stringify(list)}`);
        await shot(page, `${type}-${width}-${kind.toLowerCase()}`);
        await page.keyboard.press('Escape');
        await settle(page);
        assert.equal(await selector.evaluate((el) => el.open), false, `${tag}: Escape closes ${kind}`);
        assert((await state(page)).open, `${tag}: drawer stays open`);
      }

      // Utility links: account below 750px only (the bar has it above), social links as DS buttons.
      const account = dialog.locator('a[href="/account/login"]');
      assert.equal(await account.isVisible(), width < 750, `${tag}: account link`);
      assert.equal(await account.getAttribute('rel'), 'nofollow');
      assert.equal(await dialog.locator('a[href*="instagram"]').isVisible(), true, `${tag}: social links`);
      assert((await contrast(dialog.locator('a[href*="instagram"]'))) >= 3, `${tag}: social icon readable`);

      // Close button, then backdrop.
      await dialog.locator('[data-plt-navbar-drawer-close]').click();
      await settle(page);
      now = await state(page);
      assert.deepEqual([now.open, now.expanded, now.overflow, now.toggleFocused], [false, 'false', '', true], `${tag}: close button`);

      // Closing collapses every level.
      await toggle.click();
      await summary('shop').click();
      await page.waitForTimeout(300);
      await summary('shop-all').click();
      await dialog.locator('[data-plt-navbar-drawer-close]').click();
      await settle(page);
      assert.equal(await dialog.locator('details[open]').count(), 0, `${tag}: levels collapsed on close`);
      assert.equal(await summary('shop').getAttribute('aria-expanded'), 'false');
      if (width > 384) {
        await toggle.click();
        await page.mouse.click(width - 5, 400);
        await settle(page);
        assert.equal((await state(page)).open, false, `${tag}: backdrop closes`);
      }

      // Crossing to the desktop menu with the drawer open keeps it usable; once closed the toggle is gone.
      if (width === 768) {
        await toggle.click();
        await page.setViewportSize({width: 1200, height: 800});
        await settle(page);
        assert(await dialog.isVisible(), `${tag}: still rendered after the breakpoint`);
        await page.keyboard.press('Escape');
        await settle(page);
        assert.equal(await toggle.isVisible(), false, `${tag}: no toggle with the desktop menu`);
        await page.click('#outside');
        assert.equal(await page.locator('#outside').getAttribute('data-clicked'), 'true', `${tag}: page not inert`);
        assert.equal((await state(page)).overflow, '');
      }
      assert.deepEqual(errors, []);
      await page.close();
    }

    // Without JavaScript the invoker commands still open and close the native modal.
    const context = await browser.newContext({javaScriptEnabled: false, viewport: {width: 375, height: 800}});
    const page = await context.newPage();
    await page.goto(url);
    const dialog = page.locator('#menu-drawer');
    await page.click('[data-plt-navbar-toggle]');
    assert(await dialog.isVisible(), 'no JS: opens');
    await page.click('#HeaderDrawer-shop');
    await page.locator('#HeaderDrawer-shop-collections').waitFor({state: 'visible'});
    await page.click('[data-plt-navbar-drawer-close]');
    assert.equal(await dialog.isVisible(), false, 'no JS: closes');
    await context.close();
  } finally {
    await browser.close();
  }
}
