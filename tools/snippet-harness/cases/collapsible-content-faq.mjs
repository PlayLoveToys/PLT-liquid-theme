// WP-08 (C61, C80c): sections/collapsible-content.liquid with its collapsible rows on the DS Faq anatomy (renderer
// faq.liquid: .plt-faq wrapper, daisyUI d-collapse d-collapse-arrow theme-bordered on a native <details>,
// d-collapse-title summary, theme-label-bold heading, d-collapse-content panel, plt-prose body through the synced
// RichText adapter). C80c: the section surface, the container_color_scheme wrappers (layouts section and row) and the
// header heading (DS headline scale, U1) move to the DS. Partial migration: the caption (no DS variant), the image,
// the layouts on collapsible-content.css and the color-* gradient classes (EX-1, until C80k) stay on Dawn.
//
// Renders the real section (schema stripped) three times: layout `none` with the first row open and three rows
// (heading + icon + rich text; no heading and no icon, so the page title and page content; rich text then page
// content with a heading that must be escaped), layout `row` (each row in its own content container with the
// container surface) and layout `section` (container surface on the wrapper). Static checks: no
// component-accordion.css and no Dawn accordion / rte / h4 / inline-richtext classes or caret icon in the rows; schema
// unchanged; Shopify ids kept (Details-/Summary-/CollapsibleAccordion-, role="region" + aria-labelledby), h3 headings,
// open first row, editor attributes, rich text before page content; data-plt-surface on the section root, the
// section-layout wrapper and the row wrappers; header heading on the DS headline scale. Browser checks at 375 and
// 1440 px with collapsible-content.css loaded unlayered (as stylesheet_tag does) and the production global.js wiring:
// DS label typography, plt-faq rule, arrow, icon in text colour, closed panels out of rendering, pointer / Enter /
// Space toggle with aria-expanded, Escape closes and keeps focus in the row, row containers inset the disclosure, no
// horizontal overflow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'collapsible-content-faq';

// Dawn heading_size to DS headline scale (U1); Shopify color_scheme to DS surface (C80c, same mapping as _plt-surface).
const HEADLINES = {h2: 'theme-headline-sm', h1: 'theme-headline-lg', h0: 'theme-headline-xl', hxl: 'theme-headline-2xl', hxxl: 'theme-headline-3xl'};
const SURFACES = {'scheme-1': 'muted', 'scheme-2': 'base'};

const row = (id, settings) => ({
  type: 'collapsible_row',
  id,
  shopify_attributes: `data-shopify-editor-block="${id}"`,
  settings: {heading: '', icon: 'none', row_content: '', page: null, ...settings},
});

const ROWS = {
  shipping: row('row_ship', {
    heading: 'Shipping & returns',
    icon: 'truck',
    row_content: '<p>Ships in <strong>24 h</strong>.</p><ul><li>Free returns</li></ul>',
  }),
  page: row('row_page', {page: {title: 'Care <guide>', content: '<p>Hand wash only.</p>'}}),
  both: row('row_both', {
    heading: '<b>Materials</b> & care',
    icon: 'washing',
    row_content: '<p>Rich text first.</p>',
    page: {title: 'Ignored title', content: '<p>Page content second.</p>'},
  }),
};

const base = {
  caption: 'Need help?',
  heading: 'Frequently asked questions',
  heading_size: 'h1',
  heading_alignment: 'center',
  container_color_scheme: 'scheme-2',
  color_scheme: 'scheme-1',
  open_first_collapsible_row: false,
  image: null,
  image_ratio: 'adapt',
  desktop_layout: 'image_second',
  padding_top: 36,
  padding_bottom: 36,
};

// id to [title, settings, blocks]
const SECTIONS = {
  'cc-none': ['Layout none, first row open', {...base, layout: 'none', open_first_collapsible_row: true}, Object.values(ROWS)],
  'cc-row': [
    'Layout row (each row in a content container)',
    {...base, layout: 'row'},
    [row('row_a', {heading: 'Row A', icon: 'question_mark', row_content: '<p>Answer A.</p>'}), row('row_b', {heading: 'Row B', row_content: '<p>Answer B.</p>'})],
  ],
  'cc-section': ['Layout section', {...base, layout: 'section', heading: ''}, [row('row_s', {heading: 'Only row', row_content: '<p>Answer.</p>'})]],
};

