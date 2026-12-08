// WP-08 (C60b, C80c): sections/rich-text.liquid on DS primitives. The text block goes through the synced RichText
// adapter (snippets/plt-prose.liquid), buttons are DS `d-btn` (primary, or outline with the secondary setting), and
// position and alignment use DS layout primitives (plt-container, plt-measure-long) plus Tailwind utilities, without
// section-rich-text.css. C80c: the heading block uses the DS five-size headline scale (U1), and color_scheme maps to a
// DS section surface (_plt-surface). Partial migration: the caption keeps its Dawn text_style classes (no DS variant)
// and the color-* class stays for Shopify gradients until C80k (EX-1).
//
// Renders the real section (schema stripped) four times: full width, centered, with every block type (caption, rich
// heading with an entity, text with a link, a list and a long URL, two buttons primary + outline); boxed (not full
// width), left position and alignment, with a long unbroken word and a button without a link; right position and
// alignment with a blank text block and an outline button; and the editor preset (heading, text, button without a
// link). Static checks: no Dawn sheet or rich-text / page-width / content-container / button / heading-size /
// animation classes; the schema unchanged (same settings and blocks); text verbatim inside plt-prose; heading on the
// DS headline scale per heading_size; caption classes kept; the surface div carries data-plt-surface from its scheme;
// d-btn variants; no button without a link and no aria-disabled links; editor attributes kept; the padding settings
// still drive the section padding (0.75 x below 750 px). Browser checks at 375 and 1440 px: full width surface spans
// the section, the boxed one sits in the DS container; content inset in the surface; the block column no wider than
// the DS long measure, placed left / center / right from 750 px; text alignment and button row alignment follow the
// alignment setting; blocks 2rem apart; prose links underlined with disc list markers; long words wrap inside the
// column; no horizontal page overflow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'rich-text-prose';

// Dawn heading_size to DS headline scale (U1); Shopify color_scheme to DS surface (C80c, same mapping as _plt-surface).
const HEADLINES = {h2: 'theme-headline-sm', h1: 'theme-headline-lg', h0: 'theme-headline-xl', hxl: 'theme-headline-2xl', hxxl: 'theme-headline-3xl'};
const SURFACES = {'scheme-1': 'muted', 'scheme-2': 'base'};

const block = (type, id, settings) => ({type, id, shopify_attributes: `data-shopify-editor-block="${id}"`, settings});
const heading = (id, text, size = 'h1') => block('heading', id, {heading: text, heading_size: size});
const caption = (id, text, style = 'caption-with-letter-spacing', size = 'medium') =>
  block('caption', id, {caption: text, text_style: style, text_size: size});
const text = (id, html) => block('text', id, {text: html});
const buttons = (id, one = {}, two = {}) =>
  block('button', id, {
    button_label: one.label ?? '',
    button_link: one.link ?? '',
    button_style_secondary: one.secondary ?? false,
    button_label_2: two.label ?? '',
    button_link_2: two.link ?? '',
    button_style_secondary_2: two.secondary ?? false,
  });

const LONG_URL = 'https://www.playlovetoys.com/pages/a-very-long-path-without-any-break-opportunity-for-the-browser-to-use';
const LONG_WORD = 'Supercalifragilisticexpialidocious'.repeat(4);
const FULL_TEXT = `<p>Read the <a href="/policies/shipping-policy">shipping policy</a> &amp; returns.</p><ul><li>Discreet packaging</li><li>Tracked delivery</li></ul><p>${LONG_URL}</p>`;

