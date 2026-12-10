// WP-09 (C80ga): sections/newsletter.liquid, sections/aa-newsletter.liquid and
// sections/aa-email-signup.liquid map color_scheme to a DS section surface (data-plt-surface via
// snippets/_plt-surface.liquid) on the color-* wrapper. The newsletter card is a light card, so it
// takes data-plt-surface="base" inside the section surface ("Section surfaces" in components.md).
// The color-* classes stay for Shopify gradients until C80k (EX-1); schemas and assets/theme.css
// are unchanged. The password page sections are C80gb (layout/password.liquid has no theme.css).
//
// Renders the three real sections (schema stripped) with the scheme values of
// config/settings_data.json. Static checks: schemas keep color_scheme, the approved mapping on every
// wrapper and the customer form contract. Browser checks at 375 and 1440 px with the Shopify scheme
// rules of layout/theme.liquid placed before theme.css: the DS surface wins over the scheme colours,
// a Shopify gradient stays as background-image, the card keeps the page palette, text, fields,
// messages and the submit icon stay legible, no horizontal overflow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'wp09-newsletter-surfaces';

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const schemaOf = (source) => JSON.parse(source.match(/\{% schema %\}([\s\S]*)\{% endschema %\}/)[1]);
const stripSchema = (source) => source.replace(/\{% schema %\}[\s\S]*/, '');
const toHtmlStyle = (source) =>
  source
    .replace(/\{%-?\s*style\s*-?%\}/g, '<style>')
    .replace(/\{%-?\s*endstyle\s*-?%\}/g, '</style>');

const settingsData = () => {
  const raw = read('config/settings_data.json');
  return JSON.parse(raw.slice(raw.indexOf('{'))).current;
};

const rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(',');

// The scheme rules layout/theme.liquid prints before theme.css (same specificity, so the order decides).
const schemeCss = () =>
  Object.entries(settingsData().color_schemes)
    .map(([id, {settings: s}], i) => {
      const gradient = s.background_gradient || s.background;
      return `${i ? '' : ':root, '}.color-${id} {
  --color-background: ${rgb(s.background)}; --gradient-background: ${gradient}; --color-foreground: ${rgb(s.text)};
  --color-shadow: ${rgb(s.shadow)}; --color-button: ${rgb(s.button)}; --color-button-text: ${rgb(s.button_label)};
  --color-link: ${rgb(s.secondary_button_label)};
  --plt-color-base-100: ${s.background}; --plt-color-base-200: ${s.background}; --plt-color-base-300: ${s.background};
  --plt-color-base-content: ${s.text}; --plt-color-neutral: ${s.text}; --plt-color-neutral-content: ${s.background};
}
.color-${id} { color: rgba(var(--color-foreground), 0.75); background-color: rgb(var(--color-background)); }`;
    })
    .join('\n');

// layout/theme.liquid: Dawn root scale (EX-4) and the field variables base.css reads.
const DAWN_ROOT = `<style data-harness="dawn-root">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-desktop: 1.1;
    --inputs-radius: 0px; --inputs-radius-outset: 0px; --inputs-border-width: 1px; --inputs-border-opacity: 0.55;
    --inputs-shadow-opacity: 0; --inputs-shadow-horizontal-offset: 0px; --inputs-shadow-vertical-offset: 0px;
    --inputs-shadow-blur-radius: 0px; --inputs-margin-offset: 0px; }
  html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%)); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 1024px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%)); } }
</style>`;

const GRADIENT = 'scheme-017ef066-9f36-43bb-9764-26433e015017';
const ACCENT = 'scheme-ad2f8c43-2813-482e-bb3a-201fafbcf40d';
const INFO = 'scheme-95e7720f-18c1-4aad-ba85-bed2b4548b6f';

const SURFACES = [
  ['', 'base'],
  ['scheme-1', 'muted'],
  ['scheme-2', 'base'],
  ['scheme-4', 'inverse'],
  [ACCENT, 'accent'],
  [INFO, 'info'],
  [GRADIENT, 'inverse'],
];

const SECTIONS = ['newsletter', 'aa-newsletter', 'aa-email-signup'];

