// WP-04 (C22a): the header bar on the DS Navbar primitives.
//
// Renders the real section (sections/header.liquid with its snippets, up to the JSON-LD) for the two inline menu
// types, with the production cascade: base.css in @layer legacy (render.mjs), then the sheets and inline styles the
// section and layout/theme.liquid load unlayered, and the production root scale. Checks that icon actions use
// `plt-navbar__icon-action`, that triggers no longer carry Dawn's header__menu-item classes, and the resulting
// geometry on mobile, tablet and desktop. The drawer itself is covered by header-drawer (C22c).
// C80j: the section carries no Shopify color class, and every panel it opens takes the DS light surface.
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

// C22db: layouts that decide which search toggle shows, and the cart bubble with an empty or three-digit cart.
const variants = {
  centre: {settings: {logo_position: 'top-center'}},
  nomenu: {settings: {menu: null}},
  'centre-nomenu': {settings: {logo_position: 'top-center', menu: null}},
  'empty-cart': {cart: 0},
  'full-cart': {cart: 120},
  // C22dc: the grid and logo layouts.
  'top-left': {settings: {logo_position: 'top-left'}, logo: true},
  'middle-left': {logo: true},
  'middle-center': {settings: {logo_position: 'middle-center'}, logo: true},
  'top-center': {settings: {logo_position: 'top-center'}, logo: true},
  'drawer-type': {settings: {menu_type_desktop: 'drawer'}, logo: true},
  'mobile-left': {settings: {mobile_logo_position: 'left'}, logo: true},
  reduce: {settings: {sticky_header_type: 'reduce-logo-size', show_line_separator: true}, logo: true},
  home: {logo: true, index: true},
};

