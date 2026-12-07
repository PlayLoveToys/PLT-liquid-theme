// WP-04 (C20): header dropdown menu (menu_type_desktop: dropdown) on DS d-dropdown + d-menu.
//
// Renders the real snippet (snippets/header-dropdown-menu.liquid) inside the production header shell
// (`header-wrapper plt-gradient-surface`), with the production cascade: base.css in @layer legacy
// (render.mjs) and component-list-menu.css unlayered, as header.liquid loads it (C22a: the bar no longer
// needs plt-header-nav-compat.css). Checks the Dawn dropdown classes and the `.header__menu-item.link--text` adapter are gone, the
// Shopify ids and aria-current are kept, and then drives the production behaviour (details-disclosure.js
// `<header-menu>` and the global.js `[id^="Details-"] summary` wiring) with pointer and keyboard.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'header-dropdown-menu';
const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');

const section = {
  id: 'header-harness',
  settings: {
    menu_type_desktop: 'dropdown',
    menu_color_scheme: 'scheme-1',
    menu: {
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
              current: false,
              child_active: false,
              links: [
                {title: 'New', handle: 'new', url: '/collections/new', current: false, links: []},
                {title: 'Sale', handle: 'sale', url: '/collections/sale', current: false, links: []},
              ],
            },
            {title: 'Lingerie', handle: 'lingerie', url: '/collections/lingerie', current: true, links: []},
            {title: 'Toys & <more>', handle: 'toys', url: '/collections/toys', current: false, links: []},
          ],
        },
        {title: 'About', handle: 'about', url: '/pages/about', current: true, links: []},
        {title: 'Blog', handle: 'blog', url: '/blogs/news', current: false, links: []},
      ],
    },
  },
};

// layout/theme.liquid sizes the root like Dawn (62.5% × body scale × breakpoint scale).
const dawnRoot = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; }
  html { font-size: calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%); } }
  @media screen and (min-width: 1024px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%); } }
</style>`;

export default async ({engine}) => {
  engine.registerFilter('inline_asset_content', (file) => read(path.join('assets', file)).trim());

  const html = await engine.parseAndRender("{% render 'header-dropdown-menu', section: section %}", {section});

  // No Dawn dropdown presentation left in the snippet.
  assert.doesNotMatch(
    html,
    /class="[^"]*(?<![\w-])(?:link--text|link|header__menu-item|header__active-menu-item|list-menu__item|header__submenu|list-menu--disclosure|list-menu__item--active|global-settings-popup|caption-large|gradient|motion-reduce|focus-inset|icon|icon-caret)(?=[\s"])/,
  );
  assert.doesNotMatch(html, /color-scheme-1|color-\{\{/);
  // DS anatomy.
  assert.match(html, /<details id="Details-HeaderMenu-1" class="d-dropdown group">/);
  assert.match(html, /<ul\s+id="HeaderMenu-MenuList-1"\s+class="d-menu d-dropdown-content plt-surface-reset [^"]*"\s+role="list"\s+tabindex="-1"/);
  assert.match(html, /<summary\s+id="HeaderMenu-shop"\s+class="header__menu-item list-menu__item d-btn d-btn-ghost box-border theme-body-lg"/);
  assert.match(html, /<svg class="w-4 h-2\.5 shrink-0 group-open:rotate-180" aria-hidden="true" focusable="false" viewBox="0 0 10 6">/);
  // Shopify ids, custom element and aria-current kept.
  for (const id of [
    'Details-HeaderMenu-1',
    'HeaderMenu-shop',
    'HeaderMenu-MenuList-1',
    'HeaderMenu-shop-all',
    'Details-HeaderSubMenu-shop-all',
    'HeaderMenu-shop-all-new',
    'HeaderMenu-shop-all-sale',
    'HeaderMenu-shop-lingerie',
    'HeaderMenu-shop-toys',
    'HeaderMenu-about',
    'HeaderMenu-blog',
  ]) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  assert.equal((html.match(/<header-menu>/g) ?? []).length, 1, 'one <header-menu> per item with children');
  assert.match(html, /href="\/collections\/lingerie"\s+class="theme-body-lg no-underline"\s+aria-current="page"\s*><span class="text-neutral-content">Lingerie<\/span><\/a>/);
  assert.match(html, /href="\/pages\/about"\s+class="[^"]*"\s+aria-current="page"/);
  assert.match(html, /Toys &amp; &lt;more&gt;/, 'titles are escaped');
  assert.equal((html.match(/aria-current="page"/g) ?? []).length, 2);

  // The section still renders this snippet for the dropdown option and keeps the setting.
  const header = read('sections/header.liquid');
  assert.match(header, /if section\.settings\.menu_type_desktop == 'dropdown'\s+render 'header-dropdown-menu'/);
  assert.match(header, /"value": "dropdown"/);
  // The temporary link adapter is retired from the source and the build.
  assert.doesNotMatch(read('styles/global.css'), /\.header__menu-item\.link--text/);
  assert.doesNotMatch(read('assets/theme.css'), /\.header__menu-item\.link--text/);

  const listMenu = `<style data-source="component-list-menu.css">${read('assets/component-list-menu.css')}</style>`;
  const disclosure = read('assets/details-disclosure.js');
  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <span id="probe-neutral" style="color:var(--plt-color-neutral)">x</span>
    <span id="probe-base100" style="background:var(--plt-color-base-100)">x</span>
    <span id="probe-active" style="background:var(--color-neutral);color:var(--color-neutral-content)">x</span>
  </div>`;

  return `${listMenu}${dawnRoot}${probes}
<section class="case" data-harness-case="${CASE}"><h3>Desktop — header dropdown menu (DS d-dropdown + d-menu)</h3>
  <div class="header-wrapper plt-gradient-surface color-scheme-1 gradient shopify-section section-header">
    <header class="header header--middle-left page-width header--has-menu" style="position:relative;min-height:80px">
      ${html}
    </header>
  </div>
  <p style="height:360px">Page content below the header.</p>
  <button type="button" id="outside">Outside</button>
</section>
<script>${disclosure}</script>`;
};

