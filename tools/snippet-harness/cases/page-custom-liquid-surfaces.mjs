// WP-08 (C80d): sections/page.liquid and sections/custom-liquid.liquid map color_scheme to a DS
// section surface (data-plt-surface via snippets/_plt-surface.liquid). C80kb retires the
// color-* / gradient wrapper classes (EX-1); schemas and assets/theme.css are unchanged.
//
// Renders both real sections (schema stripped) with scheme-1, scheme-2, blank, scheme-4 and a
// Shopify gradient scheme. Static checks: schema unchanged; surface mapping (scheme-1 → muted,
// scheme-2 / blank → base, scheme-4 and the gradient scheme → inverse) on both wrappers; the
// padding {% style %} stays. Browser checks at 375 and 1440 px with the Shopify scheme rules of
// layout/theme.liquid placed before theme.css, as in the storefront: the DS surface wins over the
// scheme colours, C80kb paints no Shopify gradient on the wrapper, and there is
// no horizontal overflow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';

const CASE = 'page-custom-liquid-surfaces';

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const schemaOf = (source) => JSON.parse(source.match(/\{% schema %\}([\s\S]*)\{% endschema %\}/)[1]);
const stripSchema = (source) => source.replace(/\{% schema %\}[\s\S]*/, '');

// The scheme rules layout/theme.liquid prints before theme.css (same specificity, so the order decides).
const SCHEME_CSS = [
  ['scheme-1', '244,244,244', '#f4f4f4', '0,0,0'],
  ['scheme-4', '28,34,40', '#1c2228', '255,255,255'],
  ['scheme-017ef066-9f36-43bb-9764-26433e015017', '244,244,244', 'linear-gradient(209deg, rgb(35, 31, 32) 23%, rgb(8, 63, 75) 79%)', '255,255,255'],
]
  .map(
    ([id, bg, gradient, text], i) => `${i ? '' : ':root, '}.color-${id} {
  --color-background: ${bg}; --gradient-background: ${gradient}; --color-foreground: ${text};
  --plt-color-base-100: rgb(${bg}); --plt-color-base-200: rgb(${bg}); --plt-color-base-300: rgb(${bg});
  --plt-color-base-content: rgb(${text}); --plt-color-neutral: rgb(${text}); --plt-color-neutral-content: rgb(${bg});
}
.color-${id} { color: rgba(var(--color-foreground), 0.75); background-color: rgb(var(--color-background)); }`,
  )
  .join('\n');

// layout/theme.liquid: Dawn root scale (EX-4) so the sections render under the real storefront scale.
const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --font-scale-widescreen: 1.2; --font-scale-fullhd: 1.3; }
  html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%)); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%)); } }
  @media screen and (min-width: 1024px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%)); } }