const scope = (menuType, {settings = {}, cart = 3, logo = false, index = false} = {}) => ({
  section: {
    id: 'header-harness',
    blocks: [],
    settings: {
      logo_position: 'middle-left',
      mobile_logo_position: 'center',
      menu,
      menu_type_desktop: menuType,
      sticky_header_type: 'none',
      enable_country_selector: true,
      enable_language_selector: true,
      margin_bottom: 0,
      padding_top: 20,
      padding_bottom: 12,
      ...settings,
    },
  },
  settings: {
    predictive_search_enabled: false,
    inputs_shadow_vertical_offset: 0,
    logo: logo ? {aspect_ratio: 4, alt: 'Logo'} : null,
    logo_width: 130,
  },
  shop: {name: 'Play Love Toys', customer_accounts_enabled: true},
  routes: {root_url: '/', cart_url: '/cart', search_url: '/search', account_login_url: '/account/login'},
  request: {page_type: index ? 'index' : 'page'},
  search: {terms: ''},
  cart: {item_count: cart},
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
  /* C80kc: layout/theme.liquid no longer declares .color-<scheme> tokens, and the header group no longer saves color_scheme. */
  @media screen and (min-width: 769px) { html { font-size: calc(1.1 * 62.5%); } }
  @media screen and (min-width: 1024px) { html { font-size: calc(1.1 * 1.1 * 62.5%); } }
  @media screen and (min-width: 1216px) { html { font-size: calc(1.1 * 1.2 * 62.5%); } }
  @media screen and (min-width: 1408px) { html { font-size: calc(1.1 * 1.3 * 62.5%); } }
</style>`;

const sheet = (file) => `<style data-source="${file}">${read(`assets/${file}`)}</style>`;

export default async ({engine}) => {
  // C80kc (decision 2): header schema and header group carry no Shopify color scheme.
  const headerSchema = JSON.parse(read('sections/header.liquid').split('{% schema %}')[1].replace('{% endschema %}', ''));
  for (const id of ['color_scheme', 'menu_color_scheme']) {
    assert.ok(!headerSchema.settings.some((s) => s.id === id), `C80kc: header schema has no ${id}`);
    assert.doesNotMatch(read('sections/header-group.json'), new RegExp(`"${id}"`), `C80kc: header-group.json saves no ${id}`);
  }
  engine.registerFilter('inline_asset_content', (file) => read(path.join('assets', file)).trim());
  engine.registerFilter('stylesheet_tag', () => '');
  const logoSrc = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="260" height="65"/>');
  engine.registerFilter('image_url', () => logoSrc);
  engine.registerFilter('image_tag', (url, ...args) => {
    const options = Object.fromEntries(args.filter(Array.isArray));
    return `<img src="${url}" class="${options.class}" width="${options.width}" height="${options.height}" alt="${options.alt}">`;
  });

  const source = read('sections/header.liquid');
  const bar = source
    .slice(0, source.indexOf('{%- capture same_as_raw -%}'))
    .replace(/\{%-? style -?%\}/g, '<style>')
    .replace(/\{%-? endstyle -?%\}/g, '</style>')
    .replace(/<link rel="stylesheet"[^\n]*\n/g, '')
    .replace(/<script src=[^\n]*\n/g, '');
  const render = (menuType, variant) =>
    engine.parseAndRender(bar, scope(menuType, variant), {globals: scope(menuType, variant)});
  const mega = await render('mega');
  const dropdown = await render('dropdown');
  const others = [];
  for (const [name, variant] of Object.entries(variants)) {
    others.push(`<template id="${name}"><div class="shopify-section section-header">${await render('mega', variant)}</div></template>`);
  }

  return `${productionRoot}
<template id="mega"><div class="shopify-section section-header">${mega}</div></template>
<template id="dropdown"><div class="shopify-section section-header">${dropdown}</div></template>
${others.join('\n')}
<div id="stage"></div>
<script>
  document.documentElement.classList.add('js');
  document.getElementById('stage').append(
    document.getElementById(location.hash.slice(1) || 'mega').content.cloneNode(true),
  );
</script>`;
};

// C22da: the header loads no Dawn sheet, and the price sheet it used to load site-wide goes with its consumers.
function verifyHeaderSheets(root) {
  const source = (file) => fs.readFileSync(path.join(root, file), 'utf8');
  const header = source('sections/header.liquid');
  assert.doesNotMatch(header, /rel="stylesheet"|stylesheet_tag/, 'header.liquid loads no sheet');
  assert.doesNotMatch(header, /component-(?:list-menu|price)\.css|\.list-menu/, 'header.liquid: no Dawn menu or price CSS');

  const layout = source('layout/theme.liquid');
  const priceOnSearch =
    /if settings\.predictive_search_enabled and template\.name == 'search' -%\}\s*<link[^>]*'component-price\.css'[^>]*>\s*\{%- endif -%\}\s*\{% sections 'header-group' %\}/;
  assert.match(layout, priceOnSearch, 'search template: price sheet for the Dawn predictive search, before the header');
  assert.equal(layout.match(/'component-price\.css'/g).length, 1, 'the layout loads the price sheet only there');
  // C73: the order page keeps the price sheet for .unit-price but no longer loads customer.css.
  assert.match(source('sections/main-order.liquid'), /'component-price\.css'/, 'order page keeps the .unit-price sheet');
  assert.doesNotMatch(source('sections/main-order.liquid'), /'customer\.css'/, 'order page: customer.css gone (C73)');

  // Every section that renders a snippet with Dawn price classes still loads their sheet.
  for (const file of ['featured-collection', 'main-collection', 'main-collection-sanity', 'quick-order-list']) {
    assert.match(source(`sections/${file}.liquid`), /'component-price\.css'/, file);
  }

  const base = source('assets/base.css');
  assert.doesNotMatch(base, /\.header__(?:menu(?![\w-])|menu-item|active-menu-item|submenu)|\.list-menu/, 'base.css: dead menu rules');
  assert.match(base, /\.global-settings-popup\s*\{/, 'base.css keeps the quick add popup rule');
}

// C22db: icons, cart bubble and search drawer come from the DS and utilities, not from base.css.
function verifyIconShell(root) {
  const source = (file) => fs.readFileSync(path.join(root, file), 'utf8');
  assert.doesNotMatch(
    source('assets/base.css'),
    /\.header__icon|\.cart-count-bubble|\.header__search|\.search-modal|\.modal-overlay/,
    'base.css: no header icon, cart bubble or search drawer rules',
  );
  const [, liquid] = source('sections/header.liquid').match(/<div\n\s*class="([^"]*)"\n\s*data-header-cart-count\n/);
  const [, script] = source('assets/header-cart-bubble.js').match(/const BUBBLE_CLASS =\s*'([^']*)';/);
  assert.equal(script, liquid, 'a bubble created by header-cart-bubble.js matches the server-rendered one');
}

// C22dc: grid, logo and drawer placement come from utilities in the section, not from base.css.
const DESKTOP_LAYOUTS = [
  // [variant, grid areas, logo placement, menu row]
  ['middle-left', '"heading navigation icons"', 'left', 'inline'],
  ['top-left', '"heading icons" "navigation navigation"', 'left', 'below'],
  ['middle-center', '"navigation heading icons"', 'centre', 'inline'],
  ['top-center', '"left-icons heading icons" "navigation navigation navigation"', 'centre', 'below'],
  ['drawer-type', '"navigation heading icons"', null, null],
];

async function verifyLayouts(browser, url) {
  const page = await browser.newPage({viewport: {width: 1440, height: 800}, reducedMotion: 'reduce'});
  const load = async (name, width) => {
    await page.setViewportSize({width, height: 800});
    await page.goto('about:blank');
    await page.goto(`${url}#${name}`);
  };
  const measure = () =>
    page.evaluate(() => {
      const header = document.querySelector('#stage .header');
      const style = getComputedStyle(header);
      const box = (selector) => {
        const el = document.querySelector(`#stage ${selector}`);
        if (!el || !el.checkVisibility()) return null;
        const {left, right, top, bottom, width} = el.getBoundingClientRect();
        return {left, right, top, bottom, width, centreX: left + width / 2};
      };
      return {
        areas: style.gridTemplateAreas,
        padding: [style.paddingTop, style.paddingLeft].map(parseFloat),
        root: parseFloat(getComputedStyle(document.documentElement).fontSize),
        header: box('.header'),
        logo: box('.header a[href="/"] img'),
        nav: box('.header .header__inline-menu'),
        drawer: box('header-drawer'),
        border: getComputedStyle(document.querySelector('#stage .header-wrapper')).borderBottomWidth,
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    });

  for (const [name, areas, logo, menuRow] of DESKTOP_LAYOUTS) {
    await load(name, 1440);
    const m = await measure();
    const tag = `${name} 1440px`;
    assert.equal(m.areas, areas, `${tag}: grid areas`);
    assert.equal(m.overflow, 0, `${tag}: no horizontal overflow`);
    assert.equal(m.padding[0], 20, `${tag}: padding_top setting`);
    assert(Math.abs(m.padding[1] - 3 * m.root) < 0.1, `${tag}: side padding follows the root scale, got ${m.padding[1]}`);
    if (logo === 'left') assert(m.logo.left < 80, `${tag}: logo on the left, got ${m.logo.left}`);
    if (logo === 'centre') assert(Math.abs(m.logo.centreX - m.header.centreX) < 2, `${tag}: logo centred, got ${m.logo.centreX}`);
    if (menuRow === 'inline') assert(m.nav.top < m.logo.bottom && m.nav.bottom > m.logo.top, `${tag}: menu on the logo row`);
    if (menuRow === 'below') assert(m.nav.top >= m.logo.bottom, `${tag}: menu below the logo`);
    assert.equal(Boolean(m.drawer), name === 'drawer-type', `${tag}: menu toggle`);
    // An open modal drawer stays rendered: inside display: none it would leave the page inert.
    const display = await page.$eval('#stage header-drawer', (el) => {
      el.querySelector('dialog').showModal();
      return getComputedStyle(el).display;
    });
    assert.notEqual(display, 'none', `${tag}: open drawer stays rendered`);
  }

  for (const [name, side] of [['middle-left', 'centre'], ['top-center', 'centre'], ['mobile-left', 'left']]) {
    await load(name, 375);
    const m = await measure();
    const tag = `${name} 375px`;
    assert.equal(m.areas, '"left-icons heading icons"', `${tag}: grid areas`);
    assert.equal(m.overflow, 0, `${tag}: no horizontal overflow`);
    assert.deepEqual(m.padding, [13, 30], `${tag}: padding`);
    assert.equal(m.nav, null, `${tag}: inline menu hidden`);
    assert(m.drawer.left < m.logo.left, `${tag}: menu toggle before the logo`);
    // The icon column is wider than its 1fr share on phones, so the logo sits a few px left of the middle.
    if (side === 'centre') assert(Math.abs(m.logo.centreX - m.header.centreX) < 8, `${tag}: logo centred, got ${m.logo.centreX}`);
    if (side === 'left') assert(m.logo.left - m.drawer.right < 12, `${tag}: logo next to the toggle, got ${m.logo.left}`);
  }

  await load('home', 1440);
  assert.equal(await page.locator('#stage h1 a[href="/"] img').count(), 1, 'home: the logo sits in the h1');
  assert((await measure()).logo.left < 80, 'home: logo on the left');

  // reduce-logo-size: the logo shrinks to 75% once sticky-header.js marks the section; the separator follows the setting.
  await load('reduce', 1440);
  const full = await measure();
  assert.equal(full.border, '1px', 'separator line');
  await page.$eval('#stage .section-header', (el) => el.classList.add('scrolled-past-header'));
  await page.waitForFunction(
    (width) => document.querySelector('#stage .header a[href="/"] img').getBoundingClientRect().width < width * 0.8,
    full.logo.width,
  );
  await load('middle-left', 1440);
  assert.equal((await measure()).border, '0px', 'no separator line');
  await page.close();
}

// One search toggle per layout: [menu type or variant, width, side]. A centred logo without a menu has none below
// 990px, as before C22db.
const searchToggles = [
  ['mega', 375, 'right'], ['mega', 1440, 'right'],
  ['centre', 375, 'right'], ['centre', 1440, 'left'],
  ['nomenu', 375, 'left'], ['nomenu', 1440, 'right'],
  ['centre-nomenu', 375, null], ['centre-nomenu', 1440, 'left'],
];

async function verifyIconsAndSearch(browser, url) {
  const page = await browser.newPage({viewport: {width: 375, height: 800}});
  const load = async (name, width) => {
    await page.setViewportSize({width, height: 800});
    await page.goto('about:blank');
    await page.goto(`${url}#${name}`);
  };

  for (const [name, width, side] of searchToggles) {
    await load(name, width);
    const toggles = await page.$$eval('#stage .header__search', (els) =>
      els.filter((el) => el.checkVisibility()).map((el) => (el.getBoundingClientRect().left < innerWidth / 2 ? 'left' : 'right')),
    );
    assert.deepEqual(toggles, side ? [side] : [], `${name} ${width}px: search toggle`);
  }

  for (const width of [375, 990]) {
    for (const [name, count] of [['empty-cart', null], ['mega', '3'], ['full-cart', '']]) {
      await load(name, width);
      const bubble = await page.$eval('#stage [data-header-cart-count]', (el) => {
        const {width: w, height: h} = el.getBoundingClientRect();
        return {visible: el.checkVisibility(), w, h, value: el.querySelector('[data-header-cart-count-value]')?.textContent.trim() ?? ''};
      });
      const tag = `${name} ${width}px: cart bubble`;
      if (count === null) {
        assert.equal(bubble.visible, false, `${tag} hidden`);
        continue;
      }
      assert(bubble.visible, `${tag} shown`);
      assert.equal(bubble.value, count, tag);
      // A count of 100 or more shows an empty badge, never a collapsed one.
      assert(bubble.w >= 20 && bubble.h >= 20, `${tag} ${bubble.w}x${bubble.h}`);
    }

    await load('mega', width);
    const toggle = page.locator('#stage .header__search:visible summary');
    await toggle.evaluate((el) => (el.parentElement.open = true));
    const open = await page.$eval('#stage .header__search details[open]', (details) => {
      const box = (selector) => details.querySelector(selector).getBoundingClientRect();
      // The fallback form and the DS predictive search both render a field; only one of them shows.
      const input = [...details.querySelectorAll('input[type="search"]')].find((el) => el.checkVisibility());
      const field = input.getBoundingClientRect();
      const panel = box('.search-modal');
      const close = box('.search-modal button[aria-label]');
      const scrim = getComputedStyle(details.querySelector('.modal-overlay'), '::after');
      const hit = (r) => document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return {
        field: [field.left, field.top, field.right, field.width],
        panel: [panel.top, panel.bottom],
        fieldOnTop: hit(field)?.matches('input[type="search"], label') ?? false,
        close: [close.width, close.height, close.right],
        scrim: [scrim.content, scrim.position, parseFloat(scrim.height)],
        viewport: innerWidth,
      };
    });
    const tag = `search drawer ${width}px`;
    const [left, top, right, fieldWidth] = open.field;
    assert(left >= 0 && top >= 0 && right <= open.viewport && fieldWidth >= 200, `${tag}: field ${open.field}`);
    assert(open.fieldOnTop, `${tag}: nothing paints over the field`);
    assert(open.close[0] >= 40 && open.close[1] >= 40 && open.close[2] <= open.viewport, `${tag}: close ${open.close}`);
    assert(open.scrim[0] === '""' && open.scrim[1] === 'absolute' && open.scrim[2] >= 800, `${tag}: scrim ${open.scrim}`);
    await assertLightPanel(page, '#stage .header__search details[open] .search-modal', tag);
    await page.screenshot({path: path.join(path.dirname(harnessOutPath(process.cwd(), CASE)), `${CASE}-search-${width}.png`)});
  }
  await page.close();
}

// C80j: an open panel is a light ground, and each of its texts reads on it (WCAG AA, 4.5:1).
async function assertLightPanel(page, selector, tag) {
  const panel = await page.$eval(selector, (root) => {
    const canvas = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
    const rgba = (color) => {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = color;
      canvas.fillRect(0, 0, 1, 1);
      return [...canvas.getImageData(0, 0, 1, 1).data];
    };
    const luminance = (color) => {
      const [r, g, b] = color.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ground = (el) => {
      for (let node = el; node; node = node.parentElement) {
        const color = rgba(getComputedStyle(node).backgroundColor);
        if (color[3] === 255) return color.slice(0, 3);
      }
      return [255, 255, 255];
    };
    const texts = [...root.querySelectorAll('*')].filter(
      (el) =>
        el.checkVisibility({visibilityProperty: true}) &&
        !el.closest('.sr-only') &&
        [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim()),
    );
    return {
      ground: luminance(ground(root)),
      texts: texts.map((el) => {
        const back = ground(el);
        const [r, g, b, a] = rgba(getComputedStyle(el).color);
        const ink = [r, g, b].map((v, i) => (v * a + back[i] * (255 - a)) / 255);
        const [high, low] = [luminance(ink), luminance(back)].sort((x, y) => y - x);
        return {text: el.textContent.trim(), ratio: (high + 0.05) / (low + 0.05)};
      }),
    };
  });
  assert(panel.ground > 0.8, `${tag}: light surface, got luminance ${panel.ground.toFixed(2)}`);
  assert(panel.texts.length > 0, `${tag}: the panel has text`);
  assert.deepEqual(panel.texts.filter(({ratio}) => ratio < 4.5), [], `${tag}: legible text`);
}

// C22dc: no header grid, logo or menu rules left in base.css, and no raw <style> in the section.
function verifyShell(root) {
  const source = (file) => fs.readFileSync(path.join(root, file), 'utf8');
  assert.doesNotMatch(
    source('assets/base.css'),
    /\.header(?![\w-])(?!\s+predictive-search)|\.header--|\.header__heading|\.header__inline-menu|\.header-wrapper|drawer-menu|header-drawer|account-icon/,
    'base.css: no header grid or logo rules',
  );
  const header = source('sections/header.liquid');
  assert.doesNotMatch(header, /<style\b/, 'header.liquid: no raw <style>');
  assert.doesNotMatch(header, /\bcolor-\{\{/, 'header.liquid: no Shopify color class (EX-1)');
  const registry = JSON.parse(source('docs/ds-migration-registry.json'));
  assert.equal(registry.components.find(({id}) => id === 'header').status, 'migrated');
}

export async function verify({root}) {
  verifyHeaderSheets(root);
  verifyShell(root);
  verifyIconShell(root);
  // R20/R21: Dawn's cart icons are retired. snippets/icon-accordion.liquid builds file names from the merchant's icon
  // setting (cart_empty -> icon-cart-empty.svg, cart -> icon-cart.svg), so no section or block may offer those values.
  assertRetiredAsset(root, 'icon-cart-empty.svg');
  assertRetiredAsset(root, 'icon-cart.svg');
  // R30: Dawn's list menu sheet had no loader left after C22da.
  assertRetiredAsset(root, 'component-list-menu.css');
  for (const dir of ['sections', 'blocks', 'snippets', 'templates']) {
    for (const file of fs.readdirSync(path.join(root, dir), {recursive: true})) {
      if (!/\.(?:liquid|json)$/.test(file)) continue;
      const source = fs.readFileSync(path.join(root, dir, file), 'utf8');
      assert.doesNotMatch(source, /['"]cart[_-]empty['"]/, `${dir}/${file}`);
      // 'cart' is also a template name and a form id: only a schema option, a saved icon setting or a render argument counts.
      assert.doesNotMatch(source, /"(?:value|default|icon(?:_\d+)?)"\s*:\s*"cart"|\bicon:\s*['"]cart['"]/, `${dir}/${file}`);
    }
  }

  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  const url = pathToFileURL(harnessOutPath(root, CASE)).href;
  try {
    await verifyIconsAndSearch(browser, url);
    await verifyLayouts(browser, url);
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
            selectors: visible('plt-market-selector summary').map(info),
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
          await assertLightPanel(page, '#stage #PLT-MegaMenu-shop', `${tag}: mega menu`);
          await page.keyboard.press('Escape');
          await page.waitForFunction(() => document.getElementById('HeaderMenu-shop').getAttribute('aria-expanded') === 'false');
        }
        await page.locator('#stage').screenshot({
          path: path.join(path.dirname(harnessOutPath(root, CASE)), `${CASE}-${type}-${width}.png`),
        });
        if (type === 'dropdown' && width >= 990) {
          await page.click('#HeaderMenu-shop');
          await assertLightPanel(page, '#HeaderMenu-MenuList-1', `${tag}: dropdown`);
        }
        // Country list and drawer, both opened from the bar.
        if (type === 'mega' && width >= 990) {
          await page.click('#stage #Details-HeaderCountry summary');
          await assertLightPanel(page, '#stage #Details-HeaderCountry ul', `${tag}: country list`);
        }
        if (type === 'mega' && width < 990) {
          await page.click('#stage header-drawer [data-plt-navbar-toggle]');
          await assertLightPanel(page, '#stage #menu-drawer', `${tag}: drawer`);
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
