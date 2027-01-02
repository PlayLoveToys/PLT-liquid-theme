// WP-09 (C72): sections/contact-form.liquid on DS form controls — d-label + d-input / d-textarea fields, a d-btn
// submit, d-alert success / error messages and a d-link to the invalid field, inside the DS narrow container; no
// section-contact-form.css and no Dawn field / form__message / contact__ / svg-wrapper / visually-hidden markup.
// C80b: color_scheme maps to a DS surface (_plt-surface), heading_size to the DS headline scale (U1), and the messages
// sit on a nested base surface. C80kb: the Shopify color-*/gradient classes are retired (EX-1).
//
// Renders the real section (schema stripped): default with a heading, a logged-in customer with prefilled values
// and no heading, a posted success and an email error. Static checks: schema unchanged; the Shopify contact form
// (id ContactForm); field names, ids, autocomplete, pattern and prefill; aria-required / aria-invalid /
// aria-describedby wiring; autofocus and role="alert" on the messages; labels tied to their fields and no
// placeholder-as-label. Browser checks at 375 and 1440 px with Dawn base.css in the legacy layer and Dawn's root
// scale (EX-4): DS input, textarea, button, alert and label styles; legibility; name and email stacked on mobile and
// side by side on desktop; fields fill the form column inside the narrow container; no horizontal overflow. Surfaces are
// checked with the Shopify scheme rules of layout/theme.liquid placed before theme.css, as in the storefront.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'contact-form';

const errors = (messages) =>
  Object.assign(Object.keys(messages), {
    messages,
    translated_fields: Object.fromEntries(Object.keys(messages).map((k) => [k, k])),
  });

const LEGACY =
  /class="[^"]*(?<![\w-])(?:contact|contact__[\w-]+|field[\w-]*|form__[\w-]+|form-status[\w-]*|text-area|svg-wrapper|visually-hidden|button|button--[\w-]+|link|title|title-wrapper[\w-]*|inline-richtext|h[0-6]|hxl|hxxl|caption-large|text-body|page-width[\w-]*|isolate|scroll-trigger|animate--[\w-]+)(?=[\s"])/;

// id → [title, settings, form fixture, extra context]
const RENDERS = {
  default: [
    'Default, heading h2 (page.contact)',
    {heading: "Questions or comments? Get in touch and we'll be happy to help.", heading_size: 'h2'},
    {'posted_successfully?': false, errors: null},
    {},
  ],
  customer: [
    'Logged-in customer, no heading',
    {heading: '', heading_size: 'h1'},
    {'posted_successfully?': false, errors: null},
    {customer: {name: 'Ana Ruiz', email: 'ana@example.com', phone: '555-0100'}},
  ],
  success: ['Posted successfully', {heading: 'Contact us', heading_size: 'h2'}, {'posted_successfully?': true, errors: null}, {}],
  errors: [
    'Email error with posted values',
    {heading: 'Contact us', heading_size: 'h2'},
    {
      'posted_successfully?': false,
      name: 'Ana',
      email: 'ana@example',
      phone: '555',
      body: 'Hello & <welcome>',
      errors: errors({email: 'is invalid'}),
    },
    {},
  ],
  inverse: [
    'Email error on scheme-4 (inverse surface)',
    {heading: 'Contact us', heading_size: 'h1', color_scheme: 'scheme-4'},
    {'posted_successfully?': false, errors: errors({email: 'is invalid'})},
    {},
  ],
  gradient: [
    'Success on a Shopify gradient scheme (inverse surface)',
    {heading: 'Contact us', heading_size: 'h1', color_scheme: 'scheme-017ef066-9f36-43bb-9764-26433e015017'},
    {'posted_successfully?': true, errors: null},
    {},
  ],
};

const HEADLINES = {h2: 'theme-headline-sm', h1: 'theme-headline-lg', h0: 'theme-headline-xl', hxl: 'theme-headline-2xl', hxxl: 'theme-headline-3xl'};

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

// layout/theme.liquid: Dawn root scale and the EX-4 readability floors on the rem tokens (as in customer-forms).
const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --font-scale-widescreen: 1.2; --font-scale-fullhd: 1.3; }
  html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%)); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%)); } }
  @media screen and (min-width: 1024px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%)); } }
  @media screen and (min-width: 1216px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-widescreen) * 62.5%)); } }
  @media screen and (min-width: 1408px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-fullhd) * 62.5%)); } }
  :root {
    --text-xs: max(12px, 0.75rem); --text-sm: max(14px, 0.875rem); --text-base: max(16px, 1rem); --text-lg: max(18px, 1.125rem);
    --plt-text-body: max(16px, clamp(1.0625rem, calc(1.0417rem + 0.1042vw), 1.125rem));
    --plt-text-subtitle: max(18px, clamp(1.15rem, calc(1.0833rem + 0.3333vw), 1.35rem));
    --plt-text-title: max(22px, clamp(1.375rem, calc(1.25rem + 0.625vw), 1.75rem));
    --plt-text-heading: max(20px, clamp(1.25rem, calc(1.0833rem + 0.8333vw), 1.75rem));
    --plt-text-display: max(36px, clamp(2.25rem, calc(1.8333rem + 2.0833vw), 3.5rem));
  }