// id to [title, settings, blocks]
const SECTIONS = {
  'rt-full': [
    'Full width, centered, every block type, two buttons (primary + outline), long URL',
    {desktop_content_position: 'center', content_alignment: 'center', color_scheme: 'scheme-1', full_width: true, padding_top: 40, padding_bottom: 52},
    [
      caption('cap-1', 'New & noteworthy'),
      heading('hd-1', 'Summer <em>collection</em> &amp; more', 'h1'),
      text('tx-1', FULL_TEXT),
      buttons('btn-1', {label: 'Shop now', link: '/collections/summer'}, {label: 'Learn more', link: '/pages/about', secondary: true}),
    ],
  ],
  'rt-left-boxed': [
    'Boxed, left position and alignment, long word, button without a link',
    {desktop_content_position: 'left', content_alignment: 'left', color_scheme: 'scheme-2', full_width: false, padding_top: 28, padding_bottom: 0},
    [
      heading('hd-2', 'Left aligned', 'h2'),
      caption('cap-2', 'Subtitle caption', 'subtitle', 'small'),
      text('tx-2', `<p>${LONG_WORD}</p>`),
      buttons('btn-2', {label: 'Hidden, no link'}, {label: 'Contact', link: '/pages/contact', secondary: true}),
    ],
  ],
  'rt-right': [
    'Right position and alignment, blank text block, outline button',
    {desktop_content_position: 'right', content_alignment: 'right', color_scheme: 'scheme-1', full_width: true, padding_top: 0, padding_bottom: 100},
    [
      heading('hd-3', 'Right aligned', 'hxl'),
      text('tx-3', ''),
      buttons('btn-3', {label: 'Outline', link: '/collections/all', secondary: true}),
    ],
  ],
  'rt-preset': [
    'Editor preset: heading, text, button without a link',
    {desktop_content_position: 'center', content_alignment: 'center', color_scheme: 'scheme-1', full_width: true, padding_top: 40, padding_bottom: 52},
    [
      heading('hd-4', 'Talk about your brand'),
      text('tx-4', '<p>Share information about your brand with your customers.</p>'),
      buttons('btn-4', {label: 'Button label'}),
    ],
  ],
};

const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --font-scale-widescreen: 1.2; --font-scale-fullhd: 1.3; --page-width: 160rem; }
  html { font-size: calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%); } }
  @media screen and (min-width: 1024px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%); } }
  @media screen and (min-width: 1216px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-widescreen) * 62.5%); } }
  @media screen and (min-width: 1408px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-fullhd) * 62.5%); } }
  .case { padding: 12px 0 !important; }