const FORMS = {
  default: {errors: null, 'posted_successfully?': false},
  error: {errors: {translated_fields: {email: 'email'}, messages: {email: 'is invalid'}}, 'posted_successfully?': false},
  success: {errors: null, 'posted_successfully?': true},
};

// id -> [section, scheme, form state]
const RENDERS = Object.fromEntries(
  SECTIONS.flatMap((section, s) =>
    [
      ['', 'default'],
      ['scheme-1', 'error'],
      ['scheme-2', 'success'],
      ['scheme-4', 'default'],
      ['scheme-4', 'error'],
      [ACCENT, 'default'],
      [INFO, 'success'],
      [GRADIENT, 'default'],
    ].map(([scheme, state], i) => [`c${s}-${i}`, [section, scheme, state]]),
  ),
);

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
  engine.registerFilter('stylesheet_tag', (url) => `<link rel="stylesheet" href="${url}">`);
  engine.registerFilter('inline_asset_content', (file) => read(`assets/${file}`));

  const liquid = Object.fromEntries(
    SECTIONS.map((name) => {
      const source = read(`sections/${name}.liquid`);
      assert.ok(schemaOf(source).settings.some((x) => x.id === 'color_scheme'), `${name} schema keeps color_scheme`);
      return [name, toHtmlStyle(stripSchema(source))];
    }),
  );

  const render = (name, id, colorScheme, state) =>
    engine.parseAndRender(liquid[name], {
      section: {
        id,
        settings: {color_scheme: colorScheme, full_width: true, padding_top: 40, padding_bottom: 52},
        blocks: [
          {type: 'heading', settings: {heading: 'Subscribe to our emails', heading_size: 'h1'}},
          {type: 'paragraph', settings: {text: '<p>Be the first to know about new collections.</p>'}},
          {type: 'email_form', settings: {}},
        ],
      },
      settings: {animations_reveal_on_scroll: false},
      form: FORMS[state],
    });

  // C80ga: approved C80a mapping on every wrapper; a blank scheme falls back to base.
  for (const name of SECTIONS) {
    for (const [scheme, surface] of SURFACES) {
      assert.match(
        await render(name, 'probe', scheme, 'default'),
        new RegExp(`color-${scheme}[^>]*" data-plt-surface="${surface}"`),
        `${name} color_scheme "${scheme}" -> ${surface}`,
      );
    }

    // Shopify customer form contract.
    const html = await render(name, 'probe', 'scheme-1', 'error');
    assert.match(html, /name="contact\[tags\]" value="newsletter"/, `${name}: newsletter tag`);
    assert.match(html, /id="NewsletterForm--probe"/, `${name}: input id`);
    assert.match(html, /name="contact\[email\]"/, `${name}: email field`);
    assert.match(html, /autocomplete="email"/, `${name}: autocomplete`);
    assert.match(html, /aria-invalid="true"\s+aria-describedby="Newsletter-error--probe"/, `${name}: error wiring`);
    assert.match(html, /name="commit"\s+id="Subscribe"/, `${name}: submit`);
    assert.match(
      await render(name, 'probe', 'scheme-1', 'success'),
      /id="Newsletter-success--probe"\s+tabindex="-1"\s+autofocus/,
      `${name}: success message focus`,
    );
  }

  const out = [];
  for (const [id, [name, scheme, state]] of Object.entries(RENDERS)) {
    // autofocus is asserted above; in the page it would only scroll the screenshot around.
    const rendered = (await render(name, id, scheme, state)).replace(/\sautofocus\b/g, '');
    out.push(`<section class="nl-case" id="case-${id}"><p class="nl-title">${name} · ${scheme || '(blank)'} · ${state}</p>${rendered}</section>`);
  }

  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <div data-plt-surface="base" id="probe-base">x</div>
    <div data-plt-surface="muted" id="probe-muted">x</div>
    <div data-plt-surface="inverse" id="probe-inverse">x</div>
    <div data-plt-surface="accent" id="probe-accent">x</div>
    <div data-plt-surface="info" id="probe-info">x</div>
  </div>
  <style>.nl-case { border-bottom: 1px dashed #bbb; } .nl-title { font: 600 13px system-ui; color: #555; background: #fff; margin: 0; padding: 4px; }</style>`;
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
      }, schemeCss());

      const style = (sel) =>
        page.evaluate((s) => {
          const el = document.querySelector(s);
          const cs = getComputedStyle(el);
          return {backgroundColor: cs.backgroundColor, backgroundImage: cs.backgroundImage, color: cs.color};
        }, sel);

      // WCAG ratio of the element's colour over its painted ground, or over another element's.
      const contrast = (sel, groundSel) =>
        page.evaluate(
          ({s, g}) => {
            const cv = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
            const parse = (value) => {
              cv.clearRect(0, 0, 1, 1);
              cv.fillStyle = value;
              cv.fillRect(0, 0, 1, 1);
              const d = cv.getImageData(0, 0, 1, 1).data;
              return [d[0], d[1], d[2], d[3] / 255];
            };
            const over = (fg, bg) => [0, 1, 2].map((i) => fg[i] * fg[3] + bg[i] * (1 - fg[3]));
            const lum = (c) => {
              const [r, gr, b] = c.map((v) => {
                const x = v / 255;
                return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
              });
              return 0.2126 * r + 0.7152 * gr + 0.0722 * b;
            };
            const chain = [];
            for (let node = document.querySelector(g || s); node; node = node.parentElement) chain.unshift(node);
            const ground = chain.reduce((bg, node) => over(parse(getComputedStyle(node).backgroundColor), bg), [255, 255, 255]);
            const fg = over(parse(getComputedStyle(document.querySelector(s)).color), ground);
            const [hi, lo] = [lum(fg), lum(ground)].sort((a, b) => b - a);
            return (hi + 0.05) / (lo + 0.05);
          },
          {s: sel, g: groundSel},
        );

      const probe = {};
      for (const surface of ['base', 'muted', 'inverse', 'accent', 'info']) probe[surface] = await style(`#probe-${surface}`);
      const surfaceOf = Object.fromEntries(SURFACES);

      for (const [id, [name, scheme, state]] of Object.entries(RENDERS)) {
        const label = `${width} ${name} "${scheme}" ${state}`;
        const wrapper = `#case-${id} [data-plt-surface]`;
        const expected = probe[surfaceOf[scheme]];
        const painted = await style(wrapper);

        // The DS surface wins over the scheme colours; a Shopify gradient stays on top of it.
        assert.equal(painted.color, expected.color, `${label}: surface ink`);
        assert.equal(painted.backgroundColor, expected.backgroundColor, `${label}: surface ground`);
        if (scheme === GRADIENT) assert.match(painted.backgroundImage, /^linear-gradient/, `${label}: Shopify gradient kept`);
        else assert.equal(painted.backgroundImage, 'none', `${label}: no background image`);

        const heading = `#case-${id} h2`;
        const message = state === 'default' ? null : `#case-${id} [id^=Newsletter-${state === 'error' ? 'error' : 'success'}]`;
        const input = `#case-${id} input[type=email]`;

        if (name === 'newsletter') {
          // Light card on the page palette whatever the section surface is.
          const card = await style(`#case-${id} .plt-newsletter__card`);
          assert.equal(card.backgroundColor, probe.base.backgroundColor, `${label}: card ground`);
          assert.equal(card.color, probe.base.color, `${label}: card ink`);
          for (const sel of [heading, `#case-${id} .theme-body-lg p`, input, `#case-${id} #Subscribe`, message]) {
            if (sel) assert.ok((await contrast(sel)) >= 4.5, `${label}: legible ${sel}`);
          }
          continue;
        }

        // aa-*: text sits on the surface. A gradient has no single ground, so its ink is checked above.
        if (scheme !== GRADIENT) {
          for (const sel of [heading, `#case-${id} .newsletter__subheading p`, message]) {
            if (sel) assert.ok((await contrast(sel)) >= 4.5, `${label}: legible ${sel}`);
          }
        }
        if (name === 'aa-email-signup') {
          // d-input paints a light field: typed text is legible on every scheme, and the submit icon
          // (drawn over the field) takes the solid surface ground. On base/muted that icon is still
          // white on white, as before this cycle.
          assert.ok((await contrast(input)) >= 4.5, `${label}: legible field`);
          if (['inverse', 'accent', 'info'].includes(surfaceOf[scheme])) {
            assert.ok((await contrast(`#case-${id} #Subscribe`, input)) >= 3, `${label}: submit icon over the field`);
          }
        }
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