</style>`;

const SURFACES = [
  ['scheme-1', 'muted'],
  ['scheme-2', 'base'],
  ['', 'base'],
  ['scheme-4', 'inverse'],
  ['scheme-017ef066-9f36-43bb-9764-26433e015017', 'inverse'],
];

const RENDERS = {
  page_muted: ['Page, scheme-1 (muted)', 'scheme-1'],
  page_inverse: ['Page, scheme-4 (inverse)', 'scheme-4'],
  page_gradient: ['Page, Shopify gradient scheme (inverse)', 'scheme-017ef066-9f36-43bb-9764-26433e015017'],
  cl_muted: ['Custom liquid, scheme-1 (muted)', 'scheme-1'],
  cl_inverse: ['Custom liquid, scheme-4 (inverse)', 'scheme-4'],
};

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

  const pageSource = read('sections/page.liquid');
  const clSource = read('sections/custom-liquid.liquid');

  // C63: no Dawn page sheet and no page-width / rte / page-title classes; DS narrow stack + headline + plt-prose.
  // R34: the sheet is retired, not just unloaded.
  assertRetiredAsset(process.cwd(), 'section-main-page.css');
  assert.ok(!pageSource.includes('section-main-page.css'), 'page.liquid loads no Dawn sheet');
  assert.ok(
    !/class="[^"]*(?<![\w-])(?:page-width[\w-]*|rte|page-title)(?=[\s"])/.test(pageSource),
    'page.liquid: no page-width / rte / page-title class',
  );
  assert.match(pageSource, /plt-container plt-container--narrow plt-section-stack/, 'DS narrow stack container (C63)');
  assert.match(pageSource, /render 'plt-prose', body: section\.settings\.page\.content/, 'content in plt-prose (C63)');
  assert.match(pageSource, /assign heading_class = 'theme-headline-lg'/, 'heading_size maps to the DS headline scale (C63)');

  // Schemas unchanged: saved editor settings keep working.
  assert.deepEqual(
    schemaOf(pageSource).settings.filter((x) => x.id).map((x) => x.id),
    ['page', 'heading_size', 'color_scheme', 'padding_top', 'padding_bottom'],
    'page schema',
  );
  assert.deepEqual(
    schemaOf(clSource).settings.filter((x) => x.id).map((x) => x.id),
    ['custom_liquid', 'color_scheme', 'padding_top', 'padding_bottom'],
    'custom-liquid schema',
  );

  const renderPage = (id, colorScheme) =>
    engine.parseAndRender(stripSchema(pageSource), {
      section: {
        id,
        settings: {
          color_scheme: colorScheme,
          heading_size: 'h1',
          padding_top: 36,
          padding_bottom: 36,
          page: {title: 'About us', content: '<p>Hello <strong>world</strong></p>'},
        },
      },
      settings: {animations_reveal_on_scroll: false},
    });
  const renderCl = (id, colorScheme) =>
    engine.parseAndRender(stripSchema(clSource), {
      section: {
        id,
        settings: {color_scheme: colorScheme, padding_top: 40, padding_bottom: 52, custom_liquid: '<p>Custom block</p>'},
      },
    });

  // C80d: approved C80a mapping on both section wrappers; a blank scheme falls back to base.
  for (const [scheme, surface] of SURFACES) {
    for (const render of [renderPage, renderCl]) {
      assert.match(
        await render('probe', scheme),
        new RegExp(`<div\\s+data-plt-surface="${surface}"`),  // C80kb: no color-*/gradient class
        `color_scheme "${scheme}" → ${surface}`,
      );
    }
  }

  const out = [];
  for (const [id, [title, scheme]] of Object.entries(RENDERS)) {
    const rendered = id.startsWith('cl_') ? await renderCl(id, scheme) : await renderPage(id, scheme);
    assert.match(rendered, new RegExp(`class="[^"]*section-${id}-padding`), `${id}: padding glue`);
    out.push(`<section class="pc-case" id="case-${id}"><p class="pc-title">${title}</p>${rendered}</section>`);
  }

  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <div data-plt-surface="muted" id="probe-muted">x</div>
    <div data-plt-surface="base" id="probe-base">x</div>
    <div data-plt-surface="inverse" id="probe-inverse">x</div>
  </div>
  <style>.pc-case { border-bottom: 1px dashed #bbb; } .pc-title { font: 600 13px system-ui; color: #555; margin: 4px 0; }</style>`;
  return `${DAWN_ROOT}${probes}\n${out.join('\n')}`;
};

export async function verify({root}) {
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      const pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      await page.goto(pathToFileURL(harnessOutPath(root, CASE)).href);
      await page.evaluate((css) => {
        const el = document.createElement('style');
        el.textContent = css;
        document.head.prepend(el);
      }, SCHEME_CSS);

      const style = (sel, props) =>
        page.evaluate(
          ({s, p}) => {
            const cs = getComputedStyle(document.querySelector(s));
            return Object.fromEntries(p.map((k) => [k, cs[k]]));
          },
          {s: sel, p: props},
        );

      // C80d: the DS surface wins over the Shopify scheme colours on both sections.
      const ground = ['backgroundColor', 'backgroundImage', 'color'];
      const wrapper = (id) => `#case-${id} > div[data-plt-surface]`;
      const muted = await style('#probe-muted', ground);
      const inverse = await style('#probe-inverse', ground);
      assert.deepEqual(await style(wrapper('page_muted'), ground), muted, `${width}: page scheme-1 on muted`);
      assert.deepEqual(await style(wrapper('cl_muted'), ground), muted, `${width}: custom-liquid scheme-1 on muted`);
      assert.deepEqual(await style(wrapper('page_inverse'), ground), inverse, `${width}: page scheme-4 on inverse`);
      assert.deepEqual(await style(wrapper('cl_inverse'), ground), inverse, `${width}: custom-liquid scheme-4 on inverse`);
      assert.notEqual(inverse.backgroundColor, inverse.color, 'inverse ink differs from its ground');

      // C80kb: no Shopify gradient is painted; the gradient scheme renders exactly the inverse surface.
      const gradient = await style(wrapper('page_gradient'), ground);
      assert.equal(gradient.backgroundImage, 'none', `${width}: C80kb, no Shopify gradient on the wrapper`);
      assert.deepEqual(gradient, inverse, `${width}: gradient scheme renders the inverse surface`);

      // C80kb: the wrappers carry no color-*/gradient class.
      for (const id of Object.keys(RENDERS)) {
        const cls = await page.evaluate((sel) => document.querySelector(sel).className, wrapper(id));
        assert.doesNotMatch(cls, /^color-|gradient/, `${width} ${id}: no color-*/gradient class (C80kb)`);
      }

      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2),
        `${width}: horizontal overflow`,
      );
      assert.deepEqual(pageErrors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