</style>`;

const DAWN_CLASSES =
  /class="[^"]*(?<![\w-])(?:rich-text[\w-]*|page-width[\w-]*|content-container[\w-]*|button|button--[\w-]+|scroll-trigger|animate--[\w-]+|rte|inline-richtext|h[0-6]|hxl|hxxl|left|center|right)(?=[\s"])/;

export default async ({engine}) => {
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
  const source = fs.readFileSync(path.join(root, 'sections/rich-text.liquid'), 'utf8');
  assert.match(source, /render 'plt-prose'/);
  assert.match(source, /render '_plt-surface', scheme_id: section.settings.color_scheme/, 'C80c: section surface');
  assert.doesNotMatch(source, /section-rich-text\.css/, 'section still loads section-rich-text.css');
  // R1: the Dawn sheet is retired from the theme, not merely unused by this section.
  assert.equal(
    fs.existsSync(path.join(root, 'assets/section-rich-text.css')),
    false,
    'assets/section-rich-text.css must stay deleted',
  );
  for (const dir of ['assets', 'blocks', 'config', 'layout', 'sections', 'snippets', 'templates']) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    for (const entry of fs.readdirSync(base, {recursive: true, withFileTypes: true})) {
      if (!entry.isFile()) continue;
      const file = path.join(entry.parentPath ?? entry.path, entry.name);
      if (!/\.(?:liquid|json|js|css)$/.test(entry.name)) continue;
      assert.doesNotMatch(
        fs.readFileSync(file, 'utf8'),
        /section-rich-text\.css/,
        `${path.relative(root, file)} still references section-rich-text.css`,
      );
    }
  }
  const schema = JSON.parse(source.match(/\{% schema %\}([\s\S]*)\{% endschema %\}/)[1]);
  // The schema is unchanged: saved content keeps working.
  assert.deepEqual(
    schema.settings.filter((s) => s.id).map((s) => s.id),
    ['desktop_content_position', 'content_alignment', 'color_scheme', 'full_width', 'padding_top', 'padding_bottom'],
    'section settings',
  );
  assert.deepEqual(
    Object.fromEntries(schema.blocks.map((b) => [b.type, [b.limit, b.settings.filter((s) => s.id).map((s) => s.id)]])),
    {
      heading: [3, ['heading', 'heading_size']],
      caption: [3, ['caption', 'text_style', 'text_size']],
      text: [3, ['text']],
      button: [2, ['button_label', 'button_link', 'button_style_secondary', 'button_label_2', 'button_link_2', 'button_style_secondary_2']],
    },
    'block settings',
  );
  const liquid = source.replace(/\{% schema %\}[\s\S]*/, '');

  const html = {};
  for (const [id, [, settings, blocks]] of Object.entries(SECTIONS)) {
    const out = await engine.parseAndRender(liquid, {
      section: {id, blocks, settings},
      settings: {animations_reveal_on_scroll: true},
    });
    assert.doesNotMatch(out, /(?:section|component)-[\w-]+\.css/, `${id}: Dawn sheet`);
    assert.doesNotMatch(out, DAWN_CLASSES, `${id}: Dawn class`);
    assert.doesNotMatch(out, /data-cascade|--animation-order|aria-disabled|role="link"/, `${id}: Dawn animation or disabled link`);
    const position = {left: 'items-start', center: 'items-center', right: 'items-end'}[settings.desktop_content_position];
    const align = {left: 'items-start text-left', center: 'items-center text-center', right: 'items-end text-right'}[
      settings.content_alignment
    ];
    const justify = {left: 'justify-start', center: 'justify-center', right: 'justify-end'}[settings.content_alignment];
    const flat = out.replace(/\s+/g, ' ');
    assert.match(
      flat,
      new RegExp(
        `<div class="isolate${settings.full_width ? '' : ' plt-container'}"> <div class="color-${settings.color_scheme} gradient section-${id}-padding" data-plt-surface="${SURFACES[settings.color_scheme]}" style="background-image: var\\(--gradient-background\\);"> <div class="plt-container flex flex-col ${position}"> <div class="flex w-full plt-measure-long flex-col gap-8 ${align} wrap-anywhere">`,
      ),
      `${id}: DS layout and surface`,
    );
    for (const b of blocks) {
      assert.ok(out.includes(`data-shopify-editor-block="${b.id}"`), `${id}: editor attributes of ${b.id}`);
      if (b.type === 'heading') {
        assert.ok(
          out.includes(`<h2 class="m-0 ${HEADLINES[b.settings.heading_size]}" data-shopify-editor-block="${b.id}">${b.settings.heading}</h2>`),
          `${id}: heading ${b.id} on the DS headline scale`,
        );
      } else if (b.type === 'caption') {
        const {text_style: style, text_size: size} = b.settings;
        assert.match(out, new RegExp(`<p\\s+class="m-0 ${style} ${style}--${size}"\\s+data-shopify-editor-block="${b.id}"\\s*>`), `${id}: caption ${b.id}`);
      } else if (b.type === 'text') {
        if (b.settings.text) {
          assert.ok(
            out.replace(/>\s+</g, '><').includes(`<div class="max-w-full" data-shopify-editor-block="${b.id}"><div class="plt-prose">${b.settings.text}</div></div>`),
            `${id}: text ${b.id} verbatim in plt-prose`,
          );
        } else {
          assert.ok(out.includes(`<div class="max-w-full" data-shopify-editor-block="${b.id}"></div>`), `${id}: blank text block`);
        }
      } else if (b.type === 'button') {
        assert.match(out, new RegExp(`<div class="flex flex-wrap gap-4 ${justify}" data-shopify-editor-block="${b.id}">`), `${id}: button row`);
      }
    }
    const top = settings.padding_top;
    const bottom = settings.padding_bottom;
    assert.match(
      flat,
      new RegExp(
        `\\.section-${id}-padding \\{ padding-top: ${Math.round(top * 0.75)}px; padding-bottom: ${Math.round(bottom * 0.75)}px; \\}.*min-width: 750px.*padding-top: ${top}px; padding-bottom: ${bottom}px;`,
      ),
      `${id}: padding from the settings`,
    );
    html[id] = out;
  }

  const anchors = (id) => [...html[id].matchAll(/<a\s[^>]*class="d-btn[^"]*"[^>]*>[^<]*<\/a>/g)].map((m) => m[0].replace(/\s+/g, ' '));
  assert.deepEqual(
    anchors('rt-full'),
    [
      '<a href="/collections/summer" class="d-btn d-btn-primary theme-bordered theme-elevated theme-label-bold" >Shop now</a>',
      '<a href="/pages/about" class="d-btn d-btn-outline theme-bordered theme-elevated theme-label-bold" >Learn more</a>',
    ],
    'full: primary and outline buttons',
  );
  assert.deepEqual(
    anchors('rt-left-boxed'),
    ['<a href="/pages/contact" class="d-btn d-btn-outline theme-bordered theme-elevated theme-label-bold" >Contact</a>'],
    'boxed: button without a link not rendered',
  );
  assert.equal(anchors('rt-preset').length, 0, 'preset: button without a link');
  assert.match(html['rt-full'], />New &amp; noteworthy<\/p>/, 'caption escaped');
  assert.equal((html['rt-full'].match(/<h1/g) ?? []).length, 0, 'no h1');

  const section = (id, title, body) =>
    `<div class="case"><h3>${title}</h3><section id="shopify-section-${id}" class="shopify-section section">${body}</section></div>`;

  return `${DAWN_ROOT}
    ${Object.entries(SECTIONS)
      .map(([id, [title]]) => section(id, title, html[id]))
      .join('\n')}`;
};

export async function verify({root}) {
  const out = fs.readFileSync(harnessOutPath(root, CASE), 'utf8');
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const tab = await browser.newPage({viewport: {width, height: 900}, reducedMotion: 'reduce'});
      const errors = [];
      tab.on('pageerror', (error) => errors.push(error.message));
      await tab.setContent(out, {waitUntil: 'load'});
      const at = `${width}px`;

      for (const [id, [, settings, blocks]] of Object.entries(SECTIONS)) {
        const m = await tab.evaluate((sectionId) => {
          const host = document.getElementById(`shopify-section-${sectionId}`);
          const rect = (el) => {
            const r = el.getBoundingClientRect();
            return {left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height};
          };
          const surface = host.querySelector('.gradient');
          const container = surface.querySelector(':scope > .plt-container');
          const column = container.firstElementChild;
          const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize);
          const children = [...column.children].filter((el) => getComputedStyle(el).display !== 'none');
          const prose = column.querySelector('.plt-prose');
          const link = prose?.querySelector('a');
          const list = prose?.querySelector('ul');
          const rows = [...column.querySelectorAll('.flex-wrap')].map((row) => ({
            row: rect(row),
            buttons: [...row.querySelectorAll('.d-btn')].map((a) => ({
              ...rect(a),
              display: getComputedStyle(a).display,
              background: getComputedStyle(a).backgroundColor,
            })),
          }));
          return {
            host: rect(host),
            surface: rect(surface),
            surfaceAttr: surface.getAttribute('data-plt-surface'),
            container: rect(container),
            column: rect(column),
            maxWidth: getComputedStyle(column).maxWidth,
            rootPx,
            paddingTop: parseFloat(getComputedStyle(surface).paddingTop),
            paddingBottom: parseFloat(getComputedStyle(surface).paddingBottom),
            children: children.map((el) => ({...rect(el), textAlign: getComputedStyle(el).textAlign})),
            widest: Math.max(...[...column.querySelectorAll('*')].map((el) => el.getBoundingClientRect().right)),
            link: link && {decoration: getComputedStyle(link).textDecorationLine},
            list: list && {style: getComputedStyle(list).listStyleType},
            rows,
          };
        }, id);

        // C80c: the scheme maps to the DS surface.
        assert.equal(m.surfaceAttr, SURFACES[settings.color_scheme], `${at} ${id}: data-plt-surface`);

        // Surface: full width spans the section; boxed sits in the DS container (narrower than the section).
        if (settings.full_width) {
          assert.ok(Math.abs(m.surface.width - m.host.width) <= 1, `${at} ${id}: full width surface`);
        } else {
          assert.ok(m.surface.width < m.host.width - 8, `${at} ${id}: boxed surface not inset`);
          assert.ok(Math.abs(m.surface.left - m.host.left - (m.host.right - m.surface.right)) <= 1, `${at} ${id}: boxed surface not centered`);
        }
        // Content inset in the surface by the DS gutter.
        assert.ok(m.container.left > m.surface.left + 4 && m.container.right < m.surface.right - 4, `${at} ${id}: no gutter`);

        // Padding settings: 0.75 x below 750 px.
        const factor = width < 750 ? 0.75 : 1;
        assert.equal(m.paddingTop, Math.round(settings.padding_top * factor), `${at} ${id}: padding top`);
        assert.equal(m.paddingBottom, Math.round(settings.padding_bottom * factor), `${at} ${id}: padding bottom`);

        // Block column: DS long measure (EX-4: 16px/rem), inside the container, placed by desktop_content_position.
        assert.ok(m.column.width <= Math.min(m.container.width, 48 * 16) + 1, `${at} ${id}: column wider than the measure`);
        assert.ok(m.column.left >= m.container.left - 1 && m.column.right <= m.container.right + 1, `${at} ${id}: column outside the container`);
        const pos = settings.desktop_content_position;
        if (m.column.width < m.container.width - 8) {
          if (pos === 'left') assert.ok(Math.abs(m.column.left - m.container.left) <= 1, `${at} ${id}: column not left`);
          if (pos === 'right') assert.ok(Math.abs(m.column.right - m.container.right) <= 1, `${at} ${id}: column not right`);
          if (pos === 'center')
            assert.ok(Math.abs(m.column.left - m.container.left - (m.container.right - m.column.right)) <= 1, `${at} ${id}: column not centered`);
        } else {
          assert.ok(width < 1000, `${at} ${id}: column fills the container on desktop`);
        }

        // Blocks: alignment, 2rem apart, nothing past the column (long words wrap).
        const align = settings.content_alignment;
        for (const child of m.children) {
          assert.equal(child.textAlign, align, `${at} ${id}: text-align`);
          if (align === 'left') assert.ok(Math.abs(child.left - m.column.left) <= 1, `${at} ${id}: block not at the start`);
          if (align === 'right') assert.ok(Math.abs(child.right - m.column.right) <= 1, `${at} ${id}: block not at the end`);
          if (align === 'center')
            assert.ok(Math.abs(child.left - m.column.left - (m.column.right - child.right)) <= 1, `${at} ${id}: block not centered`);
        }
        const visible = blocks.filter((b) => b.type !== 'text' || b.settings.text).length;
        assert.equal(m.children.length, visible, `${at} ${id}: visible blocks (blank text hidden)`);
        for (let i = 1; i < m.children.length; i += 1) {
          const gap = m.children[i].top - m.children[i - 1].bottom;
          // gap-8 is 32px after the EX-4 compilation step.
          assert.ok(Math.abs(gap - 32) <= 1, `${at} ${id}: gap ${gap} between blocks`);
        }
        assert.ok(m.widest <= m.column.right + 1, `${at} ${id}: content past the column (${m.widest} > ${m.column.right})`);

        if (m.link) assert.match(m.link.decoration, /underline/, `${at} ${id}: prose link underline`);
        if (m.list) assert.equal(m.list.style, 'disc', `${at} ${id}: prose list marker`);

        for (const {row, buttons} of m.rows) {
          for (const b of buttons) {
            // Height only checked as painted: d-btn sizes in rem and is small under the Dawn root scale (EX-4).
            assert.ok(b.height > 0 && b.width > 0, `${at} ${id}: d-btn not painted`);
          }
          if (buttons.length === 0) continue;
          const first = buttons[0];
          const last = buttons[buttons.length - 1];
          if (align === 'left') assert.ok(Math.abs(first.left - row.left) <= 1, `${at} ${id}: buttons not at the start`);
          if (align === 'right') assert.ok(Math.abs(last.right - row.right) <= 1, `${at} ${id}: buttons not at the end`);
        }
      }

      const full = await tab.evaluate(() =>
        [...document.querySelectorAll('#shopify-section-rt-full .d-btn')].map((a) => getComputedStyle(a).backgroundColor),
      );
      assert.notEqual(full[0], 'rgba(0, 0, 0, 0)', `${at}: primary button not painted`);
      assert.notEqual(full[0], full[1], `${at}: outline button same as primary`);

      const pageOverflow = await tab.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(pageOverflow, false, `${at}: horizontal page overflow`);
      assert.deepEqual(errors, [], `${at}: page errors`);
      await tab.close();
    }
  } finally {
    await browser.close();
  }
}
