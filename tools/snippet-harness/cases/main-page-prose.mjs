// WP-08 (C60a): sections/main-page.liquid on the DS. The page title uses the SectionHeader anatomy through the
// synced adapter snippets/plt-section-header.liquid (h1) and page.content goes through the synced RichText adapter
// (snippets/plt-prose.liquid), inside the DS narrow page container (plt-container plt-container--narrow).
//
// Renders the real section (schema stripped) twice: a page with a title holding an ampersand and merchant HTML (h2,
// paragraphs, link, list, image) with scroll animations on, and a page with empty content (no empty prose wrapper) and zero
// bottom padding (the our-locations template). Static checks: no section-main-page.css or other Dawn sheet; no Dawn page-width / h0 / rte /
// page-title / scroll-trigger classes; one h1 with the title escaped once; the content kept verbatim inside plt-prose;
// the padding settings (kept: the page templates set them) still drive the section padding, 0.75 × below 750 px.
// Browser checks at 375 and 1440 px: the DS container is centered with a gutter and at most 48rem wide, the title above
// the prose with the DS headline typography and primary color, prose links underlined in the accent color, lists
// with disc markers and merchant images no wider than the prose column, the padding from the settings, and no horizontal page overflow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'main-page-prose';

const CONTENT = [
  '<h2>Shipping &amp; returns</h2>',
  '<p>Orders ship in plain boxes. Read the <a href="/policies/shipping-policy">shipping policy</a>.</p>',
  '<ul><li>Discreet packaging</li><li>Tracked delivery</li></ul>',
  `<p><img src="data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400"><rect width="800" height="400" fill="#3a6ea5"/></svg>',
  )}" alt="Box" width="800" height="400"></p>`,
].join('');

// id → [title, page, settings, animations]
const SECTIONS = {
  'page-full': ['Title with an ampersand, merchant HTML, animations on', {title: 'Help & FAQ', content: CONTENT}, {padding_top: 28, padding_bottom: 28}, true],
  'page-empty': ['Empty content, zero bottom padding', {title: 'Our locations', content: ''}, {padding_top: 28, padding_bottom: 0}, false],
};

const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --font-scale-widescreen: 1.2; --font-scale-fullhd: 1.3; --page-width: 160rem; }
  html { font-size: calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%); } }
  @media screen and (min-width: 1024px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%); } }
  @media screen and (min-width: 1216px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-widescreen) * 62.5%); } }
  @media screen and (min-width: 1408px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-fullhd) * 62.5%); } }
