// WP-10 (C80ka + C80kc): layout/theme.liquid and layout/password.liquid put <body> on the DS `muted`
// surface (data-plt-surface="muted", no `gradient` class), and the Dawn --color-* variables
// (plus --gradient-background as a solid color) resolve in :root from the pinned DS tokens.
// C80kc (2026-12-19, EX-1) removed the per-scheme loop and the body text rule from both layouts.
//
// Renders both real layouts into whole pages with the scheme values of
// config/settings_data.json, so the stylesheet order under test is the layout's.
// Static checks: body tag, the :root --color-* block after the scheme loop, sheet order.
// Browser checks at 375 and 1440 px: body ground is the muted surface, --color-* resolve in
// :root, a legacy rgb(var(--color-background)) consumer and a legacy .gradient consumer
// follow, the DS base surface is unchanged, no horizontal overflow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const CASE = 'wp10-body-surface';

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const outFile = (root, variant) => path.join(root, 'tools', 'snippet-harness', '.out', `${CASE}--${variant}.html`);

const settingsData = () => {
  const raw = read('config/settings_data.json');
  return JSON.parse(raw.slice(raw.indexOf('{'))).current;
};

// Shopify color drop: prints the hex, exposes the channels.
const color = (hex) => {
  const [red, green, blue] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  return {red, green, blue, rgb: `${red} ${green} ${blue}`, toString: () => hex};
};

const styleTag = (engine, name) => {
  engine.registerTag(name, {
    parse(_token, remaining) {
      this.templates = [];
      const stream = this.liquid.parser.parseStream(remaining);
      stream
        .on(`tag:end${name}`, () => stream.stop())
        .on('template', (tpl) => this.templates.push(tpl))
        .on('end', () => {
          throw new Error(`${name}: missing end${name}`);
        });
      stream.start();
    },
    *render(ctx, emitter) {
      emitter.write('<style>');
      yield this.liquid.renderer.renderTemplates(this.templates, ctx, emitter);
      emitter.write('</style>');
    },
  });
  engine.registerTag(`end${name}`, {parse() {}, *render() {}});
};

const settings = () => {
  const data = settingsData();
  return {
    ...data,
    favicon: null,
    logo: null,
    color_schemes: Object.entries(data.color_schemes).map(([id, {settings: s}]) => ({
      id,
      settings: {
        ...s,
        ...Object.fromEntries(['background', 'text', 'button', 'button_label', 'secondary_button_label', 'shadow'].map((k) => [k, color(s[k])])),
        toString: () => id,
      },
    })),
    plt_font_display: {family: 'Fjalla One'},
    plt_font_accent: {family: 'Space Grotesk'},
    type_body_font: {family: 'Inter', system: false},
    type_header_font: {family: 'Roboto Condensed', system: false},
  };
};

// Probes: DS surfaces and the two legacy consumers of the :root variables.
const PROBES = `
<div data-plt-surface="base" id="probe-base"></div>
<div data-plt-surface="muted" id="probe-muted"></div>
<div class="gradient" id="legacy-gradient"></div>
`;

const baseContext = {
  settings: settings(),
  shop: {name: 'PlayLoveToys', permanent_domain: 'playlovetoys.myshopify.com'},
  request: {locale: {iso_code: 'en'}},
  localization: {country: {iso_code: 'US'}, language: {iso_code: 'en'}},
  template: {name: 'index'},
  content_for_header: '',
  content_for_layout: `<main id="MainContent">${PROBES}</main>`,
};

