// WP-09 (C70): the classic customer account forms on DS form controls — sections/main-login.liquid (login + password
// recovery), main-register.liquid, main-reset-password.liquid and main-activate-account.liquid. SectionHeader anatomy
// (h1 theme-headline-lg), d-label + d-input fields, d-btn actions, d-alert messages and d-link links inside the DS
// narrow container; no customer.css and no Dawn field / form__message / svg-wrapper / visually-hidden markup.
//
// Renders the real sections (schema stripped) with and without errors. Static checks: schema unchanged; Shopify form
// types; field names, ids, autocomplete and aria-invalid / aria-describedby wiring; autofocus on the error summary;
// labels tied to their inputs; the #recover / #login targets; Shop login button, guest login and the decline button.
// Browser checks at 375 and 1440 px with Dawn base.css in the legacy layer: the recover panel is hidden until it is
// the URL target and then hides the login panel (the forgot-password and cancel links switch them), the guest block
// stays visible; DS input, button, alert and label styles; inputs fill the form column inside the narrow container;
// no horizontal overflow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'customer-forms';
const SECTIONS = ['login', 'register', 'reset-password', 'activate-account'];

const errors = (messages, translated = {}) =>
  Object.assign(Object.keys(messages), {
    messages,
    translated_fields: Object.fromEntries(Object.keys(messages).map((k) => [k, translated[k] ?? k.replaceAll('_', ' ')])),
  });