</style>`;

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const schemaOf = (source) => JSON.parse(source.match(/\{% schema %\}([\s\S]*)\{% endschema %\}/)[1]);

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

  const source = read('sections/contact-form.liquid');

  // Schema unchanged: saved settings in page.contact / page.collabs keep working.
  const schema = schemaOf(source);
  assert.deepEqual(
    schema.settings.filter((x) => x.id).map((x) => x.id),
    ['heading', 'heading_size', 'color_scheme', 'padding_top', 'padding_bottom'],
    'contact-form schema',
  );
  assert.deepEqual(
    schema.settings.find((x) => x.id === 'heading_size').options.map((o) => o.value),
    ['h2', 'h1', 'h0', 'hxl', 'hxxl'],
    'heading sizes (DS headline scale, U1)',
  );
  assert.doesNotMatch(source, /section-contact-form\.css|stylesheet_tag|<style\b/, 'Dawn contact sheet or inline <style>');
  // R3: the Dawn sheet is retired from the theme, not merely unused by this section.
  assertRetiredAsset(process.cwd(), 'section-contact-form.css');
  assert.doesNotMatch(source, /icon-(?:error|success)\.svg|inline_asset_content/, 'Dawn status icons');
  assert.match(source, /\{%- form 'contact', id: 'ContactForm', class: 'flex flex-col gap-4' -%\}/, 'Shopify contact form');
  assert.match(
    source,
    /<div class="plt-container plt-container--narrow plt-section-stack section-\{\{ section\.id \}\}-padding">/,
    'DS narrow container',
  );

  const out = [];
  const html = {};
  for (const [id, [title, settings, form, ctx]] of Object.entries(RENDERS)) {
    const liquid = source.replace(/\{% schema %\}[\s\S]*/, '');
    const rendered = await engine.parseAndRender(liquid, {
      section: {id, settings: {color_scheme: 'scheme-1', padding_top: 36, padding_bottom: 36, ...settings}},
      form,
      ...ctx,
    });
    html[id] = rendered;
    assert.doesNotMatch(rendered, LEGACY, `${id}: Dawn contact / field / form message class`);
    assert.match(rendered, /<form id="ContactForm" class="flex flex-col gap-4"/, `${id}: form id and class`);
    const fields = [...rendered.matchAll(/<(?:input|textarea)\b[^>]*>/g)].map((m) => m[0]).filter((i) => !/type="hidden"/.test(i));
    assert.equal(fields.length, 4, `${id}: four fields`);
    for (const field of fields) {
      assert.match(field, /class="d-(?:input|textarea) box-border w-full text-base"/, `${id}: DS control on ${field}`);
      assert.doesNotMatch(field, /placeholder=/, `${id}: visible label, no placeholder-as-label`);
      const fieldId = field.match(/id="([^"]+)"/)[1];
      assert.match(rendered, new RegExp(`<label class="d-label" for="${fieldId}">`), `${id}: label for ${fieldId}`);
    }
    assert.equal((rendered.match(/<button type="submit" class="d-btn d-btn-primary theme-label-bold self-start">/g) ?? []).length, 1, `${id}: DS submit`);
    out.push(`<section class="cf-case" id="case-${id}"><p class="cf-title">${title}</p>${rendered}</section>`);
  }
  const flat = (id) => html[id].replace(/\s+/g, ' ');

  // C80b: section surface from the approved C80a mapping; blank (page.collabs) falls back to base.
  const bare = source.replace(/\{% schema %\}[\s\S]*/, '');
  const renderWith = (settings) =>
    engine.parseAndRender(bare, {section: {id: 'probe', settings: {heading: 'Contact us', ...settings}}, form: {'posted_successfully?': false, errors: null}});
  for (const [scheme, surface] of [['scheme-1', 'muted'], ['scheme-2', 'base'], ['', 'base'], ['scheme-4', 'inverse']]) {
    const html = await renderWith({color_scheme: scheme});
    // C80kb: the wrapper carries no class attribute at all, only the DS surface.
    assert.match(html, new RegExp(`<div\\s+data-plt-surface="${surface}"`), `color_scheme "${scheme}" → ${surface}`);
  }
  for (const [size, cls] of Object.entries(HEADLINES)) {
    assert.match(await renderWith({heading_size: size}), new RegExp(`<h2 class="${cls} m-0">\\s*Contact us`), `heading_size ${size} → ${cls}`);
  }
  for (const id of ['success', 'errors']) {
    assert.match(html[id], /<div class="rounded-box" data-plt-surface="base">\s*<div class="d-alert /, `${id}: message on a nested base surface`);
  }

  let h = flat('default');
  assert.match(h, /<h2 class="theme-headline-sm m-0"> Questions or comments\?/, 'heading with heading_size');
  assert.match(h, /<input class="d-input box-border w-full text-base" autocomplete="name" type="text" id="ContactForm-name" name="contact\[Name\]" value="" >/);
  assert.match(
    h,
    /<input autocomplete="email" type="email" id="ContactForm-email" class="d-input box-border w-full text-base" name="contact\[email\]" spellcheck="false" autocapitalize="off" value="" aria-required="true" >/,
  );
  assert.match(h, /<label class="d-label" for="ContactForm-email">Email <span aria-hidden="true">\*<\/span><\/label >/);
  assert.match(
    h,
    /<input type="tel" id="ContactForm-phone" class="d-input box-border w-full text-base" autocomplete="tel" name="contact\[Phone number\]" pattern="\[0-9\\-\]\*" value="" >/,
  );
  assert.match(h, /<textarea rows="10" id="ContactForm-body" class="d-textarea box-border w-full text-base" name="contact\[Comment\]" ><\/textarea>/);
  assert.doesNotMatch(h, /d-alert|aria-invalid/, 'no message without a post');

  h = flat('customer');
  assert.match(h, /<h2 class="sr-only">Contact form<\/h2>/, 'hidden heading fallback');
  assert.match(h, /id="ContactForm-name" name="contact\[Name\]" value="Ana Ruiz"/, 'customer name prefill');
  assert.match(h, /name="contact\[email\]" spellcheck="false" autocapitalize="off" value="ana@example\.com"/, 'customer email prefill');
  assert.match(h, /pattern="\[0-9\\-\]\*" value="555-0100"/, 'customer phone prefill');

  h = flat('success');
  assert.match(
    h,
    /<div class="d-alert d-alert-success d-alert-soft text-sm"> <h2 class="text-sm font-bold m-0" tabindex="-1" autofocus> Thanks for contacting us\./,
    'success message',
  );
  assert.doesNotMatch(h, /d-alert-error|aria-invalid/);

  h = flat('errors');
  assert.match(
    h,
    /<div class="d-alert d-alert-error d-alert-soft text-sm"> <div> <h2 class="text-sm font-bold m-0" role="alert" tabindex="-1" autofocus> Please adjust the following: <\/h2> <ul class="list-disc pl-5 m-0 mt-2" role="list"> <li> <a href="#ContactForm-email" class="d-link"> Email is invalid <\/a>/,
    'error summary',
  );
  assert.match(h, /value="ana@example" aria-required="true" aria-invalid="true" aria-describedby="ContactForm-email-error" >/, 'email error wiring');
  assert.match(h, /<p id="ContactForm-email-error" class="text-error text-sm m-0"> <span class="sr-only">Error <\/span>Email is invalid<\/p>/);
  assert.match(h, /id="ContactForm-name" name="contact\[Name\]" value="Ana"/, 'posted name');
  assert.match(h, /pattern="\[0-9\\-\]\*" value="555"/, 'posted phone');
  assert.match(h, /name="contact\[Comment\]" >Hello & <welcome><\/textarea>/, 'posted body (Shopify escapes form.body)');
  assert.doesNotMatch(h, /d-alert-success/);

  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <input id="probe-input" class="d-input">
    <textarea id="probe-textarea" class="d-textarea"></textarea>
    <button id="probe-btn" class="d-btn d-btn-primary theme-label-bold">x</button>
    <div id="probe-alert" class="d-alert d-alert-error d-alert-soft">x</div>
    <div id="probe-success" class="d-alert d-alert-success d-alert-soft">x</div>
    <div data-plt-surface="muted" id="probe-muted"><label id="probe-label" class="d-label">x</label></div>
    <div data-plt-surface="base" id="probe-base">x</div>
    <div data-plt-surface="inverse" id="probe-inverse">x</div>
    <span id="probe-error" style="color:var(--color-error)">x</span>
  </div>
  <style>.cf-case { border-bottom: 1px dashed #bbb; } .cf-title { font: 600 13px system-ui; color: #555; margin: 4px 0; }</style>`;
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

      // DS controls match unstyled-context probes (no Dawn field styles leaking in).
      const input = ['borderTopWidth', 'borderTopColor', 'borderTopLeftRadius', 'backgroundColor', 'height'];
      const probeInput = await style('#probe-input', input);
      for (const sel of ['#case-default #ContactForm-name', '#case-default #ContactForm-email', '#case-default #ContactForm-phone']) {
        assert.deepEqual(await style(sel, input), probeInput, `${width}: DS input ${sel}`);
      }
      const textarea = ['borderTopWidth', 'borderTopColor', 'borderTopLeftRadius', 'backgroundColor'];
      assert.deepEqual(await style('#case-default #ContactForm-body', textarea), await style('#probe-textarea', textarea), `${width}: DS textarea`);
      const button = ['backgroundColor', 'color', 'borderTopLeftRadius', 'fontFamily', 'fontWeight', 'height'];
      assert.deepEqual(await style('#case-default button[type="submit"]', button), await style('#probe-btn', button), `${width}: DS primary button`);
      const alert = ['backgroundColor', 'color'];
      const probeAlert = await style('#probe-alert', alert);
      assert.deepEqual(await style('#case-errors .d-alert-error', alert), probeAlert, `${width}: DS error alert`);
      assert.deepEqual(await style('#case-success .d-alert-success', alert), await style('#probe-success', alert), `${width}: DS success alert`);
      assert.notEqual(probeAlert.backgroundColor, 'rgba(0, 0, 0, 0)', 'error alert painted');
      assert.deepEqual(await style('#case-default label[for="ContactForm-name"]', ['color', 'fontWeight']), await style('#probe-label', ['color', 'fontWeight']), `${width}: DS label`);
      assert.deepEqual(await style('#case-errors #ContactForm-email-error', ['color']), await style('#probe-error', ['color']), `${width}: field error colour`);

      // C80b/C80kb: the DS surface wins over the Shopify scheme colours; the wrapper paints no Shopify gradient.
      const ground = ['backgroundColor', 'backgroundImage', 'color'];
      const surface = (id) => `#case-${id} > div[data-plt-surface]`;
      const inverse = await style('#probe-inverse', ground);
      assert.deepEqual(await style(surface('default'), ground), await style('#probe-muted', ground), `${width}: scheme-1 on muted`);
      assert.deepEqual(await style(surface('inverse'), ground), inverse, `${width}: scheme-4 on inverse`);
      assert.notEqual(inverse.backgroundColor, inverse.color, 'inverse ink differs from its ground');
      const gradient = await style(surface('gradient'), ground);
      assert.equal(gradient.backgroundImage, 'none', `${width}: C80kb, no Shopify gradient on the wrapper`);
      assert.deepEqual(gradient, inverse, `${width}: gradient scheme renders exactly the inverse surface`);
      assert.equal((await style('#case-inverse .plt-container > h2', ['color'])).color, inverse.color, `${width}: heading ink on inverse`);
      const base = await style('#probe-base', ['backgroundColor', 'color']);
      for (const sel of ['#case-inverse .rounded-box', '#case-gradient .rounded-box']) {
        assert.deepEqual(await style(sel, ['backgroundColor', 'color']), base, `${width}: ${sel} back on base`);
      }
      assert.deepEqual(await style('#case-inverse .d-alert-error', alert), probeAlert, `${width}: error alert unchanged on inverse`);

      // Legibility under Dawn's root scale (EX-4): text-base ≥ 16 px in fields (no iOS zoom), ≥ 14 px elsewhere.
      const px = async (sel) => Number.parseFloat((await style(sel, ['fontSize'])).fontSize);
      for (const sel of ['#case-default #ContactForm-name', '#case-default #ContactForm-email', '#case-default #ContactForm-phone', '#case-default #ContactForm-body']) {
        assert((await px(sel)) >= 16, `${width}: ${sel} text ≥ 16 px`);
      }
      for (const sel of [
        '#case-errors #ContactForm-email-error',
        '#case-errors .d-alert h2',
        '#case-errors .d-alert li',
        '#case-success .d-alert h2',
        '#case-default button[type="submit"]',
        '#case-default label[for="ContactForm-name"]',
      ]) {
        assert((await px(sel)) >= 14, `${width}: ${sel} text ≥ 14 px`);
      }

      const geometry = await page.evaluate(() =>
        [...document.querySelectorAll('.cf-case')].map((c) => {
          const box = (el) => el.getBoundingClientRect();
          const form = c.querySelector('form');
          return {
            id: c.id,
            container: box(c.querySelector('.plt-container')).width,
            form: box(form).width,
            name: box(c.querySelector('#ContactForm-name')),
            email: box(c.querySelector('#ContactForm-email')),
            phone: box(c.querySelector('#ContactForm-phone')).width,
            body: box(c.querySelector('#ContactForm-body')),
            button: box(c.querySelector('button[type="submit"]')),
            labelGap: box(c.querySelector('#ContactForm-phone')).top - box(c.querySelector('label[for="ContactForm-phone"]')).bottom,
          };
        }),
      );
      for (const g of geometry) {
        assert(g.container <= Math.min(width, 48 * 16) + 1, `${width} ${g.id}: narrow container ${g.container}`);
        assert(g.container < width, `${width} ${g.id}: page gutter`);
        assert(Math.abs(g.phone - g.form) < 1, `${width} ${g.id}: phone fills the form column`);
        assert(Math.abs(g.body.width - g.form) < 1, `${width} ${g.id}: comment fills the form column`);
        assert(g.body.height > g.name.height * 3, `${width} ${g.id}: comment keeps its 10 rows`);
        assert(g.labelGap >= 0, `${width} ${g.id}: label above its field`);
        assert(g.button.width < g.form, `${width} ${g.id}: submit keeps its own width`);
        if (width >= 768) {
          assert(Math.abs(g.name.top - g.email.top) < 1, `${width} ${g.id}: name and email side by side`);
          assert(g.name.right <= g.email.left, `${width} ${g.id}: name before email`);
          assert(Math.abs(g.name.width - g.email.width) < 1, `${width} ${g.id}: equal columns`);
        } else {
          assert(g.email.top >= g.name.bottom, `${width} ${g.id}: name and email stacked`);
          assert(Math.abs(g.name.width - g.form) < 1, `${width} ${g.id}: name fills the form column`);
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
