// WP-06 (C80i): snippets/section.liquid, the wrapper of the `_blocks` and `custom_section`
// sections, maps color_scheme to a DS section surface (data-plt-surface via
// snippets/_plt-surface.liquid). The wrapper already has a style attribute, so the snippet is
// asked for the attribute only and the Shopify gradient goes into that same style. The color-*
// class stays until C80k (EX-1); schemas and assets/theme.css are unchanged.
//
// Renders the real snippet with every mapped scheme, a blank value and an object-like value
// (Shopify returns a color_scheme object, not a string). Static checks: one style attribute,
// section height kept, both sections still render the snippet and default to scheme-1.
// Browser checks at 375 and 1440 px with the Shopify scheme rules of layout/theme.liquid placed
// before theme.css: the DS surface wins over the scheme colours, a Shopify gradient stays as
// background-image with the inverse ink, no horizontal overflow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'wp06-section-surfaces';

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const schemaOf = (source) => JSON.parse(source.match(/\{% schema %\}([\s\S]*)\{% endschema %\}/)[1]);

const GRADIENT_SCHEME = 'scheme-017ef066-9f36-43bb-9764-26433e015017';

// The scheme rules layout/theme.liquid prints before theme.css (same specificity, so the order decides).
const SCHEME_CSS = [
  ['scheme-1', '244,244,244', '#f4f4f4', '0,0,0'],
  ['scheme-4', '28,34,40', '#1c2228', '255,255,255'],
  [GRADIENT_SCHEME, '244,244,244', 'linear-gradient(209deg, rgb(35, 31, 32) 23%, rgb(8, 63, 75) 79%)', '255,255,255'],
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

const SURFACES = [
  ['scheme-1', 'muted'],
  ['scheme-3', 'muted'],
  ['scheme-2', 'base'],
  ['', 'base'],
  ['scheme-4', 'inverse'],
  [GRADIENT_SCHEME, 'inverse'],
  ['scheme-ad2f8c43-2813-482e-bb3a-201fafbcf40d', 'accent'],
  ['scheme-95e7720f-18c1-4aad-ba85-bed2b4548b6f', 'info'],
];

// id -> [title, scheme]
const RENDERS = {
  muted: ['Section, scheme-1 (muted)', 'scheme-1'],
  base: ['Section, scheme-2 (base)', 'scheme-2'],
  inverse: ['Section, scheme-4 (inverse)', 'scheme-4'],
  gradient: ['Section, Shopify gradient scheme (inverse)', GRADIENT_SCHEME],
};

const PROPS = ['backgroundColor', 'backgroundImage', 'color'];

export default async ({engine}) => {
  engine.registerFilter('escape', (s) => String(s ?? ''));

  const render = (colorScheme, extra = {}) =>
    engine.parseAndRender("{% render 'section', section_object: section_object, children: children %}", {
      section_object: {
        settings: {
          color_scheme: colorScheme,
          section_width: 'page-width',
          section_height: '',
          background_media: 'none',
          border: 'none',
          border_width: 1,
          border_opacity: 100,
          border_radius: 0,
          content_direction: 'column',
          gap: 12,
          ...extra,
        },
      },
      children: '<p class="probe-text">Section content</p>',
      request: {visual_preview_mode: false},
    });
  const wrapperTag = (html) => html.match(/<div\s+class="page-width section [\s\S]*?>/)[0];

  // C80i: the approved C80a mapping on the wrapper; a blank value falls back to base.
  for (const [scheme, surface] of SURFACES) {
    const tag = wrapperTag(await render(scheme));
    assert.match(tag, new RegExp(`color-${scheme}"\\s+data-plt-surface="${surface}"`), `color_scheme "${scheme}" -> ${surface}`);
    assert.equal(tag.match(/\sstyle="/g).length, 1, `"${scheme}": one style attribute`);
    assert.match(tag, /style="\s*background-image: var\(--gradient-background\);/, `"${scheme}": gradient in style`);
  }

  // Shopify returns a color_scheme object whose string form is the id.
  assert.match(
    wrapperTag(await render({toString: () => 'scheme-4'})),
    /color-scheme-4"\s+data-plt-surface="inverse"/,
    'color_scheme object maps by its id',
  );

  // The existing style declarations survive next to the gradient.
  const tall = wrapperTag(await render('scheme-1', {section_height: 'custom', section_height_custom: 60}));
  assert.match(tall, /--section-min-height: 60svh;/, 'custom section height kept');
  assert.equal(tall.match(/\sstyle="/g).length, 1, 'custom height: one style attribute');

  // Both sections still render through the snippet; their default scheme is a mapped one.
  for (const file of ['sections/_blocks.liquid', 'sections/custom_section.liquid']) {
    const source = read(file);
    assert.match(source, /\{% render 'section', section_object: section, children: children %\}/, `${file} renders section`);
    assert.equal(schemaOf(source).settings.find((x) => x.id === 'color_scheme').default, 'scheme-1', `${file} default scheme`);
  }

  const out = [];
  for (const [id, [title, scheme]] of Object.entries(RENDERS)) {
    out.push(`<section class="pc-case" id="case-${id}"><p class="pc-title">${title}</p>${await render(scheme)}</section>`);
  }

  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <div data-plt-surface="muted" id="probe-muted">x</div>
    <div data-plt-surface="base" id="probe-base">x</div>
    <div data-plt-surface="inverse" id="probe-inverse">x</div>
  </div>
  <style>.pc-case { border-bottom: 1px dashed #bbb; } .pc-title { font: 600 13px system-ui; color: #555; margin: 4px 0; }</style>`;
  return `${probes}\n${out.join('\n')}`;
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

      const style = (sel, props = PROPS) =>
        page.evaluate(
          ({s, p}) => {
            const cs = getComputedStyle(document.querySelector(s));
            return Object.fromEntries(p.map((k) => [k, cs[k]]));
          },
          {s: sel, p: props},
        );

      const wrapper = (id) => `#case-${id} div.section[data-plt-surface]`;
      const muted = await style('#probe-muted');
      const base = await style('#probe-base');
      const inverse = await style('#probe-inverse');
      assert.deepEqual(await style(wrapper('muted')), muted, `${width}: scheme-1 on muted`);
      assert.deepEqual(await style(wrapper('base')), base, `${width}: scheme-2 on base`);
      assert.deepEqual(await style(wrapper('inverse')), inverse, `${width}: scheme-4 on inverse`);

      // The merchant content takes the surface ink.
      assert.equal((await style(`#case-inverse .probe-text`, ['color'])).color, inverse.color, `${width}: content ink`);

      // A Shopify gradient stays as background-image on top of its surface, with the inverse ink.
      const gradient = await style(wrapper('gradient'));
      assert.match(gradient.backgroundImage, /^linear-gradient/, `${width}: Shopify gradient kept`);
      assert.equal(gradient.color, inverse.color, `${width}: gradient text uses the inverse ink`);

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
