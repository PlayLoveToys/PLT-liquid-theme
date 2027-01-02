// Visual harness for fase-3-header: cart bubble, mega menu (open) and the bar icons on mobile/tablet/desktop.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const theme = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

// theme.css and base.css come from render.mjs with the production cascade (base.css in @layer legacy). Loading
// base.css again here, unlayered, would beat the DS utilities that size the icons since C22db.
// C22db: the fixtures take their classes from the real markup, so the icons are measured with what Shopify renders.
const headerSource = fs.readFileSync(path.join(theme, 'sections', 'header.liquid'), 'utf8');
const classOf = (pattern) => {
  const [, value] = headerSource.match(pattern) ?? [];
  if (!value) throw new Error(`header.liquid: no classes for ${pattern}`);
  return value.replace(/\{%.*?%\}/g, '').trim();
};
const cartClass = classOf(/class="(header__icon header__icon--cart[^"]*)" id="cart-icon-bubble"/);
const accountClass = classOf(/class="(header__icon header__icon--account.*?)"\n/);
// C22dc: the grid and logo classes are computed in Liquid; run the section's own layout lines for the fixture
// (middle-left logo, centred on mobile, drawer menu on desktop).
const [, headerLayout] = headerSource.match(/(# header-layout[\s\S]*?)\n\s*# C22db:/) ?? [];
if (!headerLayout) throw new Error('header.liquid: no header-layout block');
const layoutScope = {
  section: {settings: {logo_position: 'middle-left', mobile_logo_position: 'center', menu_type_desktop: 'drawer', menu: {links: []}}},
  request: {page_type: 'page'},
};
const layoutClass = (engine, name) => engine.parseAndRender(`{% liquid\n${headerLayout}\necho ${name}\n%}`, layoutScope);
const iconsClass = classOf(/<div class="(header__icons .*?)\{% if/);
const bubbleClass = classOf(/<div\n\s*class="([^"]*)"\n\s*data-header-cart-count\n/);
const accountWrapper = classOf(/<span class="(svg-wrapper[^"]*)">\{\{ 'icon-account\.svg'/);
const cartWrapper = classOf(/<span class="(svg-wrapper[^"]*)" aria-hidden="true">\n\s*<svg/);
const toggleWrapper = fs
  .readFileSync(path.join(theme, 'snippets', 'header-drawer.liquid'), 'utf8')
  .match(/<span class="(svg-wrapper[^"]*)">\s*\{\{- 'icon-hamburger\.svg'/)[1];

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

// The drawer toggle of snippets/header-drawer.liquid; the open drawer itself is covered by the header-drawer case (C22c).
const drawerToggle = (drawerClass) => `
  <header-drawer class="${drawerClass}">
    <plt-navbar class="flex">
      <button type="button" class="header__icon header__icon--menu plt-navbar__icon-action d-btn d-btn-ghost d-btn-square box-border" aria-label="Menu">
        <span class="${toggleWrapper}">
          <svg class="icon icon-hamburger" viewBox="0 0 18 16"><path d="M1 2h16M1 8h16M1 14h16" stroke="currentColor" stroke-width="1"/></svg>
        </span>
      </button>
    </plt-navbar>
  </header-drawer>`;

