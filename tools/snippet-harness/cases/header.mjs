// Visual harness for fase-3-header: cart bubble, mega menu (open), drawer (open).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const theme = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

const readCss = (file) => fs.readFileSync(path.join(theme, 'assets', file), 'utf8');

const sectionFixture = {
  id: 'header-harness',
  settings: {
    menu_type_desktop: 'mega',
    menu_color_scheme: 'scheme-1',
    enable_country_selector: false,
    enable_language_selector: false,
    menu: {
      links: [
        {
          title: 'Shop',
          handle: 'shop',
          url: '/collections/all',
          child_active: false,
          levels: 2,
          links: [
            {
              title: 'All products',
              handle: 'all',
              url: '/collections/all',
              current: false,
              links: [
                {title: 'New', handle: 'new', url: '/collections/new', current: false},
                {title: 'Sale', handle: 'sale', url: '/collections/sale', current: false},
              ],
            },
            {
              title: 'Collections',
              handle: 'collections',
              url: '/collections',
              current: false,
              links: [
                {title: 'Lingerie', handle: 'lingerie', url: '/collections/lingerie', current: false},
                {title: 'Toys', handle: 'toys', url: '/collections/toys', current: false},
              ],
            },
          ],
        },
        {title: 'About', handle: 'about', url: '/pages/about', current: false, links: []},
      ],
    },
  },
};

const dawnRootTypo = `
<style data-harness="dawn-root-type">
  :root {
    --font-body-scale: 1.1;
    --font-scale-mobile: 0.8;
    --font-scale-tablet: 1;
    --font-scale-desktop: 1.1;
    --font-scale-widescreen: 1.2;
    --font-scale-fullhd: 1.3;
  }
  html {
    font-size: calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%);
  }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) {
    html { font-size: calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%); }
  }
  @media screen and (min-width: 1024px) {
    html { font-size: calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%); }
  }
</style>`;

const legacyCartBubble = `
  <a href="/cart" class="header__icon header__icon--cart link focus-inset" id="cart-icon-bubble-legacy">
    <span class="b-icon"><i class="b-icon">…</i></span>
    <div class="cart-count-bubble"><span aria-hidden="true">3</span></div>
    <p class="theme-meta">main @ c9b6948: Bulma b-icon + Alpine x-show/x-text</p>
  </a>`;

const drawerMarkup = (open = true) => `
  <header-drawer data-breakpoint="tablet">
    <details id="Details-menu-drawer-container" class="menu-drawer-container"${open ? ' open' : ''}>
      <summary class="header__icon header__icon--menu header__icon--summary link focus-inset" aria-label="Menu">
        <span aria-hidden="true">
          <svg class="icon icon-hamburger" viewBox="0 0 18 16"><path d="M1 2h16M1 8h16M1 14h16" stroke="currentColor" stroke-width="1"/></svg>
          <svg class="icon icon-close" viewBox="0 0 18 17"><path d="M1 1l16 15M17 1L1 16" stroke="currentColor" stroke-width="1"/></svg>
        </span>
      </summary>
      <div id="menu-drawer" class="gradient menu-drawer motion-reduce color-scheme-1">
        <div class="menu-drawer__inner-container">
          <nav class="menu-drawer__navigation">
            <ul class="menu-drawer__menu list-menu" role="list">
              <li><a class="menu-drawer__menu-item list-menu__item link link--text" href="/collections/all">Shop</a></li>
              <li><a class="menu-drawer__menu-item list-menu__item link link--text" href="/pages/about">About</a></li>
            </ul>
          </nav>
        </div>
      </div>
    </details>
  </header-drawer>`;

