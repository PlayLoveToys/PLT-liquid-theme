// WP-03.5 (C13b): main-product collapsible_tab block on the DS Faq / product-details disclosure anatomy.
//
// Renders the real adapter (snippets/product-detail-disclosure.liquid) next to the Dawn sheets the PDP still
// loads unlayered (section-main-product.css, component-accordion.css: the complementary-products row keeps
// them until C13c) and checks that the DS owns the disclosure: d-collapse on a native <details>, label
// typography on the heading, plt-faq rule and arrow, plt-prose body, icon following the text colour.
// Then runs the production global.js wiring (role/aria-expanded/aria-controls on [id^="Details-"] summary
// and onKeyUpEscape) and drives it with the pointer and the keyboard at 375 and 1440 px.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'pdp-disclosure';
const SECTION = 'template--main';
const DAWN_PDP_SHEETS = ['section-main-product.css', 'component-accordion.css'];

const BLOCKS = {
  // Heading, icon and rich text: the common merchant setup.
  shipping: {
    id: 'collapsible_tab_ship',
    settings: {
      heading: 'Shipping & returns',
      icon: 'truck',
      content: '<p>Ships in <strong>24 h</strong>.</p><ul><li>Free returns</li></ul>',
      page: null,
    },
  },
  // No heading and no icon: the page title is the heading and the page content the body.
  page: {
    id: 'collapsible_tab_page',
    settings: {
      heading: '',
      icon: 'none',
      content: '',
      page: {title: 'Care <guide>', content: '<p>Hand wash only.</p>'},
    },
  },
  // Both bodies, in Dawn order (rich text, then page content), and a heading that must be escaped.
  both: {
    id: 'collapsible_tab_both',
    settings: {
      heading: '<b>Materials</b> & care',
      icon: 'washing',
      content: '<p>Rich text first.</p>',
      page: {title: 'Ignored title', content: '<p>Page content second.</p>'},
    },
  },
};

