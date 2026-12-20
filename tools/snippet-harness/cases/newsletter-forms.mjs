// C74 (WP-09): the remaining newsletter forms — sections/aa-newsletter.liquid,
// sections/aa-email-signup.liquid and sections/email-signup-banner.liquid — run on DS form
// controls (sr-only d-label, d-input, d-btn d-btn-primary, text-error / d-alert messages)
// inside the DS Newsletter card / banner box. The Dawn newsletter sheets are retired
// (RETIRED_ASSET_FILENAMES in scripts/check-no-legacy.mjs).
//
// Renders the three real sections (schema stripped) in default / error / success form states
// over several color schemes, with the scheme values of config/settings_data.json. Static checks:
// schemas keep color_scheme, the Shopify customer form contract, no Dawn field / newsletter
// markup in the output, and the three sheets are gone (assertRetiredAsset). Browser checks at
// 375 and 1440 px: field, submit button and messages legible on every surface, no horizontal
// overflow, no script errors.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';

const CASE = 'newsletter-forms';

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

const SECTIONS = ['aa-newsletter', 'aa-email-signup', 'email-signup-banner'];
const SCHEMES = ['', 'scheme-1', 'scheme-4'];
const FORMS = {
  default: {errors: null, 'posted_successfully?': false},
  error: {errors: {translated_fields: {email: 'email'}, messages: {email: 'is invalid'}}, 'posted_successfully?': false},
  success: {errors: null, 'posted_successfully?': true},
};
const STATES = ['default', 'error', 'success'];

// id -> [section, scheme, state]
const RENDERS = Object.fromEntries(
  SECTIONS.flatMap((section, s) =>
    SCHEMES.flatMap((scheme, i) => STATES.map((state, j) => [`c${s}-${i}-${j}`, [section, scheme, state]])),
  ),
);

export default async ({engine}) => {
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
        settings:
          name === 'email-signup-banner'
            ? {
                color_scheme: colorScheme,
                show_background_image: false,
                show_text_box: true,
                show_text_below: true,
                image: null,
                image_overlay_opacity: 0,
                image_height: 'medium',
                desktop_content_position: 'middle-center',
                desktop_content_alignment: 'center',
                mobile_content_alignment: 'center',
              }
            : {color_scheme: colorScheme, full_width: true, padding_top: 40, padding_bottom: 52},
        blocks: [
          {type: 'heading', settings: {heading: 'Subscribe to our emails', heading_size: 'h1'}},
          {type: 'paragraph', settings: {text: '<p>Be the first to know about new collections.</p>', text_style: 'body'}},
          {type: 'email_form', settings: {}},
        ],
      },
      settings: {animations_reveal_on_scroll: false},
      form: FORMS[state],
    });

  const DAWN_MARKUP = /field__|form__message|newsletter-form|(?<![\w-])newsletter__/;
  for (const name of SECTIONS) {
    for (const state of STATES) {
      const html = await render(name, 'probe', 'scheme-2', state);
      assert.doesNotMatch(html, DAWN_MARKUP, `${name} (${state}): no Dawn field / newsletter markup`);
    }

    // Shopify customer form contract.
    const withError = await render(name, 'probe', 'scheme-1', 'error');
    assert.match(withError, /name="contact\[tags\]" value="newsletter"/, `${name}: newsletter tag`);
    assert.match(withError, /id="NewsletterForm--probe"\s+type="email"\s+name="contact\[email\]"/, `${name}: email field`);
    assert.match(withError, /autocomplete="email"/, `${name}: autocomplete`);
    assert.match(withError, /aria-invalid="true"\s+aria-describedby="Newsletter-error--probe"/, `${name}: error wiring`);
    assert.match(withError, /name="commit"\s+id="Subscribe"/, `${name}: submit`);
    assert.match(withError, /class="[^"]*\bd-input\b/, `${name}: DS input`);
    assert.match(withError, /class="[^"]*\bd-btn d-btn-primary\b/, `${name}: DS submit button`);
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
    out.push(`<section class="nf-case" id="case-${id}"><p class="nf-title">${name} · ${scheme || '(blank)'} · ${state}</p>${rendered}</section>`);
  }

  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <div data-plt-surface="base" id="probe-base">x</div>
    <div data-plt-surface="muted" id="probe-muted">x</div>
    <div data-plt-surface="inverse" id="probe-inverse">x</div>
  </div>
  <style>.nf-case { border-bottom: 1px dashed #bbb; } .nf-title { font: 600 13px system-ui; color: #555; background: #fff; margin: 0; padding: 4px; }</style>`;
  return `${DAWN_ROOT}${probes}\n${out.join('\n')}`;
};

export async function verify({root}) {
  for (const sheet of ['component-newsletter.css', 'newsletter-section.css', 'section-email-signup-banner.css']) {
    assertRetiredAsset(root, sheet);
  }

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

      const contrast = (sel) =>
        page.evaluate((s) => {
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
            const [r, g, b] = c.map((v) => {
              const x = v / 255;
              return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const chain = [];
          for (let node = document.querySelector(s); node; node = node.parentElement) chain.unshift(node);
          const ground = chain.reduce((bg, node) => over(parse(getComputedStyle(node).backgroundColor), bg), [255, 255, 255]);
          const fg = over(parse(getComputedStyle(document.querySelector(s)).color), ground);
          const [hi, lo] = [lum(fg), lum(ground)].sort((a, b) => b - a);
          return (hi + 0.05) / (lo + 0.05);
        }, sel);

      for (const [id, [, , state]] of Object.entries(RENDERS)) {
        const label = `${width} ${id} ${state}`;
        const input = `#case-${id} input[type=email]`;
        const button = `#case-${id} #Subscribe`;
        const message = state === 'default' ? null : `#case-${id} [id^=Newsletter-${state === 'error' ? 'error' : 'success'}]`;
        for (const sel of [input, button, message]) {
          if (sel) assert.ok((await contrast(sel)) >= 4.5, `${label}: legible ${sel}`);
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
