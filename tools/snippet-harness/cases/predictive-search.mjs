// WP-04 (C21): header search on the DS <plt-predictive-search>.
//
// Renders the real snippets/header-search.liquid (details-modal shell + snippets/plt-predictive-search.liquid)
// and the real sections/plt-predictive-search-results.liquid for two queries. The page gets the production
// scripts that drive it (details-modal.js, the global.js focus trap, assets/plt-predictive-search-bridge.js)
// and a fetch stub that answers the Section Rendering request with the rendered section, so the bridge,
// the element and the modal run as in the storefront. Dawn's component-search.css and
// component-predictive-search.css are not loaded: outside the search template the theme no longer loads them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'predictive-search';
const SUGGEST_URL = 'https://harness.test/en/search/suggest';
const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');

const locale = JSON.parse(read('locales/en.default.json').replace(/^\s*\/\*[\s\S]*?\*\//, ''));
// Shopify `t` with pluralisation (the shared harness filter has none).
const translate = (key, ...rest) => {
  const args = Object.fromEntries(rest.filter(Array.isArray));
  let value = key.split('.').reduce((node, part) => node?.[part], locale) ?? key;
  if (value && typeof value === 'object') value = Number(args.count) === 1 ? value.one : value.other;
  return String(value).replace(/{{\s*(\w+)\s*}}/g, (_, arg) => args[arg] ?? '');
};

const swatch = (fill) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="${fill}"/></svg>`)}`;

const resultsFor = (terms) =>
  terms === 'lu'
    ? {
        performed: true,
        terms,
        resources: {
          queries: [{text: 'lube', styled_text: '<mark>lu</mark>be', url: '/search?q=lube&_pos=1'}],
          collections: [{id: 11, title: 'Lubricants & Care', url: '/collections/lube'}],
          products: [
            {
              id: 101,
              title: 'Lumi "Silk" Massager',
              vendor: 'PLT Lab',
              url: '/products/lumi?_pos=1',
              featured_media: {src: swatch('#e8b4c8'), alt: 'Lumi in rose', preview_image: {aspect_ratio: 1}},
              selected_or_first_available_variant: {price: 2999},
            },
            {
              id: 102,
              title: 'Luna Wand',
              vendor: '',
              url: '/products/luna?_pos=2',
              featured_media: null,
              selected_or_first_available_variant: {price: 4500},
            },
          ],
          pages: [{id: 21, title: 'Lube guide', url: '/pages/lube-guide'}],
          articles: [{id: 31, title: 'How to choose', url: '/blogs/news/how-to-choose'}],
        },
      }
    : {performed: true, terms, resources: {queries: [], collections: [], products: [], pages: [], articles: []}};

const settings = {
  predictive_search_enabled: true,
  predictive_search_show_vendor: true,
  predictive_search_show_price: true,
  currency_code_enabled: false,
  inputs_shadow_vertical_offset: 4,
};
const routes = {search_url: '/en/search', predictive_search_url: SUGGEST_URL};

export default async ({engine}) => {
  engine.registerFilter('t', translate);
  engine.registerFilter('inline_asset_content', (file) => read(path.join('assets', file)).trim());
  engine.registerFilter('money', (cents) => `$${(Number(cents) / 100).toFixed(2)}`);
  engine.registerFilter('money_with_currency', (cents) => `$${(Number(cents) / 100).toFixed(2)} CAD`);
  engine.registerFilter('image_url', (media, ...args) => {
    const width = Object.fromEntries(args.filter(Array.isArray)).width;
    assert.equal(width, 150, 'product thumbnails keep the Dawn 150px request');
    return media.src;
  });

  // settings, routes and search are Shopify globals: visible inside render scopes.
  const modal = await engine.parseAndRender(
    "{% render 'header-search', input_id: 'Search-In-Modal' %}",
    {},
    {globals: {settings, routes, search: {terms: ''}}},
  );
  const modalOff = await engine.parseAndRender(
    "{% render 'header-search', input_id: 'Search-In-Modal-1' %}",
    {},
    {globals: {settings: {...settings, predictive_search_enabled: false}, routes, search: {terms: 'lace & silk'}}},
  );

  // No Dawn search field or Dawn predictive search left in the header.
  for (const html of [modal, modalOff]) {
    assert.doesNotMatch(
      html,
      /<predictive-search|<search-form|class="[^"]*(?<![\w-])(?:field|field__[\w-]+|search__input|search__button|reset__button|predictive-search[\w-]*|loading-spinner)(?=[\s"])|name="options\[prefix\]"/,
    );
    assert.match(html, /<details-modal class="header__search inline-flex leading-\[0\]">/);
    // C22db: DS utilities, no Dawn modal classes; `modal-overlay` stays as the details-modal.js scrim hook.
    assert.match(html, /<button\s+type="button"\s+class="d-btn d-btn-ghost d-btn-square [^"]*"\s+aria-label="Close"/);
    assert.match(html, /<div class="modal-overlay block /);
    assert.doesNotMatch(html, /search-modal__|modal__(?:content|toggle|close-button)/);
    assert.match(html, /data-search-prefix="last"/);
    assert.match(html, /action="\/en\/search"/);
  }
  // DS adapter with the Shopify ids, routes and translations.
  assert.match(modal, /<plt-predictive-search\s+id="Search-In-Modal"\s+action="\/en\/search"\s+name="q"\s+value=""/);
  assert.match(modal, /placeholder="Search"/);
  const labels = modal.match(/labels="([^"]*)"/)[1].replaceAll('&#34;', '"').replaceAll('&quot;', '"');
  assert.deepEqual(JSON.parse(labels), {input: 'Search', submit: 'Search', loading: 'Loading...'});
  assert.match(modal, /data-plt-predictive-search-bridge/);
  assert.match(modal, new RegExp(`data-search-url="${SUGGEST_URL}"`));
  assert.match(modal, /data-section-id="plt-predictive-search-results"/);
  assert.doesNotMatch(modal, /<script/, 'the bundle is loaded once by layout/theme.liquid');
  // Predictive search off: same field, no bridge, current terms kept.
  assert.match(modalOff, /<plt-predictive-search\s+id="Search-In-Modal-1"/);
  assert.doesNotMatch(modalOff, /data-plt-predictive-search-bridge|data-search-url/);
  assert.match(modalOff, /value="lace &amp; silk"/);

  // Section Rendering response (JSON contract).
  const sectionSource = read('sections/plt-predictive-search-results.liquid');
  const renderSection = async (terms, overrides = {}) => {
    const html = await engine.parseAndRender(sectionSource, {
      predictive_search: resultsFor(terms),
      settings: {...settings, ...overrides},
      routes,
    });
    const json = html.match(/<script type="application\/json" data-plt-predictive-search-results>([\s\S]*?)<\/script>/);
    assert(json, `section JSON for ${terms}`);
    return {html, data: JSON.parse(json[1])};
  };
  const lu = await renderSection('lu');
  const zzz = await renderSection('zzz');
  assert.deepEqual(
    lu.data.results.groups.map((group) => [group.id, group.label, group.items.map((item) => item.title)]),
    [
      ['queries', 'Suggestions', ['lube', 'Lubricants & Care']],
      ['products', 'Products', ['Lumi "Silk" Massager', 'Luna Wand']],
      ['pages', 'Pages', ['Lube guide', 'How to choose']],
    ],
  );
  assert.deepEqual(lu.data.results.groups[1].items[0], {
    id: 'product-101',
    title: 'Lumi "Silk" Massager',
    url: '/products/lumi?_pos=1',
    imageUrl: swatch('#e8b4c8'),
    imageAlt: 'Lumi in rose',
    meta: 'PLT Lab',
    price: '$29.99',
  });
  assert.deepEqual(lu.data.results.groups[1].items[1], {
    id: 'product-102',
    title: 'Luna Wand',
    url: '/products/luna?_pos=2',
    price: '$45.00',
  });
  assert.equal(lu.data.results.viewAllUrl, '/en/search?q=lu&options%5Bprefix%5D=last');
  assert.deepEqual(lu.data.labels, {
    count: '6 results: 2 suggestions, 2 pages, 2 products',
    empty: 'No results found for “{query}”. Check the spelling or use a different word or phrase.',
    viewAll: 'Search for "lu"',
  });
  assert.deepEqual(zzz.data.results.groups.map((group) => group.items.length), [0, 0, 0]);
  assert.equal(zzz.data.labels.count, '');
  // Settings: vendor and price hidden, currency code shown.
  const bare = await renderSection('lu', {predictive_search_show_vendor: false, predictive_search_show_price: false});
  assert.equal(bare.data.results.groups[1].items.some((item) => 'meta' in item || 'price' in item), false);
  const withCode = await renderSection('lu', {currency_code_enabled: true});
  assert.equal(withCode.data.results.groups[1].items[0].price, '$29.99 CAD');
  const notPerformed = await engine.parseAndRender(sectionSource, {predictive_search: {performed: false}, settings, routes});
  assert.equal(notPerformed.trim(), '');

  // Layout: bridge loaded sitewide, Dawn predictive search only on the search template, no Dawn search
  // sheet from the header.
  const layout = read('layout/theme.liquid');
  assert.match(layout, /<script src="\{\{ 'plt-predictive-search-bridge\.js' \| asset_url \}\}" defer><\/script>/);
  const dawnSheet = layout.indexOf("'component-predictive-search.css'");
  const dawnScript = layout.indexOf("'predictive-search.js'");
  for (const at of [dawnSheet, dawnScript]) {
    assert(at > 0);
    assert.match(layout.slice(layout.lastIndexOf('{%-', at), at), /if settings\.predictive_search_enabled and template\.name == 'search'/);
  }
  assert.doesNotMatch(read('sections/header.liquid'), /component-search\.css/);

  const responses = Object.fromEntries(
    [lu, zzz].map((section, index) => [
      ['lu', 'zzz'][index],
      `<div id="shopify-section-plt-predictive-search-results" class="shopify-section">${section.html}</div>`,
    ]),
  );
  const scriptSafe = (value) => JSON.stringify(value).replace(/<\//g, '<\\/');
  const global = read('assets/global.js');
  const focusTrap = [
    global.slice(0, global.indexOf('\n}\n') + 3),
    global.slice(global.indexOf('const trapFocusHandlers'), global.indexOf('\n}\n', global.indexOf('function removeTrapFocus')) + 3),
  ].join('\n');

  // layout/theme.liquid sizes the root like Dawn (62.5% × body scale × breakpoint scale).
  const dawnRoot = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; }
  html { font-size: calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%); } }
  @media screen and (min-width: 1024px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%); } }