async function renderLayout(engine, file, extraStrip) {
  styleTag(engine, 'style');
  engine.registerFilter('stylesheet_tag', (url) => `<link rel="stylesheet" href="${url}">`);
  engine.registerFilter('image_url', (image) => String(image));
  engine.registerFilter('font_url', () => '');
  engine.registerFilter('font_face', () => '');
  engine.registerFilter('font_modify', (font) => font);
  // Dawn's color_brightness: perceived brightness of the color drop.
  engine.registerFilter('color_brightness', (c) => (c.red * 299 + c.green * 587 + c.blue * 114) / 1000);
  engine.registerTag('sections', {
    parse(token) {
      this.group = token.args.replace(/['"]/g, '').trim();
    },
    *render(_ctx, emitter) {
      emitter.write(`<div data-harness-group="${this.group}"></div>`);
    },
  });
  engine.registerTag('section', {parse() {}, *render() {}});

  // Head and body snippets that need a live store are unrelated to presentation.
  let source = read(file).replace(
    /\{% render '(?:meta-tags|_theme-hreflang|global_favicon_renderer|_global-scripts-defer|cart-drawer|_theme-plausible-script|global_seo_snippets)' %\}/g,
    '',
  );
  if (extraStrip) source = extraStrip(source);
  const html = await engine.parseAndRender(source, baseContext);
  // The layout's store scripts have no backend here; the checks below are style-only.
  return html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<script[^>]*\/>/g, '');
}

export default async ({engine}) => {
  const pages = {
    theme: await renderLayout(engine, 'layout/theme.liquid'),
    password: await renderLayout(engine, 'layout/password.liquid'),
  };

  for (const [id, html] of Object.entries(pages)) {
    // Body on the DS muted surface, without the Dawn gradient class.
    const bodyTag = html.match(/<body[^>]*>/)[0];
    assert.match(bodyTag, /data-plt-surface="muted"/, `${id}: body on the muted surface`);
    assert.doesNotMatch(bodyTag, /gradient/, `${id}: no gradient class on body`);

    // The :root --color-* block wins over the per-scheme loop (later in the same sheet).
    const rootBlock = html.slice(html.indexOf('--color-background: 250,250,251;'));
    assert.ok(rootBlock.startsWith('--color-background: 250,250,251;'), `${id}: --color-background triplet in :root`);
    for (const declaration of [
      '--gradient-background: var(--plt-color-base-200);',
      '--color-foreground: 84,92,82;',
      '--color-button: 83,50,120;',
      '--color-button-text: 255,255,255;',
      '--color-link: 244,67,108;',
      '--payment-terms-background-color: rgb(var(--color-background));',
    ]) {
      assert.ok(rootBlock.slice(0, 1600).includes(declaration), `${id}: ${declaration}`);
    }
    // C80kc: the per-scheme loop is gone from the layouts; only the :root token block remains.
    assert.doesNotMatch(html, /\.color-/, `${id}: no per-scheme .color-* selectors`);
    assert.doesNotMatch(html, /color-\{\{/, `${id}: no scheme interpolation left`);

    // Sheet order: DS theme.css before Dawn base.css in @layer legacy.
    const themeAt = html.indexOf('assets/theme.css');
    const baseAt = html.indexOf("base.css') layer(legacy)");
    assert.ok(themeAt > -1 && baseAt > -1 && themeAt < baseAt, `${id}: sheet order theme.css then base.css layer(legacy)`);
  }
  assert.match(pages.theme, /<body data-plt-surface="muted"( class="animate--hover-[^"]+")?>/, 'theme body keeps at most the hover animation class');
  assert.match(pages.password, /<body class="password" data-plt-surface="muted">/, 'password body keeps the password class');

  const outDir = path.dirname(outFile(process.cwd(), 'x'));
  fs.mkdirSync(outDir, {recursive: true});
  for (const [id, page] of Object.entries(pages)) fs.writeFileSync(outFile(process.cwd(), id), page.html ?? page);

  return `<ul>${Object.keys(pages).map((id) => `<li><a href="${CASE}--${id}.html">${id}</a></li>`).join('')}</ul>`;
};

const styleOf = (page, sel) =>
  page.evaluate((s) => {
    const cs = getComputedStyle(document.querySelector(s));
    return {backgroundColor: cs.backgroundColor, backgroundImage: cs.backgroundImage};
  }, sel);

export async function verify({root}) {
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      for (const id of ['theme', 'password']) {
        const label = `${width} ${id}`;
        const page = await browser.newPage({viewport: {width, height: 900}});
        await page.goto(pathToFileURL(outFile(root, id)).href, {waitUntil: 'load'});

        // Body ground: the DS muted surface, solid.
        const body = await styleOf(page, 'body');
        assert.equal(body.backgroundColor, 'rgb(250, 250, 251)', `${label}: body background`);
        assert.equal(body.backgroundImage, 'none', `${label}: body has no background image`);

        // C80kc (EX-1): the body text rule (rgba 75 %) is gone; body text is the DS base-content at
        // 100 %. If anyone reintroduces the 75 % rule, this fails.
        const bodyColor = await page.evaluate(() => getComputedStyle(document.body).color);
        assert.equal(bodyColor, 'rgb(84, 92, 82)', `${label}: body text is the DS base-content at 100%`);

        // The :root variables resolve from the DS tokens.
        const vars = await page.evaluate(() => {
          const cs = getComputedStyle(document.documentElement);
          return {
            background: cs.getPropertyValue('--color-background').trim(),
            foreground: cs.getPropertyValue('--color-foreground').trim(),
            gradient: cs.getPropertyValue('--gradient-background').trim(),
            muted: cs.getPropertyValue('--plt-color-base-200').trim(),
          };
        });
        assert.equal(vars.background, '250,250,251', `${label}: --color-background`);
        assert.equal(vars.foreground, '84,92,82', `${label}: --color-foreground`);
        // Computed custom properties have already substituted var() references.
        assert.ok(vars.muted, `${label}: muted DS token resolves`);
        assert.equal(vars.gradient, vars.muted, `${label}: --gradient-background resolves to the solid token`);

        // Legacy consumer: the Dawn .gradient rule resolves var(--gradient-background), which in
        // :root is the solid token var(--plt-color-base-200). The DS surface primitive
        // resets its palette to the canonical root DS tokens, not the merchant scheme colours.
        const legacyGradient = await styleOf(page, '#legacy-gradient');
        assert.equal(legacyGradient.backgroundColor, (await styleOf(page, '#probe-muted')).backgroundColor, `${label}: var(--gradient-background) consumer`);
        assert.equal(legacyGradient.backgroundImage, 'none', `${label}: gradient is now a solid color`);

        // The pinned DS defines base-100 = #fff and base-200 = #fafafb.
        // Explicit surfaces reset to that palette; the legacy Shopify scheme is not their contract.
        const base = await styleOf(page, '#probe-base');
        const muted = await styleOf(page, '#probe-muted');
        assert.deepEqual(base, {backgroundColor: 'rgb(255, 255, 255)', backgroundImage: 'none'}, `${label}: base DS surface (${JSON.stringify(base)})`);
        assert.deepEqual(muted, {backgroundColor: 'rgb(250, 250, 251)', backgroundImage: 'none'}, `${label}: muted DS surface (${JSON.stringify(muted)})`);

        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),
          `${label}: horizontal overflow`,
        );
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