</style>`;

const DAWN_CLASSES =
  /class="[^"]*(?<![\w-])(?:page-width[\w-]*|main-page-title|page-title|rte|h[0-6]|hxl|hxxl|scroll-trigger|animate--[\w-]+)(?=[\s"])/;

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
  const source = fs.readFileSync(path.join(root, 'sections/main-page.liquid'), 'utf8');
  assert.match(source, /render 'plt-section-header'/);
  assert.match(source, /render 'plt-prose'/);
  const schema = JSON.parse(source.match(/\{% schema %\}([\s\S]*)\{% endschema %\}/)[1]);
  assert.deepEqual(
    schema.settings.filter((s) => s.id).map((s) => s.id),
    ['padding_top', 'padding_bottom'],
    'section settings (kept for the page templates)',
  );
  const liquid = source.replace(/\{% schema %\}[\s\S]*/, '');

  const html = {};
  for (const [id, [, page, settings, animations]] of Object.entries(SECTIONS)) {
    const out = await engine.parseAndRender(liquid, {
      section: {id, settings},
      page,
      settings: {animations_reveal_on_scroll: animations},
    });
    assert.doesNotMatch(out, /(?:section|component)-[\w-]+\.css/, `${id}: Dawn sheet`);
    assert.doesNotMatch(out, DAWN_CLASSES, `${id}: Dawn class`);
    assert.match(
      out,
      new RegExp(`<div class="plt-container plt-container--narrow plt-section-stack section-${id}-padding">`),
      `${id}: DS container`,
    );
    assert.equal((out.match(/<h1/g) ?? []).length, 1, `${id}: one h1`);
    assert.match(
      out,
      /<header class="plt-section-header">\s*<h1 class="theme-headline-lg plt-section-header__title">[^<]+<\/h1>\s*<\/header>/,
      `${id}: SectionHeader anatomy`,
    );
    if (page.content) {
      assert.match(out, /<\/header>\s*<div class="plt-prose">/, `${id}: prose after the title`);
      assert.ok(out.includes(`<div class="plt-prose">${page.content}</div>`), `${id}: content verbatim`);
    } else {
      assert.doesNotMatch(out, /plt-prose/, `${id}: empty prose wrapper`);
    }
    const top = settings.padding_top;
    const bottom = settings.padding_bottom;
    assert.match(
      out.replace(/\s+/g, ' '),
      new RegExp(
        `\\.section-${id}-padding \\{ padding-top: ${Math.round(top * 0.75)}px; padding-bottom: ${Math.round(bottom * 0.75)}px; \\}.*min-width: 750px.*padding-top: ${top}px; padding-bottom: ${bottom}px;`,
      ),
      `${id}: padding from the settings`,
    );
    html[id] = out;
  }
  assert.match(html['page-full'], /<h1 class="theme-headline-lg plt-section-header__title">Help &amp; FAQ<\/h1>/, 'title escaped once');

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

      for (const [id, top, bottom] of [
        ['page-full', 28, 28],
        ['page-empty', 28, 0],
      ]) {
        const m = await tab.evaluate((sectionId) => {
          const host = document.getElementById(`shopify-section-${sectionId}`);
          const box = host.querySelector('.plt-container');
          const rect = (el) => {
            const r = el.getBoundingClientRect();
            return {left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width};
          };
          const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
          const h1 = box.querySelector('h1');
          const cs = getComputedStyle(box);
          const probe = document.createElement('span');
          probe.style.color = 'var(--plt-color-primary)';
          box.append(probe);
          const primary = getComputedStyle(probe).color;
          probe.style.color = 'var(--plt-color-accent)';
          const accent = getComputedStyle(probe).color;
          probe.remove();
          const link = box.querySelector('.plt-prose a');
          const list = box.querySelector('.plt-prose ul');
          return {
            rem,
            host: rect(host),
            box: rect(box),
            header: rect(box.querySelector('.plt-section-header')),
            prose: box.querySelector('.plt-prose') && rect(box.querySelector('.plt-prose')),
            paddingTop: Number.parseFloat(cs.paddingTop),
            paddingBottom: Number.parseFloat(cs.paddingBottom),
            h1: {color: getComputedStyle(h1).color, family: getComputedStyle(h1).fontFamily, size: Number.parseFloat(getComputedStyle(h1).fontSize)},
            headlineFamily: (() => {
              const s = document.createElement('span');
              s.className = 'theme-headline-lg';
              box.append(s);
              const f = getComputedStyle(s).fontFamily;
              s.remove();
              return f;
            })(),
            primary,
            accent,
            link: link && {color: getComputedStyle(link).color, decoration: getComputedStyle(link).textDecorationLine},
            listStyle: list && getComputedStyle(list).listStyleType,
            img: box.querySelector('.plt-prose img') && rect(box.querySelector('.plt-prose img')),
          };
        }, id);
        // EX-4: compiled DS lengths use 16px/rem, independent of Dawn root scaling.
        assert.ok(m.box.width <= 48 * 16 + 1, `${at} ${id}: container wider than 48rem`);
        assert.ok(m.box.width < m.host.width, `${at} ${id}: container without a gutter`);
        assert.ok(Math.abs(m.box.left - m.host.left - (m.host.right - m.box.right)) <= 1, `${at} ${id}: container not centered`);
        const factor = width < 750 ? 0.75 : 1;
        assert.equal(m.paddingTop, Math.round(top * factor), `${at} ${id}: padding top`);
        assert.equal(m.paddingBottom, Math.round(bottom * factor), `${at} ${id}: padding bottom`);
        if (m.prose) assert.ok(m.header.bottom <= m.prose.top, `${at} ${id}: title not above the prose`);
        assert.equal(m.h1.color, m.primary, `${at} ${id}: title not in the DS primary color`);
        assert.equal(m.h1.family, m.headlineFamily, `${at} ${id}: title not in the DS headline family`);
        assert.ok(m.h1.size > 0, `${at} ${id}: title size`);
        if (id === 'page-full') {
          assert.equal(m.link.color, m.accent, `${at}: prose link not in the DS accent color`);
          assert.match(m.link.decoration, /underline/, `${at}: prose link not underlined`);
          assert.equal(m.listStyle, 'disc', `${at}: prose list markers`);
          assert.ok(m.prose.width <= m.box.width + 1, `${at}: prose wider than the container`);
          // Merchant images wider than the column (800 px here) must shrink to it (U10: the DS prose assumes preflight).
          assert.ok(m.img.right <= m.prose.right + 1, `${at}: prose image wider than the prose column`);
        }
      }

      const pageOverflow = await tab.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(pageOverflow, false, `${at}: horizontal page overflow`);
      assert.deepEqual(errors, [], `${at}: page errors`);
      await tab.close();
    }
  } finally {
    await browser.close();
  }
}