export default async ({engine}) => {
  const bubbleAsset = fs.readFileSync(path.join(theme, 'assets', 'header-cart-bubble.js'), 'utf8');

  const routes = {cart_url: '/cart', root_url: '/'};
  const cartEmpty = {item_count: 0, empty: true};
  const cartBusy = {item_count: 3, empty: false};

  const renderCartAnchor = async (cart) => {
    const tpl = `
      <a href="{{ routes.cart_url }}" class="header__icon header__icon--cart link focus-inset" id="cart-icon-bubble">
        <span class="svg-wrapper" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 16 16">
            <path d="M8 1a2.5 2.5 0 0 1 2.5 2.5V4h-5v-.5A2.5 2.5 0 0 1 8 1m3.5 3v-.5a3.5 3.5 0 1 0-7 0V4H1v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V4zM2 5h12v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/>
          </svg>
        </span>
        <span class="visually-hidden">Cart</span>
        <div class="cart-count-bubble" data-header-cart-count {% if cart.item_count == 0 %}hidden{% endif %}>
          {% if cart.item_count < 100 %}
            <span aria-hidden="true" data-header-cart-count-value>{{ cart.item_count }}</span>
          {% endif %}
          <span class="visually-hidden" data-header-cart-count-a11y>{{ cart.item_count }} items</span>
        </div>
      </a>`;
    return engine.parseAndRender(tpl, {cart, routes});
  };

  const megaOpen = await engine.parseAndRender(
    `{% render 'header-mega-menu', section: section %}`,
    {section: sectionFixture},
  );

  const bubble0 = await renderCartAnchor(cartEmpty);
  const bubble3 = await renderCartAnchor(cartBusy);

  const extraStyles = [
    'base.css',
    'component-list-menu.css',
    'component-menu-drawer.css',
    'component-mega-menu.css',
    'component-search.css',
    'plt-header-nav-compat.css',
  ]
    .map((f) => readCss(f))
    .join('\n');

  const searchIcon = fs.readFileSync(path.join(theme, 'assets', 'icon-search.svg'), 'utf8');
  const searchModal = (
    await engine.parseAndRender(
      `{% render 'header-search', input_id: 'Harness-Search' %}`,
      {section: sectionFixture, settings: {predictive_search_enabled: false}, routes, search: {terms: ''}},
    )
  ).replace('<span class="svg-wrapper">icon-search.svg</span>', `<span class="svg-wrapper">${searchIcon}</span>`);

  const mobileHeaderShell = (caseId, drawerOpen = true) => `
  <div class="shopify-section section-header" data-harness-case="${caseId}">
      <header class="header header--middle-left header--mobile-center drawer-menu page-width header--has-menu" style="--color-foreground:255,255,255;background:linear-gradient(100deg,#26232d 0%,#533278 65%,#f4436c 100%)">
        ${drawerMarkup(drawerOpen)}
      <a href="/" class="header__heading-link link link--text focus-inset">
        <div class="header__heading-logo-wrapper" style="width:130px;height:32px;background:#eee" aria-hidden="true"></div>
      </a>
      <div class="header__icons">
        ${searchModal}
        <a href="/account" class="header__icon header__icon--account small-hide link focus-inset" aria-label="Account">
          <span class="svg-wrapper" aria-hidden="true"><svg class="icon icon-account" viewBox="0 0 18 19"><path d="M9 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9c0-4 3-7 8-7s8 3 8 7" fill="none" stroke="currentColor"/></svg></span>
        </a>
        ${bubble3}
      </div>
    </header>
  </div>`;

  return `
<style data-harness="header-components">${extraStyles}</style>
${dawnRootTypo}
<style>
  a { color: #f4436c; } /* Simulate the theme's global accent overriding Dawn's layered links. */
  .harness-header-bar {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 24px; border-bottom: 1px solid #ddd; position: relative;
    min-height: 64px;
  }
  .harness-viewport { max-width: 100%; margin: 0 auto; }
  .mega-menu[open] .mega-menu__content,
  details.mega-menu[open] .mega-menu__content { opacity: 1; transform: translateY(0); }
  details[open].menu-drawer-container .menu-drawer { visibility: visible; transform: translateX(0); }
  .header__inline-menu { display: inline-flex; }
  @media (max-width: 989px) { .header__inline-menu { display: none; } }
</style>

<section class="case"><h3>Antes (main): burbuja Bulma + Alpine</h3>
  <div class="harness-header-bar harness-viewport">${legacyCartBubble}</div>
</section>

<section class="case"><h3>Después: burbuja svg-wrapper + data-header-cart-count (cart vacío / 3 ítems)</h3>
  <div class="harness-header-bar harness-viewport">
    ${bubble0}
    <span style="margin:0 24px">→</span>
    ${bubble3}
  </div>
</section>

<section class="case" data-harness-case="header-desktop-1440"><h3>Desktop 1440 — mega menu abierto</h3>
  <div class="header-wrapper color-scheme-1 gradient shopify-section section-header">
    <header class="header header--middle-left page-width header--has-menu" style="position:relative">
      ${megaOpen.replace('<details id="Details-HeaderMenu-1"', '<details id="Details-HeaderMenu-1" open')}
    </header>
  </div>
</section>

<section class="case" data-harness-case="header-tablet-768"><h3>Tablet 768 — drawer abierto</h3>
  ${mobileHeaderShell('header-tablet-768')}
</section>

<section class="case" data-harness-case="header-mobile-390"><h3>Móvil 390 — drawer abierto</h3>
  ${mobileHeaderShell('header-mobile-390')}
</section>

<section class="case" data-harness-case="header-tablet-788"><h3>Tablet 788 — iconos del header</h3>
  ${mobileHeaderShell('header-tablet-788', false)}
</section>

<section class="case" data-harness-case="header-desktop-icons-1440"><h3>Desktop 1440 — tamaño previo del carrito</h3>
  ${mobileHeaderShell('header-desktop-icons-1440')}
</section>

<script defer>${bubbleAsset}
document.dispatchEvent(new CustomEvent('plt:cart-updated', {bubbles:true, detail:{item_count:5}}));
</script>
<p class="theme-meta case">Simula <code>plt:cart-updated</code> → contador 5 (emisión automática vía <code>plt-cart-drawer-bridge.js</code>).</p>`;
};