</style>`;

  return `${dawnRoot}
<section class="case" data-harness-case="${CASE}"><h3>Header search modal — DS plt-predictive-search</h3>
  <div class="header-wrapper plt-gradient-surface color-scheme-1 gradient shopify-section section-header">
    <header class="header header--middle-left page-width header--has-menu" style="position:relative;min-height:80px;display:flex;align-items:center;justify-content:flex-end">
      <div class="header__icons header__icons--localization">
        ${modal}
      </div>
    </header>
  </div>
  <p style="height:600px">Page content below the header.</p>
</section>
<script>
  window.__harnessResponses = ${scriptSafe(responses)};
  window.__harnessRequests = [];
  window.fetch = async (url, options = {}) => {
    window.__harnessRequests.push(String(url));
    const query = new URL(String(url)).searchParams.get('q');
    await new Promise((resolve) => setTimeout(resolve, 60));
    if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    return new Response(window.__harnessResponses[query] ?? '', {status: 200, headers: {'Content-Type': 'text/html'}});
  };
</script>
<script>${focusTrap}</script>
<script>${read('assets/details-modal.js')}</script>
<script>${read('assets/plt-predictive-search-bridge.js')}</script>`;
};

export async function verify({root}) {
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true, executablePath: process.env.PLT_CHROME_PATH || undefined});
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 800}});
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(pathToFileURL(harnessOutPath(root, CASE)).href);
      await page.waitForFunction(() => customElements.get('plt-predictive-search') && document.querySelector('#Search-In-Modal input[role=combobox]'));
      await page.evaluate(() => {
        window.__selected = [];
        window.__submitted = [];
        document.addEventListener('plt:predictive-search-select', (event) => {
          window.__selected.push(event.detail);
          event.preventDefault();
        });
        window.addEventListener('submit', (event) => {
          window.__submitted.push([...new FormData(event.target).entries()]);
          event.preventDefault();
        });
      });

      // The no-JS fallback form is retired on upgrade (hidden, controls disabled); one combobox.
      const fallback = await page.$eval('#Search-In-Modal > [data-plt-fallback]', (form) => ({
        hidden: form.hidden,
        disabled: [...form.querySelectorAll('input, button')].every((control) => control.disabled),
      }));
      assert.deepEqual(fallback, {hidden: true, disabled: true}, `${width}: fallback retired`);
      assert.equal(await page.locator('#Search-In-Modal input[role=combobox]').count(), 1, `${width}: one combobox`);

      // Open the modal: details-modal.js traps focus on the combobox.
      await page.click('summary.header__icon--search');
      assert.equal(await page.locator('details-modal details[open]').count(), 1, `${width}: modal open`);
      const combobox = page.locator('#Search-In-Modal input[role=combobox]');
      await page.waitForFunction(() => document.activeElement?.matches('#Search-In-Modal input[role=combobox]'));
      const field = await combobox.evaluate((input) => {
        const box = input.getBoundingClientRect();
        return {name: input.getAttribute('aria-label'), placeholder: input.placeholder, visible: box.width > 100};
      });
      assert.deepEqual(field, {name: 'Search', placeholder: 'Search', visible: true}, `${width}: field`);

      // Below min-length nothing is requested.
      await combobox.pressSequentially('l');
      await page.waitForTimeout(350);
      assert.deepEqual(await page.evaluate(() => window.__harnessRequests), [], `${width}: no query below 2 characters`);

      await combobox.pressSequentially('u');
      const listbox = page.locator('#Search-In-Modal [role=listbox]');
      await listbox.waitFor({state: 'visible'});
      assert.deepEqual(
        await page.evaluate(() => window.__harnessRequests),
        [`https://harness.test/en/search/suggest?q=lu&section_id=plt-predictive-search-results`],
        `${width}: Section Rendering request`,
      );
      const rendered = await page.evaluate(() => {
        const root = document.getElementById('Search-In-Modal');
        const input = root.querySelector('input[role=combobox]');
        const panel = root.querySelector('.plt-predictive-search__panel');
        const groups = [...root.querySelectorAll('[role=group]')].map((group) => ({
          label: group.querySelector('h3').textContent.trim(),
          options: [...group.querySelectorAll('[role=option]')].map((option) => option.textContent.replace(/\s+/g, ' ').trim()),
        }));
        const product = root.querySelector('[data-group=products] [role=option] a');
        const image = product.querySelector('img');
        const all = root.querySelector('.predictive-search__footer a');
        const heading = getComputedStyle(root.querySelector('[role=group] h3'));
        const panelStyle = getComputedStyle(panel);
        const probe = document.createElement('span');
        probe.style.background = 'var(--color-base-100)';
        document.body.append(probe);
        const base100 = getComputedStyle(probe).backgroundColor;
        probe.remove();
        const box = panel.getBoundingClientRect();
        return {
          expanded: input.getAttribute('aria-expanded'),
          controls: input.getAttribute('aria-controls') === root.querySelector('[role=listbox]').id,
          groups,
          productHref: product.getAttribute('href'),
          image: image && {alt: image.alt},
          viewAll: {href: all.getAttribute('href'), text: all.textContent.trim()},
          status: root.querySelector('[role=status]').textContent.trim(),
          headingMarginLeft: heading.marginLeft,
          headingWeight: Number(heading.fontWeight),
          panelBackground: panelStyle.backgroundColor === base100,
          panelPosition: panelStyle.position,
          inViewport: box.left >= 0 && box.right <= innerWidth + 0.5,
          pageOverflow: document.documentElement.scrollWidth > innerWidth,
        };
      });
      assert.deepEqual(
        rendered,
        {
          expanded: 'true',
          controls: true,
          groups: [
            {label: 'Suggestions', options: ['lube', 'Lubricants & Care']},
            {label: 'Products', options: ['Lumi "Silk" Massager PLT Lab $29.99', 'Luna Wand $45.00']},
            {label: 'Pages', options: ['Lube guide', 'How to choose']},
          ],
          productHref: '/products/lumi?_pos=1',
          image: {alt: 'Lumi in rose'},
          viewAll: {href: '/en/search?q=lu&options%5Bprefix%5D=last', text: 'Search for "lu"'},
          status: '6 results: 2 suggestions, 2 pages, 2 products',
          headingMarginLeft: '0px',
          headingWeight: rendered.headingWeight,
          panelBackground: true,
          panelPosition: 'absolute',
          inViewport: true,
          pageOverflow: false,
        },
        `${width}: results`,
      );
      assert(rendered.headingWeight >= 600, `${width}: group heading uses theme-label-bold`);

      // Legibility under the Dawn root scaling (html 62.5% × scale): the Dawn field rendered 14px text
      // and ~11.6–14.5px result titles. Blocked on U5 (docs/ds-agent-cycles-plan.md §5).
      const legibility = await page.evaluate(() => {
        const root = document.getElementById('Search-In-Modal');
        const px = (element) => parseFloat(getComputedStyle(element).fontSize);
        return {
          input: px(root.querySelector('input[role=combobox]')) >= 14,
          optionTitle: px(root.querySelector('[role=option] .theme-label-bold')) >= 12,
          noUnderline: [...root.querySelectorAll('.predictive-search__link')].every(
            (link) => getComputedStyle(link).textDecorationLine === 'none',
          ),
        };
      });
      assert.deepEqual(legibility, {input: true, optionTitle: true, noUnderline: true}, `${width}: legible results`);

      // Keyboard: ArrowDown walks the options, ArrowUp wraps, Enter follows the active option.
      await combobox.press('ArrowDown');
      await combobox.press('ArrowDown');
      await combobox.press('ArrowDown');
      const active = await page.evaluate(() => {
        const input = document.querySelector('#Search-In-Modal input[role=combobox]');
        const option = document.getElementById(input.getAttribute('aria-activedescendant'));
        return {text: option.querySelector('.theme-label-bold').textContent, selected: option.getAttribute('aria-selected')};
      });
      assert.deepEqual(active, {text: 'Lumi "Silk" Massager', selected: 'true'}, `${width}: third option active`);
      await combobox.press('Enter');
      const selected = await page.evaluate(() => window.__selected.map(({kind, groupId, url, query}) => ({kind, groupId, url, query})));
      assert.deepEqual(selected, [{kind: 'item', groupId: 'products', url: '/products/lumi?_pos=1', query: 'lu'}], `${width}: select`);
      await combobox.press('ArrowUp');
      await combobox.press('ArrowUp');
      await combobox.press('ArrowUp');
      assert.equal(
        await page.evaluate(() => document.querySelector('#Search-In-Modal input[role=combobox]').getAttribute('aria-activedescendant').endsWith('-all')),
        true,
        `${width}: ArrowUp wraps to "view all"`,
      );

      // The submit button: GET search keeps options[prefix]=last.
      await page.click('#Search-In-Modal form.plt-predictive-search button[type=submit]');
      assert.deepEqual(
        await page.evaluate(() => window.__submitted),
        [[['q', 'lu'], ['options[prefix]', 'last']]],
        `${width}: submitted form`,
      );

      // Same query again: cached, no new request.
      await combobox.fill('');
      await combobox.pressSequentially('lu');
      await listbox.waitFor({state: 'visible'});
      assert.equal(await page.evaluate(() => window.__harnessRequests.length), 1, `${width}: cached response`);

      // No results: Liquid empty message with the query.
      await combobox.fill('');
      await combobox.pressSequentially('zzz');
      const empty = page.locator('#Search-In-Modal .plt-predictive-search__state');
      await page.waitForFunction(() => /No results found for/.test(document.querySelector('#Search-In-Modal .plt-predictive-search__state')?.textContent ?? ''));
      assert.equal(
        (await empty.textContent()).trim(),
        'No results found for “zzz”. Check the spelling or use a different word or phrase.',
        `${width}: empty message`,
      );
      assert.equal(await listbox.isVisible(), false, `${width}: no listbox without results`);
      assert.equal(await combobox.getAttribute('aria-expanded'), 'false', `${width}: collapsed without results`);

      // Escape closes the popup and the modal (details-modal.js) and returns focus to the toggle.
      await combobox.press('Escape');
      assert.equal(await page.locator('#Search-In-Modal .plt-predictive-search__panel').isVisible(), false, `${width}: popup closed`);
      assert.equal(await page.locator('details-modal details[open]').count(), 0, `${width}: modal closed`);
      assert.equal(await page.evaluate(() => document.activeElement?.matches('summary.header__icon--search')), true, `${width}: focus back on toggle`);

      assert.deepEqual(errors, [], `${width}: page errors`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