export async function verify({root}) {
  const global = fs.readFileSync(path.join(root, 'assets/global.js'), 'utf8');
  const slice = (startMarker, endMarker) => {
    const start = global.indexOf(startMarker);
    const end = global.indexOf(endMarker, start);
    assert(start >= 0 && end > start, `global.js: ${startMarker}`);
    return global.slice(start, end + endMarker.length);
  };
  const wiring = [
    slice('function onKeyUpEscape(event)', '\n}\n'),
    slice(`document.querySelectorAll('[id^="Details-"] summary')`, '\n});\n'),
  ].join('\n');

  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [990, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(pathToFileURL(harnessOutPath(root, CASE)).href);
      await page.addScriptTag({content: wiring});
      const settle = () => page.waitForTimeout(350);

      const state = () =>
        page.evaluate(() => {
          const s = (el) => getComputedStyle(el);
          const box = (el) => el.getBoundingClientRect();
          const details = document.getElementById('Details-HeaderMenu-1');
          const summary = document.getElementById('HeaderMenu-shop');
          const caret = summary.querySelector('svg');
          const label = summary.querySelector('span');
          const panel = document.getElementById('HeaderMenu-MenuList-1');
          const item = document.getElementById('HeaderMenu-shop-toys');
          const current = document.getElementById('HeaderMenu-shop-lingerie');
          const links = [...document.querySelectorAll('#HeaderMenu-MenuList-1 a')];
          const sub = document.getElementById('Details-HeaderSubMenu-shop-all');
          const grandchild = document.getElementById('HeaderMenu-shop-all-new');
          const about = document.getElementById('HeaderMenu-about');
          const visible = (el) => el.checkVisibility({visibilityProperty: true, opacityProperty: true}) && box(el).height > 0;
          return {
            open: details.open,
            expanded: summary.getAttribute('aria-expanded'),
            controls: summary.getAttribute('aria-controls'),
            summaryColor: s(summary).color,
            summaryFont: parseFloat(s(summary).fontSize),
            summaryBox: box(summary).toJSON(),
            aboutColor: s(about).color,
            aboutFont: parseFloat(s(about).fontSize),
            aboutBox: box(about).toJSON(),
            caret: {
              position: s(caret).position,
              rotate: s(caret).rotate,
              fill: s(caret.querySelector('path')).fill,
              box: box(caret).toJSON(),
            },
            labelRight: box(label).right,
            panelVisible: visible(panel),
            panelBox: box(panel).toJSON(),
            panelBg: s(panel).backgroundColor,
            panelZ: s(panel).zIndex,
            itemColor: s(item).color,
            itemFont: parseFloat(s(item).fontSize),
            itemVisible: visible(item),
            currentBg: s(current).backgroundColor,
            currentText: s(current.querySelector('span')).color,
            underlined: links.filter((a) => s(a).textDecorationLine !== 'none').map((a) => a.id),
            subOpen: sub.open,
            grandchildVisible: visible(grandchild),
            active: document.activeElement?.id ?? null,
          };
        });
      const probe = await page.evaluate(() => ({
        neutral: getComputedStyle(document.getElementById('probe-neutral')).color,
        base100: getComputedStyle(document.getElementById('probe-base100')).backgroundColor,
        activeBg: getComputedStyle(document.getElementById('probe-active')).backgroundColor,
        activeFg: getComputedStyle(document.getElementById('probe-active')).color,
      }));
      const tag = `${width}px`;

      // Closed: triggers on the gradient bar, DS sizes, caret inline after the label.
      let st = await state();
      assert.equal(st.open, false, `${tag}: closed by default`);
      assert.equal(st.expanded, 'false');
      assert.equal(st.controls, 'HeaderMenu-MenuList-1', `${tag}: summary controls the panel`);
      assert.equal(st.panelVisible, false, `${tag}: closed panel hidden`);
      assert.equal(st.summaryColor, 'rgb(255, 255, 255)', `${tag}: trigger is white on the gradient`);
      assert.equal(st.aboutColor, 'rgb(255, 255, 255)', `${tag}: plain link is white on the gradient`);
      assert(st.summaryFont >= 14 && st.summaryFont === st.aboutFont, `${tag}: trigger font ${st.summaryFont}px`);
      assert(Math.abs(st.summaryBox.height - st.aboutBox.height) < 1, `${tag}: triggers share a height`);
      assert(Math.abs(st.summaryBox.top - st.aboutBox.top) < 1, `${tag}: triggers on one row`);
      assert.equal(st.caret.position, 'static', `${tag}: caret is not Dawn's absolute caret`);
      assert(st.caret.box.width >= 8 && st.caret.box.width <= 16 && st.caret.box.height >= 5, `${tag}: caret ${JSON.stringify(st.caret.box)}`);
      assert(st.caret.box.left >= st.labelRight, `${tag}: caret after the label`);
      assert(st.caret.box.right <= st.summaryBox.right, `${tag}: caret inside the trigger`);
      assert.equal(st.caret.fill, 'rgb(255, 255, 255)', `${tag}: caret follows the trigger colour`);
      assert.match(st.caret.rotate, /^(none|0deg)$/, `${tag}: caret not rotated when closed`);

      // Pointer: open the dropdown.
      await page.click('#HeaderMenu-shop');
      await settle();
      st = await state();
      assert.equal(st.open, true, `${tag}: click opens`);
      assert.equal(st.expanded, 'true');
      assert.equal(st.panelVisible, true, `${tag}: panel visible`);
      assert.equal(st.caret.rotate, '180deg', `${tag}: caret flips when open`);
      assert(st.panelBox.top >= st.summaryBox.bottom - 1, `${tag}: panel below the trigger`);
      assert(Math.abs(st.panelBox.left - st.summaryBox.left) < 2, `${tag}: panel aligned with the trigger`);
      assert(st.panelBox.width >= 200, `${tag}: panel width ${st.panelBox.width}px`);
      assert.equal(st.panelBg, probe.base100, `${tag}: light DS surface (plt-surface-reset)`);
      assert(Number(st.panelZ) >= 1, `${tag}: panel stacks above the page`);
      assert.equal(st.itemVisible, true);
      assert.equal(st.itemColor, probe.neutral, `${tag}: panel links in DS neutral, not the white bar colour`);
      // Panel items follow the trigger size via plt-header-nav-compat.css (the DS d-menu is in px since EX-4).
      assert(st.itemFont >= 14 && Math.abs(st.itemFont - st.summaryFont) <= 1, `${tag}: panel item font ${st.itemFont}px vs trigger ${st.summaryFont}px`);
      // DaisyUI active item for aria-current, with a readable label (not neutral on neutral).
      assert.equal(st.currentBg, probe.activeBg, `${tag}: current link on the d-menu active background`);
      assert.equal(st.currentText, probe.activeFg, `${tag}: current label in neutral-content`);
      assert.notEqual(st.currentText, st.currentBg, `${tag}: current label readable`);
      assert.deepEqual(st.underlined, [], `${tag}: panel links are not underlined`);
      assert.equal(st.subOpen, false);
      assert.equal(st.grandchildVisible, false, `${tag}: grandchildren collapsed`);

      // Nested d-menu submenu.
      await page.click('#HeaderMenu-shop-all');
      await settle();
      st = await state();
      assert.equal(st.subOpen, true, `${tag}: nested submenu opens`);
      assert.equal(st.grandchildVisible, true, `${tag}: grandchildren visible`);
      assert.equal(st.open, true, `${tag}: parent stays open`);

      // Focus leaving the <header-menu> closes it (details-disclosure.js).
      await page.focus('#HeaderMenu-shop-all-new');
      await page.focus('#outside');
      await settle();
      st = await state();
      assert.equal(st.open, false, `${tag}: focus out closes`);
      assert.equal(st.expanded, 'false');

      // Keyboard: Enter opens, Tab reaches the first link, Escape closes and returns focus.
      await page.focus('#HeaderMenu-shop');
      await page.keyboard.press('Enter');
      await settle();
      st = await state();
      assert.equal(st.open, true, `${tag}: Enter opens`);
      await page.keyboard.press('Tab');
      st = await state();
      assert.equal(st.active, 'HeaderMenu-shop-all', `${tag}: Tab enters the panel`);
      await page.keyboard.press('Escape');
      await settle();
      st = await state();
      assert.equal(st.open, false, `${tag}: Escape closes`);
      assert.equal(st.active, 'HeaderMenu-shop', `${tag}: focus back on the trigger`);

      if (width === 1440) {
        await page.click('#HeaderMenu-shop');
        await page.click('#HeaderMenu-shop-all');
        await settle();
        await page.locator(`[data-harness-case="${CASE}"]`).screenshot({
          path: path.join(path.dirname(harnessOutPath(root, CASE)), `${CASE}-1440.png`),
        });
      }
      assert.deepEqual(errors, [], `${tag}: no page errors`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