export default async ({engine}) => {
  const bubbleAsset = fs.readFileSync(path.join(theme, 'assets', 'header-cart-bubble.js'), 'utf8');

  const routes = {cart_url: '/cart', root_url: '/'};
  const cartEmpty = {item_count: 0, empty: true};
  const cartBusy = {item_count: 3, empty: false};

  const renderCartAnchor = async (cart) => {
    const tpl = `
      <a href="{{ routes.cart_url }}" class="${cartClass}" id="cart-icon-bubble">
        <span class="${cartWrapper}" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 16 16">
            <path d="M8 1a2.5 2.5 0 0 1 2.5 2.5V4h-5v-.5A2.5 2.5 0 0 1 8 1m3.5 3v-.5a3.5 3.5 0 1 0-7 0V4H1v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V4zM2 5h12v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/>
          </svg>
        </span>
        <span class="visually-hidden">Cart</span>
        <div class="${bubbleClass}" data-header-cart-count {% if cart.item_count == 0 %}hidden{% endif %}>
          {% if cart.item_count < 100 %}
            <span aria-hidden="true" data-header-cart-count-value>{{ cart.item_count }}</span>
          {% endif %}
          <span class="visually-hidden" data-header-cart-count-a11y>{{ cart.item_count }} items</span>
        </div>
      </a>`;
    return engine.parseAndRender(tpl, {cart, routes});
  };

  const megaOpen = (
    await engine.parseAndRender(
      `{% render 'header-mega-menu', section: section %}`,
      {section: sectionFixture},
    )
  ).replace('data-open="false"', 'data-open="true"');

  const bubble0 = await renderCartAnchor(cartEmpty);
  const bubble3 = await renderCartAnchor(cartBusy);

  const searchIcon = fs.readFileSync(path.join(theme, 'assets', 'icon-search.svg'), 'utf8');
  const searchModal = (
    await engine.parseAndRender(
      `{% render 'header-search', input_id: 'Harness-Search' %}`,
      {section: sectionFixture, settings: {predictive_search_enabled: false}, routes, search: {terms: ''}},
    )
  ).replace(/(<span class="svg-wrapper[^"]*">)icon-search\.svg(<\/span>)/, (match, open, close) => open + searchIcon + close);

  const [headerClass, headingLinkClass, logoWrapperClass, drawerClass] = await Promise.all(
    ['header_class', 'heading_link_class', 'logo_wrapper_class', 'drawer_class'].map((name) => layoutClass(engine, name)),
  );

  const mobileHeaderShell = (caseId) => `
  <div class="shopify-section section-header" data-harness-case="${caseId}">
      <header class="${headerClass}" style="--header-side-padding:3rem;--header-toggle-pull:-1.2rem;--header-logo-padding:0.25rem;--plt-navbar-icon-color:#ffffff;background:linear-gradient(100deg,#26232d 0%,#533278 65%,#f4436c 100%)">
        ${drawerToggle(drawerClass)}
      <a href="/" class="${headingLinkClass}">
        <div class="${logoWrapperClass}" style="width:130px;height:32px;background:#eee" aria-hidden="true"></div>
      </a>
      <div class="${iconsClass}">
        ${searchModal}
        <a href="/account" class="${accountClass} max-[750px]:hidden" aria-label="Account">
          <span class="${accountWrapper}" aria-hidden="true"><svg class="icon icon-account" viewBox="0 0 18 19"><path d="M9 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9c0-4 3-7 8-7s8 3 8 7" fill="none" stroke="currentColor"/></svg></span>
        </a>
        ${bubble3}
      </div>
    </header>
  </div>`;

  return `
${dawnRootTypo}
<style>
  a { color: #f4436c; } /* Simulate the theme's global accent overriding Dawn's layered links. */
  .harness-header-bar {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 24px; border-bottom: 1px solid #ddd; position: relative;
    min-height: 64px;
  }
  .harness-viewport { max-width: 100%; margin: 0 auto; }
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
    <header class="header" style="position:relative">
      ${megaOpen.replace('<details id="Details-HeaderMenu-1"', '<details id="Details-HeaderMenu-1" open')}
    </header>
  </div>
</section>

<section class="case" data-harness-case="header-tablet-768"><h3>Tablet 768 — iconos del header</h3>
  ${mobileHeaderShell('header-tablet-768')}
</section>

<section class="case" data-harness-case="header-mobile-390"><h3>Móvil 390 — iconos del header</h3>
  ${mobileHeaderShell('header-mobile-390')}
</section>

<section class="case" data-harness-case="header-tablet-788"><h3>Tablet 788 — iconos del header</h3>
  ${mobileHeaderShell('header-tablet-788')}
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
      ['menu', `[data-harness-case="${caseId}"] button.header__icon--menu`],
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
          const linkCount = await page.$$eval('.plt-megamenu__link', (els) => els.length);
          if (linkCount < 4) {
            throw new Error(`mega-menu: expected links, got ${linkCount}`);
          }
          const level2Font = await page.$eval('.plt-megamenu__title', (el) =>
            parseFloat(getComputedStyle(el).fontSize),
          );
          if (level2Font < 14) {
            throw new Error(`mega-menu column title font ${level2Font}px < 14px`);
          }
          const cartGlyph = await page.$eval(
            '[data-harness-case="header-desktop-icons-1440"] #cart-icon-bubble .svg-wrapper > svg',
            (el) => {
              const rect = el.getBoundingClientRect();
              return {width: rect.width, height: rect.height};
            },
          );
          // The size the real section renders at 990/1440, before and after C22db: the 44px wrapper, squeezed by the
          // button's border box. The 44x44 measured before came from loading base.css unlayered in this fixture.
          if (cartGlyph.width !== 38 || cartGlyph.height !== 44) {
            throw new Error(`desktop cart glyph changed to ${cartGlyph.width}x${cartGlyph.height}px`);
          }
          await assertHeaderIcons(page, 'header-desktop-icons-1440', true, 'rgb(255, 255, 255)', false);
          await page.locator('[data-harness-case="header-desktop-icons-1440"] .header')
            .evaluate((el) => el.style.setProperty('--plt-navbar-icon-color', 'rgb(35, 31, 32)'));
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