const LEGACY = /class="[^"]*(?<![\w-])(?:customer|login|register|activate|reset-password|field[\w-]*|form__message|svg-wrapper|visually-hidden|button|button--[\w-]+|link|underlined-link|page-width|h[0-6])(?=[\s"])/;

// id → [title, section, form fixture, extra context]
const RENDERS = {
  'login-default': [
    'Login, password needed, Shop login and guest login',
    'login',
    {'posted_successfully?': false, password_needed: true, errors: null},
    {shop: {features: {'login_with_shop_classic_customer_accounts?': true}, checkout: {guest_login: true}}},
  ],
  'login-errors': [
    'Login with errors, recover posted, Shop button hidden',
    'login',
    {'posted_successfully?': true, password_needed: true, errors: errors({form: 'Incorrect email or password.'})},
    {shop: {features: {'login_with_shop_classic_customer_accounts?': true}, checkout: {guest_login: false}}, enable_shop_login_button: false},
  ],
  'register-errors': [
    'Register with errors and posted values',
    'register',
    {first_name: 'Ana', last_name: 'Ruiz', email: 'ana@example', errors: errors({email: 'is invalid', password: 'is too short', form: 'Something went wrong'})},
    {},
  ],
  'reset-errors': [
    'Reset password with a confirmation error',
    'reset-password',
    {errors: errors({password_confirmation: "doesn't match Password"}, {password_confirmation: 'password confirmation'})},
    {},
  ],
  'activate-default': ['Activate account', 'activate-account', {errors: null}, {}],
  'activate-errors': [
    'Activate account with errors',
    'activate-account',
    {errors: errors({password: 'is too short', password_confirmation: "doesn't match Password"})},
    {},
  ],
};

// layout/theme.liquid: Dawn root scale (max of 62.5% and 62.5% × body scale 1.1 × breakpoint scale, schema defaults)
// and the EX-4 readability floors on the rem tokens, so the measured sizes are the storefront's.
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
  engine.registerFilter('default_errors', (errs) =>
    `<div class="errors"><ul>${errs.map((f) => `<li>${errs.messages[f]}</li>`).join('')}</ul></div>`,
  );
  engine.registerFilter('login_button', (_shop, ...args) => {
    const hide = Object.fromEntries(args.filter(Array.isArray)).hide_button;
    return hide ? '' : '<shop-login-button data-harness-shop-login>Sign in with Shop</shop-login-button>';
  });

  const sources = Object.fromEntries(SECTIONS.map((s) => [s, read(`sections/main-${s}.liquid`)]));

  // Schema unchanged: saved settings keep working.
  const ids = (s) => schemaOf(sources[s]).settings.filter((x) => x.id).map((x) => x.id);
  assert.deepEqual(ids('login'), ['enable_shop_login_button', 'padding_top', 'padding_bottom'], 'login schema');
  for (const s of ['register', 'reset-password', 'activate-account']) {
    assert.deepEqual(ids(s), ['padding_top', 'padding_bottom'], `${s} schema`);
  }
  for (const [s, src] of Object.entries(sources)) {
    assert.doesNotMatch(src, /'customer\.css' \| asset_url|stylesheet_tag|<style\b/, `${s}: Dawn customer sheet or inline <style>`);
    assert.doesNotMatch(src, /icon-(?:error|success)\.svg/, `${s}: Dawn status icons`);
    assert.match(src, /plt-container plt-container--narrow plt-section-stack section-\{\{ section\.id \}\}-padding/, `${s}: DS narrow container`);
  }
  assert.match(sources.login, /\{%- form 'recover_customer_password', class: 'flex flex-col gap-4' -%\}/);
  assert.match(sources.login, /\{%- form 'customer_login', novalidate: 'novalidate', class: 'flex flex-col gap-4' -%\}/);
  assert.match(sources.login, /\{%- form 'guest_login', class: 'flex flex-col' -%\}/);
  assert.match(sources.register, /\{%- form 'create_customer', novalidate: 'novalidate', class: 'flex flex-col gap-4' -%\}/);
  assert.match(sources['reset-password'], /\{%- form 'reset_customer_password', class: 'flex flex-col gap-4' -%\}/);
  assert.match(sources['activate-account'], /\{%- form 'activate_customer_password', class: 'flex flex-col gap-4' -%\}/);

  const out = [];
  const html = {};
  for (const [id, [title, s, form, extra]] of Object.entries(RENDERS)) {
    const {enable_shop_login_button = true, ...ctx} = extra;
    const liquid = sources[s].replace(/\{% schema %\}[\s\S]*/, '');
    const rendered = await engine.parseAndRender(liquid, {
      section: {id, settings: {enable_shop_login_button, padding_top: 36, padding_bottom: 36}},
      form,
      routes: {account_register_url: '/account/register'},
      ...ctx,
    });
    html[id] = rendered;
    assert.doesNotMatch(rendered, LEGACY, `${id}: Dawn customer / field / form message class`);
    assert.match(rendered, /<header class="plt-section-header">\s*<h1 class="theme-headline-lg plt-section-header__title">/, `${id}: SectionHeader h1`);
    // Every input has a d-input class and a label tied to it.
    const inputs = [...rendered.matchAll(/<input\b[^>]*>/g)].map((m) => m[0]).filter((i) => !/type="hidden"/.test(i));
    assert(inputs.length > 0, `${id}: inputs`);
    for (const input of inputs) {
      assert.match(input, /class="d-input box-border w-full text-base"/, `${id}: d-input on ${input}`);
      assert.doesNotMatch(input, /placeholder=/, `${id}: visible label, no placeholder-as-label`);
      const inputId = input.match(/id="([^"]+)"/)[1];
      assert.match(rendered, new RegExp(`<label class="d-label" for="${inputId}">`), `${id}: label for ${inputId}`);
    }
    out.push(`<section class="cf-case" id="case-${id}"><p class="cf-title">${title}</p>${rendered}</section>`);
  }
  const flat = (id) => html[id].replace(/\s+/g, ' ');

  // Login: Shopify ids, names, autocomplete and targets.
  let h = flat('login-default');
  assert.match(h, /<div id="recover" tabindex="-1" class="peer flex flex-col gap-6 not-target:hidden scroll-mt-40">/);
  assert.match(h, /<div id="login" tabindex="-1" class="flex flex-col gap-6 peer-target:hidden scroll-mt-40">/);
  assert.match(h, /<input type="email" value="" name="email" id="RecoverEmail" class="d-input box-border w-full text-base" autocorrect="off" autocapitalize="off" autocomplete="email" >/);
  assert.match(h, /<input type="email" name="customer\[email\]" id="CustomerEmail" class="d-input box-border w-full text-base" autocomplete="email" autocorrect="off" autocapitalize="off" >/);
  assert.match(h, /<input type="password" value="" name="customer\[password\]" id="CustomerPassword" class="d-input box-border w-full text-base" autocomplete="current-password" >/);
  assert.match(h, /<a href="#recover" class="d-link self-start">/);
  assert.match(h, /<a href="#login" class="d-link self-center">/);
  assert.match(h, /<a href="\/account\/register" class="d-link self-center">/);
  assert.match(h, /<section name="sign-in-with-shop-provider" class="flex flex-col gap-4"> <shop-login-button data-harness-shop-login>/);
  assert.match(h, /<p class="text-sm m-0 text-center"> or <\/p>/i);
  assert.match(h, /<h2 class="theme-headline-sm m-0">[^<]+<\/h2>/, 'guest title');
  assert.equal((h.match(/class="d-btn d-btn-primary theme-label-bold"/g) ?? []).length, 2, 'recover + sign in buttons');
  assert.equal((h.match(/class="d-btn d-btn-outline theme-label-bold"/g) ?? []).length, 1, 'guest button');
  assert.doesNotMatch(h, /d-alert/, 'no message without errors');

  h = flat('login-errors');
  assert.match(h, /aria-invalid="true" aria-describedby="RecoverEmail-email-error" autofocus >/, 'recover email error wiring');
  assert.match(h, /<p id="RecoverEmail-email-error" class="text-error text-sm m-0"> Incorrect email or password\. <\/p>/);
  assert.match(h, /<div class="d-alert d-alert-success d-alert-soft text-sm"> <h3 class="text-sm font-bold m-0" tabindex="-1" autofocus>/, 'recover success');
  assert.match(
    h,
    /<div class="d-alert d-alert-error d-alert-soft text-sm"> <div> <h2 class="text-sm font-bold m-0" tabindex="-1" autofocus> <span class="sr-only">Error <\/span>/,
    'login error summary',
  );
  assert.match(h, /<div class="errors"><ul><li>Incorrect email or password\.<\/li><\/ul><\/div>/, 'default_errors kept');
  assert.match(h, /id="CustomerEmail" class="d-input box-border w-full text-base" autocomplete="email" autocorrect="off" autocapitalize="off" aria-invalid="true" >/);
  assert.match(h, /id="CustomerPassword" class="d-input box-border w-full text-base" autocomplete="current-password" aria-invalid="true" >/);
  assert.doesNotMatch(h, /shop-login-button/, 'Shop button hidden by the setting');
  assert.doesNotMatch(h, / or <\/p>/, 'no separator without the Shop button');
  assert.doesNotMatch(h, /guest_continue|Continue as a guest/i, 'no guest login when disabled');

  // Register.
  h = flat('register-errors');
  assert.match(h, /<input type="text" name="customer\[first_name\]" id="RegisterForm-FirstName" class="d-input box-border w-full text-base" value="Ana" autocomplete="given-name" >/);
  assert.match(h, /<input type="text" name="customer\[last_name\]" id="RegisterForm-LastName" class="d-input box-border w-full text-base" value="Ruiz" autocomplete="family-name" >/);
  assert.match(
    h,
    /<input type="email" name="customer\[email\]" id="RegisterForm-email" class="d-input box-border w-full text-base" value="ana@example" spellcheck="false" autocapitalize="off" autocomplete="email" aria-required="true" aria-invalid="true" aria-describedby="RegisterForm-email-error" >/,
  );
  assert.match(
    h,
    /<input type="password" name="customer\[password\]" id="RegisterForm-password" class="d-input box-border w-full text-base" autocomplete="new-password" aria-required="true" aria-invalid="true" aria-describedby="RegisterForm-password-error" >/,
  );
  assert.match(h, /<p id="RegisterForm-email-error" class="text-error text-sm m-0"> Email is invalid\. <\/p>/);
  assert.match(h, /<p id="RegisterForm-password-error" class="text-error text-sm m-0"> Password is too short\. <\/p>/);
  assert.match(h, /<a href="#RegisterForm-email" class="d-link"> Email is invalid <\/a>/);
  assert.match(h, /<li>Something went wrong<\/li>/, 'form-level error not linked');
  assert.match(h, /<h2 class="text-sm font-bold m-0" tabindex="-1" autofocus>/);

  // Reset password.
  h = flat('reset-errors');
  assert.match(h, /<input type="password" name="customer\[password\]" id="password" class="d-input box-border w-full text-base" autocomplete="new-password" >/);
  assert.match(
    h,
    /<input type="password" name="customer\[password_confirmation\]" id="password_confirmation" class="d-input box-border w-full text-base" autocomplete="new-password" aria-invalid="true" aria-describedby="password_confirmation-error" >/,
  );
  assert.match(h, /<p id="password_confirmation-error" class="text-error text-sm m-0"> Password confirmation doesn't match Password <\/p>/);
  assert.match(h, /<a href="#password_confirmation" class="d-link">/);
  assert.match(h, /<span class="sr-only">Error <\/span>/);
  assert.match(h, /<p class="theme-body-lg plt-section-header__description">/);

  // Activate account: decline button kept (outline), confirmation aria follows its own error.
  h = flat('activate-default');
  assert.match(h, /<button name="decline" class="d-btn d-btn-outline theme-label-bold">/);
  assert.doesNotMatch(h, /aria-invalid/);
  h = flat('activate-errors');
  assert.match(h, /id="password" class="d-input box-border w-full text-base" autocomplete="new-password" aria-invalid="true" aria-describedby="password-error" >/);
  assert.match(h, /id="password_confirmation" class="d-input box-border w-full text-base" autocomplete="new-password" aria-invalid="true" aria-describedby="password_confirmation-error" >/);
  assert.match(h, /<p id="password-error" class="text-error text-sm m-0"> Password is too short <\/p>/);

  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <input id="probe-input" class="d-input">
    <button id="probe-btn" class="d-btn d-btn-primary theme-label-bold">x</button>
    <button id="probe-outline" class="d-btn d-btn-outline theme-label-bold">x</button>
    <div id="probe-alert" class="d-alert d-alert-error d-alert-soft">x</div>
    <div id="probe-success" class="d-alert d-alert-success d-alert-soft">x</div>
    <h1 id="probe-headline" class="theme-headline-lg">x</h1>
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
      const url = pathToFileURL(harnessOutPath(root, CASE)).href;
      await page.goto(url);

      const shown = (sel) =>
        page.evaluate((s) => [...document.querySelectorAll(s)].map((el) => el.checkVisibility()), sel);
      const style = (sel, props) =>
        page.evaluate(
          ({s, p}) => {
            const cs = getComputedStyle(document.querySelector(s));
            return Object.fromEntries(p.map((k) => [k, cs[k]]));
          },
          {s: sel, p: props},
        );

      // :target toggle. Two login renders share the ids, the first one is the target.
      assert.deepEqual(await shown('#case-login-default #recover'), [false], `${width}: recover hidden by default`);
      assert.deepEqual(await shown('#case-login-default #login'), [true], `${width}: login shown by default`);
      await page.locator('#case-login-default a[href="#recover"]').click();
      assert.equal(await page.evaluate(() => location.hash), '#recover');
      assert.deepEqual(await shown('#case-login-default #recover'), [true], `${width}: forgot password shows recover`);
      assert.deepEqual(await shown('#case-login-default #login'), [false], `${width}: recover hides login`);
      assert.deepEqual(await shown('#case-login-default .border-t'), [true], `${width}: guest block stays`);
      assert.equal(
        await page.evaluate(() => document.activeElement === document.querySelector('#recover') || document.querySelector('#recover').matches(':target')),
        true,
      );
      await page.locator('#case-login-default #recover a[href="#login"]').click();
      assert.deepEqual(await shown('#case-login-default #recover'), [false], `${width}: cancel hides recover`);
      assert.deepEqual(await shown('#case-login-default #login'), [true], `${width}: cancel shows login`);

      // DS controls.
      const input = ['borderTopWidth', 'borderTopColor', 'borderTopLeftRadius', 'backgroundColor', 'height'];
      const probeInput = await style('#probe-input', input);
      const button = ['backgroundColor', 'color', 'borderTopLeftRadius', 'fontFamily', 'fontWeight', 'height'];
      const probeBtn = await style('#probe-btn', button);
      const probeOutline = await style('#probe-outline', ['backgroundColor', 'borderTopColor', 'color']);
      const probeAlert = await style('#probe-alert', ['backgroundColor', 'color']);
      const probeSuccess = await style('#probe-success', ['backgroundColor', 'color']);
      const probeHeadline = await style('#probe-headline', ['fontFamily', 'fontSize', 'fontWeight']);
      const probeError = await style('#probe-error', ['color']);

      for (const sel of ['#CustomerEmail', '#case-register-errors #RegisterForm-FirstName', '#case-reset-errors #password']) {
        assert.deepEqual(await style(sel, input), probeInput, `${width}: DS input ${sel}`);
      }
      assert.deepEqual(await style('#case-register-errors button.d-btn-primary', button), probeBtn, `${width}: DS primary button`);
      assert.deepEqual(
        await style('#case-activate-default button[name="decline"]', ['backgroundColor', 'borderTopColor', 'color']),
        probeOutline,
        `${width}: DS outline decline button`,
      );
      assert.deepEqual(await style('#case-register-errors .d-alert-error', ['backgroundColor', 'color']), probeAlert, `${width}: DS error alert`);
      assert.deepEqual(await style('#case-login-errors .d-alert-success', ['backgroundColor', 'color']), probeSuccess, `${width}: DS success alert`);
      assert.deepEqual(await style('#case-register-errors h1', ['fontFamily', 'fontSize', 'fontWeight']), probeHeadline, `${width}: DS headline`);
      assert.deepEqual(await style('#RegisterForm-email-error', ['color']), probeError, `${width}: field error colour`);
      assert.notEqual(probeAlert.backgroundColor, 'rgba(0, 0, 0, 0)', 'error alert painted');

      // Legibility under Dawn's root scale (EX-4): the form text uses the floored Tailwind size tokens
      // (text-base ≥ 16 px in inputs, so iOS does not zoom on focus; text-sm ≥ 14 px for errors and messages).
      const px = async (sel) => Number.parseFloat((await style(sel, ['fontSize'])).fontSize);
      for (const sel of ['#CustomerEmail', '#case-register-errors #RegisterForm-email', '#case-reset-errors #password_confirmation']) {
        assert((await px(sel)) >= 16, `${width}: ${sel} text ≥ 16 px`);
      }
      for (const sel of [
        '#RegisterForm-email-error',
        '#case-register-errors .d-alert h2',
        '#case-register-errors .d-alert li',
        '#case-login-errors .d-alert-success h3',
        '#case-login-errors .errors li',
        '#case-register-errors button',
        '#case-register-errors label',
        '#case-login-default a[href="#recover"]',
      ]) {
        assert((await px(sel)) >= 14, `${width}: ${sel} text ≥ 14 px`);
      }

      const geometry = await page.evaluate(() =>
        [...document.querySelectorAll('.cf-case')].map((c) => {
          const container = c.querySelector('.plt-container').getBoundingClientRect();
          const form = [...c.querySelectorAll('form')].find((f) => f.checkVisibility()) ?? null;
          const formBox = form?.getBoundingClientRect();
          const input = form?.querySelector('input.d-input');
          const btn = form?.querySelector('button');
          return {
            id: c.id,
            containerWidth: container.width,
            formWidth: formBox?.width,
            inputWidth: input?.getBoundingClientRect().width,
            buttonWidth: btn?.getBoundingClientRect().width,
            // Ids repeat across renders, so read the label next to the input (the static checks tie for= to id).
            labelGap: input ? input.getBoundingClientRect().top - input.previousElementSibling.getBoundingClientRect().bottom : null,
          };
        }),
      );
      for (const g of geometry) {
        assert(g.containerWidth <= Math.min(width, 48 * 16) + 1, `${width} ${g.id}: narrow container ${g.containerWidth}`);
        assert(g.containerWidth < width, `${width} ${g.id}: page gutter`);
        assert(Math.abs(g.inputWidth - g.formWidth) < 1, `${width} ${g.id}: input fills the form column`);
        assert(Math.abs(g.buttonWidth - g.formWidth) < 1, `${width} ${g.id}: button fills the form column`);
        assert(g.labelGap >= 0, `${width} ${g.id}: label above its input`);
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