export async function verify({root}) {
  const {chromium} = await import('playwright');
  const htmlPath = harnessOutPath(root, 'header');
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLT_CHROME_PATH || undefined,
  });

  const assertHeaderIcons = async (page, caseId, includeAccount = false, expectedColor = 'rgb(255, 255, 255)', checkGeometry = true) => {
    const iconSelectors = [
      ['menu', `[data-harness-case="${caseId}"] summary.header__icon--menu`],
      ['search', `[data-harness-case="${caseId}"] summary.header__icon--search`],
      ...(includeAccount
        ? [['account', `[data-harness-case="${caseId}"] .header__icon--account`]]
        : []),
      ['cart', `[data-harness-case="${caseId}"] #cart-icon-bubble`],
    ];

    for (const [name, selector] of iconSelectors) {
      const box = await page.$eval(selector, (el) => {
        const target = el.getBoundingClientRect();
        const glyph = el.querySelector('svg.icon-hamburger, .svg-wrapper > svg');
        const glyphStyle = getComputedStyle(glyph);
        return {
          width: target.width,
          height: target.height,
          glyphWidth: parseFloat(glyphStyle.width),
          glyphHeight: parseFloat(glyphStyle.height),
          color: glyphStyle.color,
        };
      });
      if (checkGeometry && (box.width !== 44 || box.height !== 44)) {
        throw new Error(`${name} hit target is ${box.width}x${box.height}px, expected 44x44px`);
      }
      if (checkGeometry && (box.glyphWidth !== 20 || box.glyphHeight !== 20)) {
        throw new Error(`${name} glyph is ${box.glyphWidth}x${box.glyphHeight}px, expected 20x20px`);
      }
      if (box.color !== expectedColor) {
        throw new Error(`${name} icon color is ${box.color}, expected ${expectedColor}`);
      }
    }
  };

  try {
    for (const [caseId, viewport, assert] of [
      [
        'header-mobile-390',
        {width: 390, height: 900},
        async (page) => {
          const itemFont = await page.$eval(
            '#Details-menu-drawer-container .menu-drawer__menu-item',
            (el) => parseFloat(getComputedStyle(el).fontSize),
          );
          if (itemFont < 20) {
            throw new Error(`móvil drawer: font-size ${itemFont}px < 20px`);
          }
          const headerH = await page.$eval('[data-harness-case="header-mobile-390"] .header', (el) =>
            el.getBoundingClientRect().height,
          );
          if (headerH > 90) {
            throw new Error(`móvil header alto ${headerH}px > 90px`);
          }
          await assertHeaderIcons(page, 'header-mobile-390');
        },
      ],
      [
        'header-tablet-768',
        {width: 768, height: 900},
        async (page) => {
          const drawerW = await page.$eval('#menu-drawer.menu-drawer', (el) =>
            el.getBoundingClientRect().width,
          );
          if (drawerW < 600) {
            throw new Error(`tablet drawer ancho ${drawerW}px < 600px`);
          }
          const itemFont = await page.$eval(
            '#Details-menu-drawer-container .menu-drawer__menu-item',
            (el) => parseFloat(getComputedStyle(el).fontSize),
          );
          if (itemFont < 20) {
            throw new Error(`tablet drawer: font-size ${itemFont}px < 20px`);
          }
          await assertHeaderIcons(page, 'header-tablet-768', true);
        },
      ],
      [
        'header-tablet-788',
        {width: 788, height: 900},
        async (page) => {
          await assertHeaderIcons(page, 'header-tablet-788', true);
          await page.locator('[data-harness-case="header-tablet-788"] .header').screenshot({
            path: path.join(path.dirname(htmlPath), 'header-icons-788.png'),
          });
        },
      ],
      [
        'header-desktop-1440',
        {width: 1440, height: 900},
        async (page) => {
          const linkCount = await page.$$eval('.mega-menu__link', (els) => els.length);
          if (linkCount < 4) {
            throw new Error(`mega-menu: expected links, got ${linkCount}`);
          }
          const level2Font = await page.$eval('.mega-menu__link--level-2', (el) =>
            parseFloat(getComputedStyle(el).fontSize),
          );
          if (level2Font < 14) {
            throw new Error(`mega-menu level-2 font ${level2Font}px < 14px`);
          }
          const cartGlyph = await page.$eval(
            '[data-harness-case="header-desktop-icons-1440"] #cart-icon-bubble .svg-wrapper > svg',
            (el) => {
              const rect = el.getBoundingClientRect();
              return {width: rect.width, height: rect.height};
            },
          );
          if (cartGlyph.width !== 44 || cartGlyph.height !== 44) {
            throw new Error(`desktop cart glyph changed to ${cartGlyph.width}x${cartGlyph.height}px`);
          }
          await assertHeaderIcons(page, 'header-desktop-icons-1440', true, 'rgb(255, 255, 255)', false);
          await page.locator('[data-harness-case="header-desktop-icons-1440"] .header')
            .evaluate((el) => el.style.setProperty('--color-foreground', '35,31,32'));
          await assertHeaderIcons(page, 'header-desktop-icons-1440', true, 'rgb(35, 31, 32)', false);
        },
      ],
    ]) {
      const page = await browser.newPage({viewport});
      await page.goto(`file://${path.resolve(htmlPath)}`, {waitUntil: 'load'});
      await assert(page);
    }
  } finally {
    await browser.close();
  }
}