const ROW_DAWN = /class="[^"]*(?<![\w-])(?:accordion(?:__[\w-]+)?|rte|h4|inline-richtext)(?=[\s"])/;
const HEADER_DAWN = /class="[^"]*(?<![\w-])(?:inline-richtext|rte|h[0-6]|hxl|hxxl)(?=[\s"])/;

export default async ({engine}) => {
  engine.registerFilter('inline_asset_content', (file) =>
    fs.readFileSync(path.join(process.cwd(), 'assets', file), 'utf8').trim(),
  );
  // Shopify {% style %} renders its body inside a <style> element.
  engine.registerTag('style', {
    parse(_token, remaining) {
      this.templates = [];
      const stream = this.liquid.parser.parseStream(remaining);
      stream
        .on('tag:endstyle', () => stream.stop())
        .on('template', (tpl) => this.templates.push(tpl))
        .on('end', () => {
          throw new Error('style: missing endstyle');
        });
      stream.start();
    },
    *render(ctx, emitter) {
      emitter.write('<style>');
      yield this.liquid.renderer.renderTemplates(this.templates, ctx, emitter);
      emitter.write('</style>');
    },
  });
  engine.registerTag('endstyle', {parse() {}, *render() {}});

  const root = process.cwd();
  const source = fs.readFileSync(path.join(root, 'sections/collapsible-content.liquid'), 'utf8');
  assert.doesNotMatch(source, /component-accordion\.css/, 'section still loads component-accordion.css');
  assert.match(source, /\{\{ 'collapsible-content\.css' \| asset_url \| stylesheet_tag \}\}/, 'layout sheet kept');
  assert.match(source, /render 'plt-prose', body: row_body/);
  // C80c: section surface plus container_color_scheme surfaces on the section-layout wrapper and the row wrappers.
  assert.match(source, /render '_plt-surface', scheme_id: section.settings.color_scheme/);
  assert.equal((source.match(/render '_plt-surface', scheme_id: section.settings.container_color_scheme/g) ?? []).length, 2, 'container surfaces');

  // The schema is unchanged: saved content keeps working.
  const schema = JSON.parse(source.match(/\{% schema %\}([\s\S]*)\{% endschema %\}/)[1]);
  assert.deepEqual(
    schema.settings.filter((s) => s.id).map((s) => s.id),
    [
      'caption',
      'heading',
      'heading_size',
      'heading_alignment',
      'layout',
      'container_color_scheme',
      'color_scheme',
      'open_first_collapsible_row',
      'image',
      'image_ratio',
      'desktop_layout',
      'padding_top',
      'padding_bottom',
    ],
    'section settings',
  );
  assert.deepEqual(
    schema.blocks.map((b) => [b.type, b.settings.map((s) => s.id)]),
    [['collapsible_row', ['heading', 'icon', 'row_content', 'page']]],
    'block settings',
  );
  assert.equal(schema.blocks[0].settings.find((s) => s.id === 'icon').options.length, 44, 'icon options');
  assert.equal(schema.presets[0].blocks.length, 4, 'preset rows');

  // Stylesheet tags are not emulated: the browser page loads the kept sheet itself (below).
  const liquid = source.replace(/\{% schema %\}[\s\S]*/, '').replace(/^\{\{ '[\w-]+\.css' \| asset_url \| stylesheet_tag \}\}\n/gm, '');

  const out = [];
  for (const [id, [title, settings, blocks]] of Object.entries(SECTIONS)) {
    const html = await engine.parseAndRender(liquid, {section: {id, blocks, settings}, settings: {animations_reveal_on_scroll: false, page_width: 1200}});
    const flatHtml = html.replace(/\s+/g, ' ');
    assert.ok(
      flatHtml.includes(
        `<div class="color-${settings.color_scheme} gradient" data-plt-surface="${SURFACES[settings.color_scheme]}" style="background-image: var(--gradient-background);">`,
      ),
      `${id}: section surface`,
    );
    if (settings.layout === 'section') {
      assert.ok(
        flatHtml.includes(
          `<div class="collapsible-content__wrapper section-${id}-padding content-container color-${settings.container_color_scheme} gradient" data-plt-surface="${SURFACES[settings.container_color_scheme]}" style="background-image: var(--gradient-background);">`,
        ),
        `${id}: section-layout container surface`,
      );
    }
    const rows = html.slice(html.indexOf('<div class="plt-faq">'));
    assert.ok(rows.startsWith('<div class="plt-faq">'), `${id}: one plt-faq wrapper`);
    assert.doesNotMatch(rows, ROW_DAWN, `${id}: Dawn accordion class in the rows`);
    assert.doesNotMatch(html, /icon-caret|<svg[^>]*class="icon icon-caret/, `${id}: Dawn caret`);
    for (const [index, block] of blocks.entries()) {
      const b = block.id;
      const attrs = `data-shopify-editor-block="${b}"`;
      const flat = rows.replace(/\s+/g, ' ');
      const wrapper =
        settings.layout === 'row'
          ? `<div class="content-container color-${settings.container_color_scheme} gradient px-4 mb-4" data-plt-surface="${SURFACES[settings.container_color_scheme]}" style="background-image: var(--gradient-background);" ${attrs} >`
          : `<div ${attrs} >`;
      assert.ok(flat.includes(wrapper), `${id}: row wrapper of ${b}`);
      const open = settings.open_first_collapsible_row && index === 0 ? ' open' : '';
      assert.ok(
        flat.includes(`<details id="Details-${b}-${id}" class="d-collapse d-collapse-arrow theme-bordered"${open} >`),
        `${id}: details of ${b}${open}`,
      );
      assert.ok(flat.includes(`<summary id="Summary-${b}-${id}" class="d-collapse-title flex items-center gap-3">`), `${id}: summary of ${b}`);
      assert.ok(
        flat.includes(
          `<div class="d-collapse-content" id="CollapsibleAccordion-${b}-${id}" role="region" aria-labelledby="Summary-${b}-${id}" > <div class="plt-prose">`,
        ),
        `${id}: panel of ${b}`,
      );
    }
    out.push(`<section class="cc-case" id="case-${id}"><p class="cc-title">${title}</p>${html}</section>`);
  }
  const none = out[0];
  assert.ok(none.includes('<h3 class="theme-label-bold m-0">Shipping &amp; returns</h3>'), 'heading');
  assert.ok(none.includes('<h3 class="theme-label-bold m-0">Care &lt;guide&gt;</h3>'), 'page title fallback, escaped');
  assert.ok(none.includes('<h3 class="theme-label-bold m-0">&lt;b&gt;Materials&lt;/b&gt; &amp; care</h3>'), 'heading escaped');
  assert.match(none, /Rich text first\.<\/p><p>Page content second\./, 'rich text before page content');
  assert.equal((none.match(/ open\s*>/g) ?? []).length, 1, 'only the first row open');
  assert.equal((out[1].match(/ open\s*>/g) ?? []).length, 0, 'no row open by default');
  assert.match(none, /<svg fill="currentColor" aria-hidden="true" focusable="false" /, 'icon follows the text colour');
  // C80c: the header heading is on the DS headline scale (U1); the caption keeps its Dawn class (no DS variant).
  assert.match(none, new RegExp(`<h2 class="collapsible-content__heading ${HEADLINES[base.heading_size]}">\\s*Frequently asked questions\\s*</h2>`));
  assert.match(none, /<p class="caption-with-letter-spacing">/, 'caption keeps its Dawn class (no DS variant)');
  assert.doesNotMatch(out.join(' '), HEADER_DAWN, 'Dawn header heading classes');
  assert.match(out[2], /<h2 class="visually-hidden">/, 'hidden section title without heading');

  const sheet = `<style data-source="collapsible-content.css">${fs.readFileSync(path.join(root, 'assets/collapsible-content.css'), 'utf8')}</style>`;
  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <span id="probe-label" class="theme-label-bold">x</span>
    <span id="probe-border" style="border-bottom:var(--plt-border-width) solid var(--plt-color-base-300)">x</span>
  </div>
  <style>.cc-case { border-bottom: 1px dashed #bbb; } .cc-title { font: 600 13px system-ui; color: #555; margin: 4px 0; }</style>`;
  return `${sheet}${probes}\n${out.join('\n')}`;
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
      // daisyUI animates the panel (<= 0.2 s, discrete content-visibility): let it settle before reading.
      const settle = () => page.waitForTimeout(400);

      const read = (id) =>
        page.evaluate((detailsId) => {
          const details = document.getElementById(detailsId);
          const wrapper = details.parentElement;
          const summary = details.querySelector('summary');
          const heading = summary.querySelector('h3');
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
            labelledby: panel.getAttribute('aria-labelledby'),
            summaryId: summary.id,
            heading: heading.textContent.trim(),
            headingFont: s(heading).fontFamily,
            headingSize: s(heading).fontSize,
            headingWeight: s(heading).fontWeight,
            headingTransform: s(heading).textTransform,
            headingMargin: s(heading).marginTop + ' ' + s(heading).marginBottom,
            headingDecoration: s(heading).textDecorationLine,
            summaryPadStart: s(summary).paddingInlineStart,
            summaryCursor: s(summary).cursor,
            summaryBg: s(summary).backgroundColor,
            arrow: s(summary, '::after').content,
            borderBottom: s(details).borderBottomWidth + ' ' + s(details).borderBottomColor,
            radius: s(details).borderTopLeftRadius,
            panelVisible: panel.checkVisibility({contentVisibilityAuto: true, visibilityProperty: true, opacityProperty: true}),
            detailsExtra: Math.round(box(details).height - box(summary).height),
            prose: prose?.innerText.trim() ?? null,
            proseVisible: Boolean(prose && prose.checkVisibility({visibilityProperty: true}) && box(prose).height > 0),
            wrapperInset: Math.round(box(details).left - box(wrapper).left),
            wrapperSurface: wrapper.getAttribute('data-plt-surface'),
            icon: svg
              ? {
                  fill: svg.getAttribute('fill'),
                  hidden: svg.getAttribute('aria-hidden'),
                  pathFill: s(svg.querySelector('path')).fill,
                  color: s(svg).color,
                  w: Math.round(box(svg).width),
                  left: box(svg).left < box(heading).left,
                }
              : null,
          };
        }, id);
      const probe = await page.evaluate(() => {
        const label = getComputedStyle(document.getElementById('probe-label'));
        const border = getComputedStyle(document.getElementById('probe-border'));
        return {
          font: label.fontFamily,
          size: label.fontSize,
          weight: label.fontWeight,
          transform: label.textTransform,
          border: border.borderBottomWidth + ' ' + border.borderBottomColor,
        };
      });

      const all = [
        ['row_ship', 'cc-none'],
        ['row_page', 'cc-none'],
        ['row_both', 'cc-none'],
        ['row_a', 'cc-row'],
        ['row_b', 'cc-row'],
        ['row_s', 'cc-section'],
      ];
      for (const [block, section] of all) {
        const id = `Details-${block}-${section}`;
        const state = await read(id);
        const first = block === 'row_ship';
        assert.equal(state.open, first, `${width} ${block}: open state`);
        assert.equal(state.role, 'button');
        assert.equal(state.expanded, String(first));
        assert.equal(state.controls, `CollapsibleAccordion-${block}-${section}`);
        assert.equal(state.panelId, state.controls);
        assert.equal(state.labelledby, state.summaryId, 'region labelled by its summary');
        assert.equal(state.panelVisible, first, `${width} ${block}: panel visibility`);
        if (!first) assert(state.detailsExtra <= 2, `${width} ${block}: closed disclosure is only its summary (+ rule)`);
        // DS typography and Faq rule; no Dawn accordion hover or caret.
        assert.equal(state.headingFont, probe.font, `${width} ${block}: DS label font`);
        assert.equal(state.headingSize, probe.size, `${width} ${block}: DS label size`);
        assert.equal(state.headingWeight, probe.weight);
        assert.equal(state.headingTransform, probe.transform);
        assert.equal(state.headingMargin, '0px 0px');
        assert.equal(state.summaryPadStart, '0px', 'plt-faq title padding');
        assert.equal(state.summaryCursor, 'pointer');
        assert.notEqual(state.arrow, 'none', 'd-collapse-arrow indicator');
        assert.equal(state.borderBottom, probe.border, `${width} ${block}: plt-faq bottom rule`);
        assert.equal(state.radius, '0px');
        if (section === 'cc-row') {
          assert(state.wrapperInset >= 8, `${width} ${block}: disclosure inset in its row container`);
          // C80c: the row container carries the container_color_scheme surface.
          assert.equal(state.wrapperSurface, SURFACES[base.container_color_scheme], `${width} ${block}: row wrapper surface`);
        } else {
          assert.equal(state.wrapperInset, 0, `${width} ${block}: no row container`);
        }
      }

      const ship = await read('Details-row_ship-cc-none');
      assert.equal(ship.heading, 'Shipping & returns');
      assert.deepEqual(
        ship.icon && {fill: ship.icon.fill, hidden: ship.icon.hidden, w: ship.icon.w, left: ship.icon.left},
        {fill: 'currentColor', hidden: 'true', w: 20, left: true},
      );
      assert.equal(ship.icon.pathFill, ship.icon.color, 'icon follows the text colour');
      assert(ship.proseVisible, `${width}: open first row shows its prose`);
      assert.match(ship.prose, /Ships in 24 h\.[\s\S]*Free returns/);
      assert.equal((await read('Details-row_page-cc-none')).heading, 'Care <guide>');
      assert.equal((await read('Details-row_page-cc-none')).icon, null);
      assert.equal((await read('Details-row_both-cc-none')).heading, '<b>Materials</b> & care');

      // Hover keeps the DS summary (the Dawn hover tint and title underline are gone).
      const before = (await read('Details-row_page-cc-none')).summaryBg;
      await page.locator('#Summary-row_page-cc-none').hover();
      const hovered = await read('Details-row_page-cc-none');
      assert.equal(hovered.summaryBg, before, `${width}: no Dawn hover background`);
      assert.equal(hovered.headingDecoration, 'none', `${width}: no Dawn hover underline`);

      // Pointer: open the page row; aria-expanded follows and the page content shows.
      await page.locator('#Summary-row_page-cc-none').click();
      await settle();
      let state = await read('Details-row_page-cc-none');
      assert.equal(state.open, true);
      assert.equal(state.expanded, 'true');
      assert(state.panelVisible && state.proseVisible, `${width}: open panel visible`);
      assert.equal(state.prose, 'Hand wash only.');

      // Escape inside the open row closes it and keeps focus on its summary (onKeyUpEscape).
      await page.locator('#Summary-row_page-cc-none').focus();
      await page.keyboard.press('Escape');
      await settle();
      state = await read('Details-row_page-cc-none');
      assert.equal(state.open, false, 'Escape closes');
      assert.equal(state.expanded, 'false');
      assert.equal(await page.evaluate(() => document.activeElement?.closest('details')?.id), 'Details-row_page-cc-none');

      // Keyboard: Enter and Space on the summary toggle it like a button.
      await page.locator('#Summary-row_a-cc-row').focus();
      await page.keyboard.press('Enter');
      await settle();
      state = await read('Details-row_a-cc-row');
      assert.equal(state.open, true, 'Enter opens');
      assert.equal(state.expanded, 'true');
      assert.equal(state.prose, 'Answer A.');
      await page.keyboard.press('Space');
      await settle();
      state = await read('Details-row_a-cc-row');
      assert.equal(state.open, false, 'Space closes');
      assert.equal(state.expanded, 'false');

      await page.locator('#Summary-row_both-cc-none').click();
      await settle();
      assert.match((await read('Details-row_both-cc-none')).prose, /Rich text first\.\s*Page content second\./);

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