export default async ({engine}) => {
  engine.registerFilter('inline_asset_content', (file) =>
    fs.readFileSync(path.join(process.cwd(), 'assets', file), 'utf8').trim(),
  );

  const template = "{% render 'product-detail-disclosure', block: block, section_id: section_id %}";
  const cases = [];
  for (const [name, block] of Object.entries(BLOCKS)) {
    const html = await engine.parseAndRender(template, {
      block: {...block, shopify_attributes: `data-shopify-editor-block="${block.id}"`},
      section_id: SECTION,
    });
    // DS anatomy, no Dawn accordion presentation.
    assert.match(html, /<div class="plt-faq quick-add-hidden" data-shopify-editor-block="/, name);
    assert.match(html, new RegExp(`<details id="Details-${block.id}-${SECTION}" class="d-collapse d-collapse-arrow theme-bordered">`), name);
    assert.match(html, new RegExp(`class="d-collapse-content" id="ProductAccordion-${block.id}-${SECTION}"`), name);
    assert.match(html, /<div class="plt-prose">/, name);
    assert.doesNotMatch(html, /class="[^"]*(?<![\w-])(?:accordion|accordion__\w+|summary__title|rte|h4|inline-richtext|icon-caret)(?=[\s"])/, name);
    assert.doesNotMatch(html, /icon-caret/, name);
    cases.push(`<section class="case" id="case-${name}"><h3>Disclosure — ${name}</h3>${html}</section>`);
  }
  const both = cases[2];
  assert.match(both, /&lt;b&gt;Materials&lt;\/b&gt; &amp; care/, 'heading is escaped');
  assert.match(both, /Rich text first\.[\s\S]*Page content second\./, 'rich text before page content');
  assert.match(cases[1], /Care &lt;guide&gt;/, 'page title fallback, escaped');
  assert.doesNotMatch(cases[1], /<svg/, 'icon "none" renders no icon');

  // The section delegates the block to the adapter and keeps the schema.
  const section = fs.readFileSync(path.join(process.cwd(), 'sections/main-product.liquid'), 'utf8');
  assert.match(section, /when 'collapsible_tab' -%\}\s*\{% render 'product-detail-disclosure', block: block, section_id: section\.id %\}/);
  assert.match(section, /"type": "collapsible_tab"/);
  for (const id of ['"heading"', '"icon"', '"content"', '"page"']) {
    assert.match(section.slice(section.indexOf('"type": "collapsible_tab"')), new RegExp(`"id": ${id}`));
  }

  const dawn = DAWN_PDP_SHEETS.map(
    (file) => `<style data-source="${file}">${fs.readFileSync(path.join(process.cwd(), 'assets', file), 'utf8')}</style>`,
  ).join('\n');
  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <span id="probe-label" class="theme-label-bold">x</span>
    <span id="probe-border" style="border-bottom:var(--plt-border-width) solid var(--plt-color-base-300)">x</span>
  </div>`;

  // A PDP info column: blocks stack like product__info-container children.
  return `${dawn}${probes}
<div class="product__info-container" style="max-width:40rem">
${cases.join('\n')}
</div>`;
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
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(pathToFileURL(harnessOutPath(root, CASE)).href);
      await page.addScriptTag({content: wiring});
      // daisyUI animates the panel (≤ 0.2 s, discrete content-visibility): let it settle before reading.
      const settle = () => page.waitForTimeout(400);

      const read = (name) =>
        page.evaluate((scope) => {
          const root = document.querySelector(`#case-${scope}`);
          const details = root.querySelector('details');
          const summary = details.querySelector('summary');
          const heading = summary.querySelector('h2');
          const panel = details.querySelector('.d-collapse-content');
          const prose = panel.querySelector('.plt-prose');
          const svg = summary.querySelector('svg');
          const s = (el, pseudo) => getComputedStyle(el, pseudo);
          const box = (el) => el.getBoundingClientRect();
          return {
            open: details.open,
            role: summary.getAttribute('role'),
            expanded: summary.getAttribute('aria-expanded'),
            controls: summary.getAttribute('aria-controls'),
            panelId: panel.id,
            heading: heading.textContent.trim(),
            headingFont: s(heading).fontFamily,
            headingSize: s(heading).fontSize,
            headingTransform: s(heading).textTransform,
            headingSpacing: s(heading).letterSpacing,
            headingMargin: s(heading).marginTop + ' ' + s(heading).marginBottom,
            summaryPadStart: s(summary).paddingInlineStart,
            summaryCursor: s(summary).cursor,
            arrow: s(summary, '::after').content,
            borderBottom: s(details).borderBottomWidth + ' ' + s(details).borderBottomColor,
            radius: s(details).borderTopLeftRadius,
            // A closed <details> keeps its panel out of rendering (::details-content): checkVisibility() is false.
            panelVisible: panel.checkVisibility({contentVisibilityAuto: true, visibilityProperty: true, opacityProperty: true}),
            detailsExtra: Math.round(box(details).height - box(summary).height),
            prose: prose?.innerText.trim() ?? null,
            proseVisible: Boolean(prose && prose.checkVisibility({visibilityProperty: true}) && box(prose).height > 0),
            icon: svg
              ? {
                  fill: svg.getAttribute('fill'),
                  hidden: svg.getAttribute('aria-hidden'),
                  pathFill: s(svg.querySelector('path')).fill,
                  color: s(svg).color,
                  w: Math.round(box(svg).width),
                  h: Math.round(box(svg).height),
                  left: box(svg).left < box(heading).left,
                }
              : null,
          };
        }, name);
      const probe = await page.evaluate(() => {
        const label = getComputedStyle(document.getElementById('probe-label'));
        const border = getComputedStyle(document.getElementById('probe-border'));
        return {
          font: label.fontFamily,
          size: label.fontSize,
          transform: label.textTransform,
          spacing: label.letterSpacing,
          border: border.borderBottomWidth + ' ' + border.borderBottomColor,
        };
      });

      // Closed by default; global.js wiring on the kept ids.
      for (const name of Object.keys(BLOCKS)) {
        const state = await read(name);
        const id = BLOCKS[name].id;
        assert.equal(state.open, false, `${width} ${name}: closed by default`);
        assert.equal(state.role, 'button');
        assert.equal(state.expanded, 'false');
        assert.equal(state.controls, `ProductAccordion-${id}-${SECTION}`);
        assert.equal(state.panelId, state.controls);
        assert.equal(state.panelVisible, false, `${width} ${name}: closed panel hidden`);
        assert(state.detailsExtra <= 2, `${width} ${name}: closed disclosure is only its summary (+ rule)`);
        // DS typography and Faq rule win over the Dawn h2 / accordion sheets.
        assert.equal(state.headingFont, probe.font, `${width} ${name}: heading uses the DS label font`);
        assert.equal(state.headingSize, probe.size, `${width} ${name}: heading uses the DS label size`);
        assert.equal(state.headingTransform, probe.transform);
        assert.equal(state.headingSpacing, probe.spacing);
        assert.equal(state.headingMargin, '0px 0px');
        assert.equal(state.summaryPadStart, '0px', 'plt-faq title padding');
        assert.equal(state.summaryCursor, 'pointer');
        assert.notEqual(state.arrow, 'none', 'd-collapse-arrow indicator');
        assert.equal(state.borderBottom, probe.border, `${width} ${name}: plt-faq bottom rule`);
        assert.equal(state.radius, '0px');
      }

      const shipping = await read('shipping');
      assert.equal(shipping.heading, 'Shipping & returns');
      assert.deepEqual(
        shipping.icon && {fill: shipping.icon.fill, hidden: shipping.icon.hidden, w: shipping.icon.w, h: shipping.icon.h, left: shipping.icon.left},
        {fill: 'currentColor', hidden: 'true', w: 20, h: 20, left: true},
      );
      assert.equal(shipping.icon.pathFill, shipping.icon.color, 'icon follows the text colour');
      assert.equal((await read('page')).heading, 'Care <guide>');
      assert.equal((await read('page')).icon, null);
      assert.equal((await read('both')).heading, '<b>Materials</b> & care');

      // Pointer: open, aria-expanded follows, the prose body shows.
      await page.locator('#case-shipping summary').click();
      await settle();
      let state = await read('shipping');
      assert.equal(state.open, true);
      assert.equal(state.expanded, 'true');
      assert(state.panelVisible && state.proseVisible, `${width}: open panel visible`);
      assert(state.detailsExtra > 20, `${width}: open disclosure grows with its panel`);
      assert.match(state.prose, /Ships in 24 h\.[\s\S]*Free returns/);
      assert.equal(await page.locator('#case-shipping .plt-prose strong').innerText(), '24 h');

      // Escape inside the open disclosure closes it and returns focus to the summary (onKeyUpEscape).
      await page.locator('#case-shipping summary').focus();
      await page.keyboard.press('Escape');
      await settle();
      state = await read('shipping');
      assert.equal(state.open, false, 'Escape closes');
      assert.equal(state.expanded, 'false');
      assert.equal(await page.evaluate(() => document.activeElement?.closest('details')?.id), `Details-${BLOCKS.shipping.id}-${SECTION}`);

      // Keyboard: Enter and Space on the summary toggle it like a button.
      await page.locator('#case-page summary').focus();
      await page.keyboard.press('Enter');
      await settle();
      state = await read('page');
      assert.equal(state.open, true, 'Enter opens');
      assert.equal(state.expanded, 'true');
      assert.equal(state.prose, 'Hand wash only.');
      await page.keyboard.press('Space');
      await settle();
      state = await read('page');
      assert.equal(state.open, false, 'Space closes');
      assert.equal(state.expanded, 'false');

      await page.locator('#case-both summary').click();
      await settle();
      state = await read('both');
      assert.match(state.prose, /Rich text first\.\s*Page content second\./);

      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2),
        `${width}: horizontal overflow`,
      );
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
