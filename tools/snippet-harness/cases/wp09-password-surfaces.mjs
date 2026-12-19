// WP-09 (C80gb): layout/password.liquid loads the design system (theme.css over Dawn in @layer legacy,
// DS token variables, DS fonts) and sections/email-signup-banner.liquid, main-password-header.liquid
// and main-password-footer.liquid map color_scheme to a DS section surface (data-plt-surface via
// snippets/_plt-surface.liquid). C80kb retires the color-*/gradient wrapper classes (EX-1).
//
// Renders the real layout with the three real sections (schema stripped) and the scheme values of
// config/settings_data.json into whole pages, so the stylesheet order under test is the layout's.
// Static checks: sheet order, token variables, schemas keep color_scheme, the approved mapping and the
// storefront_password / customer form contracts. Browser checks at 375 and 1440 px: DS surfaces win
// over the scheme colours, text is legible, copy over the photo stays white on small screens, the
// password modal opens and closes from the keyboard, no horizontal overflow, no script errors.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const CASE = 'wp09-password-surfaces';

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const schemaOf = (source) => JSON.parse(source.match(/\{% schema %\}([\s\S]*)\{% endschema %\}/)[1]);
const stripSchema = (source) => source.replace(/\{% schema %\}[\s\S]*/, '');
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

const GRADIENT = 'scheme-017ef066-9f36-43bb-9764-26433e015017';
const ACCENT = 'scheme-ad2f8c43-2813-482e-bb3a-201fafbcf40d';
const INFO = 'scheme-95e7720f-18c1-4aad-ba85-bed2b4548b6f';

const SURFACES = {'': 'base', 'scheme-1': 'muted', 'scheme-2': 'base', 'scheme-4': 'inverse', [ACCENT]: 'accent', [INFO]: 'info', [GRADIENT]: 'inverse'};

// A dark photo, so copy painted over it has to be light.
const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="900"><rect width="1500" height="900" fill="#222"/></svg>')}`;

// variant -> header, footer and banner settings plus the form state of the signup form.
const VARIANTS = {
  template: {header: 'scheme-1', footer: 'scheme-1', banner: 'scheme-2', state: 'default'},
  defaults: {header: 'scheme-4', footer: 'scheme-1', banner: 'scheme-1', state: 'error', wrongPassword: true},
  solid: {header: ACCENT, footer: INFO, banner: 'scheme-4', state: 'success'},
  gradient: {header: GRADIENT, footer: 'scheme-4', banner: GRADIENT, state: 'default'},
  overlay: {header: 'scheme-1', footer: 'scheme-1', banner: 'scheme-2', state: 'default', photo: true, below: false},
  nobox: {header: 'scheme-1', footer: 'scheme-1', banner: 'scheme-2', state: 'default', box: false},
};

const FORMS = {
  default: {errors: null, 'posted_successfully?': false},
  error: {errors: {translated_fields: {email: 'email'}, messages: {email: 'is invalid'}}, 'posted_successfully?': false},
  success: {errors: null, 'posted_successfully?': true},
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

const bannerSettings = (v) => ({
  color_scheme: v.banner,
  show_background_image: true,
  image: v.photo ? {width: 1500, height: 900, aspect_ratio: 1500 / 900, alt: 'Photo', toString: () => PHOTO} : null,
  image_overlay_opacity: 0,
  image_height: 'medium',
  desktop_content_position: 'middle-center',
  desktop_content_alignment: 'center',
  mobile_content_alignment: 'center',
  show_text_box: v.box !== false,
  show_text_below: v.below !== false,
});

async function renderPages(engine) {
  styleTag(engine, 'style');
  engine.registerFilter('stylesheet_tag', (url) => `<link rel="stylesheet" href="${url}">`);
  engine.registerFilter('inline_asset_content', (file) => read(`assets/${file}`));
  engine.registerFilter('image_url', (image) => String(image));
  engine.registerFilter('font_url', () => '');
  engine.registerFilter('font_face', () => '');
  engine.registerFilter('font_modify', (font) => font);

  const sections = Object.fromEntries(
    ['main-password-header', 'main-password-footer', 'email-signup-banner'].map((name) => {
      const source = read(`sections/${name}.liquid`);
      assert.ok(schemaOf(source).settings.some((x) => x.id === 'color_scheme'), `${name} schema keeps color_scheme`);
      return [name, stripSchema(source)];
    }),
  );
  // {% section %} renders the real section with the settings of the current variant.
  engine.registerTag('section', {
    parse(token) {
      this.name = token.args.replace(/['"]/g, '').trim();
    },
    *render(ctx, emitter) {
      const sectionData = ctx.getSync(['harness_sections'])[this.name];
      // Shopify gives each form its own state: the sections of the layout read the password form's.
      const form = ctx.getSync(['harness_password_form']);
      emitter.write(yield this.liquid.parseAndRender(sections[this.name], {...ctx.environments, form, section: sectionData}));
    },
  });

  const data = settingsData();
  const settings = {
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
    social_instagram_link: 'https://instagram.example/plt',
    social_tiktok_link: 'https://tiktok.example/plt',
  };

  // Head metadata snippets are unrelated to presentation and need a store.
  const layout = read('layout/password.liquid').replace(/\{% render '(?:meta-tags|_theme-hreflang)' %\}/g, '');

  const pages = {};
  for (const [id, v] of Object.entries(VARIANTS)) {
    const render = (overrides = {}) => {
      const variant = {...v, ...overrides};
      const form = FORMS[variant.state];
      const banner = {
        id: 'main',
        settings: bannerSettings(variant),
        blocks: [
          {type: 'heading', settings: {heading: 'Opening soon', heading_size: 'h1'}},
          {type: 'paragraph', settings: {text: '<p>Be the first to know when we launch.</p>', text_style: 'body'}},
          {type: 'email_form', settings: {}},
        ],
      };
      const bannerContext = {
        settings,
        shop: {name: 'PlayLoveToys', password_message: 'Our store opens soon.'},
        request: {locale: {iso_code: 'en'}},
        canonical_url: 'https://shop.example/password',
        form,
        harness_password_form: {errors: variant.wrongPassword ? {messages: {password: 'is wrong'}} : null},
        harness_sections: {
          'main-password-header': {id: 'main-password-header', settings: {color_scheme: variant.header}},
          'main-password-footer': {id: 'main-password-footer', settings: {color_scheme: variant.footer}},
        },
      };
      return engine
        .parseAndRender(sections['email-signup-banner'], {...bannerContext, section: banner})
        .then((content) => engine.parseAndRender(layout, {...bannerContext, content_for_layout: `<section class="section">${content}</section>`}));
    };
    pages[id] = {html: await render(), render};
  }
  return pages;
}

export default async ({engine}) => {
  const pages = await renderPages(engine);

  // Layout: design system over Dawn, in the order layout/theme.liquid uses.
  const html = pages.template.html;
  const order = ['@layer legacy, theme, base, components, utilities;', 'assets/theme.css', "section-password.css') layer(legacy)", "base.css') layer(legacy)", 'component-list-social.css'];
  const at = order.map((marker) => html.indexOf(marker));
  assert.ok(at.every((i, n) => i > -1 && (n === 0 || i > at[n - 1])), `layout sheet order: ${at}`);
  assert.doesNotMatch(html, /<link rel="stylesheet" href="[^"]*(?:base|section-password)\.css/, 'Dawn sheets load only in the legacy layer');
  assert.match(html, /--plt-page-width:/, 'global DS token variables');
  // C80kc: EX-1 closed. No .color-<scheme> loop and no per-scheme DS tokens; the body and the
  // sections take surface and text from the DS surfaces only.
  assert.doesNotMatch(html, /\.color-scheme-[\w-]+\s*[,{]/, 'C80kc: no per-scheme .color-* rules');
  assert.doesNotMatch(html, /--plt-color-base-content:\s*#000000/, 'C80kc: scheme-1 ink no longer overrides the DS token');
  assert.match(html, /body \{\s*color: rgba\(var\(--color-foreground\), 0\.75\);/, 'C80kc: body keeps the C80ka --color-* fallback');
  assert.match(html, /--font-body-family: var\(--plt-font-body\)/, 'Dawn markup reads the DS body font');

  // Approved C80a mapping on the three sections; a blank scheme falls back to base.
  for (const [scheme, surface] of Object.entries(SURFACES)) {
    const page = (await pages.template.render({header: scheme, footer: scheme, banner: scheme})).replace(/\s+/g, ' ');
    assert.ok(page.includes(`<div data-plt-surface="${surface}"`), `"${scheme}" -> ${surface} on the header`);
    assert.ok(page.includes(`<div class="password__footer" data-plt-surface="${surface}"`), `"${scheme}" -> ${surface} on the footer`);
    assert.ok(page.includes(`content-container--full-width-mobile" data-plt-surface="${surface}"`), `"${scheme}" -> ${surface} on the banner`);
    if (scheme) assert.doesNotMatch(page, new RegExp('class="[^"]*color-' + scheme), `"${scheme}": no color-* class on a wrapper (C80kb; the layout's own .color-* scheme CSS stays)`);
  }
  assert.doesNotMatch(pages.nobox.html, /content-container--full-width-mobile"[^>]*data-plt-surface/, 'no surface without a text box');

  // Shopify form contracts.
  const withError = pages.defaults.html;
  assert.match(withError, /name="contact\[tags\]" value="newsletter"/, 'newsletter tag');
  assert.match(withError, /id="NewsletterForm--main"\s+type="email"\s+name="contact\[email\]"/, 'email field');
  assert.match(withError, /aria-invalid="true"\s+aria-describedby="Newsletter-error--main"/, 'error wiring');
  assert.match(withError, /name="commit"\s+id="Subscribe"/, 'submit');
  assert.match(pages.solid.html, /id="Newsletter-success--main"\s+tabindex="-1"\s+autofocus/, 'success message focus');
  assert.match(html, /type="password"\s+name="password"\s+id="Password"/, 'password field');
  assert.match(html, /<password-modal>[\s\S]*aria-haspopup="dialog"[\s\S]*role="dialog"\s+aria-labelledby="DialogHeading"/, 'password dialog');

  const outDir = path.dirname(outFile(process.cwd(), 'x'));
  fs.mkdirSync(outDir, {recursive: true});
  // autofocus is asserted above; in a page it would only scroll the screenshots around.
  for (const [id, page] of Object.entries(pages)) fs.writeFileSync(outFile(process.cwd(), id), page.html.replace(/\sautofocus\b/g, ''));

  return `<ul>${Object.keys(VARIANTS).map((id) => `<li><a href="${CASE}--${id}.html">${id}</a></li>`).join('')}</ul>`;
};

// WCAG ratio of the element's text colour over its painted ground (or over another element's).
const contrast = (page, sel, groundSel = null) =>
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

const styleOf = (page, sel) =>
  page.evaluate((s) => {
    const cs = getComputedStyle(document.querySelector(s));
    return {backgroundColor: cs.backgroundColor, backgroundImage: cs.backgroundImage, color: cs.color, fontFamily: cs.fontFamily};
  }, sel);

export async function verify({root}) {
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      for (const [id, v] of Object.entries(VARIANTS)) {
        const label = `${width} ${id}`;
        const page = await browser.newPage({viewport: {width, height: 900}});
        const pageErrors = [];
        page.on('pageerror', (error) => pageErrors.push(error.message));
        await page.goto(pathToFileURL(outFile(root, id)).href, {waitUntil: 'load'});
        await page.evaluate(() => {
          for (const surface of ['base', 'muted', 'inverse', 'accent', 'info']) {
            const probe = document.createElement('div');
            probe.id = `probe-${surface}`;
            probe.dataset.pltSurface = surface;
            probe.style.cssText = 'position:absolute;left:-9999px';
            document.body.append(probe);
          }
        });

        const header = '[data-plt-surface]:has(> .password-header)';
        const footer = '.password__footer';
        const box = '.email-signup-banner__box';
        const heading = '.email-signup-banner__heading';
        const paragraph = '.newsletter__subheading p';
        const boxed = v.box !== false;
        const overPhoto = v.below === false && width < 750;

        // The DS surface wins over the scheme colours; C80kb paints no Shopify gradient.
        for (const [sel, scheme] of [[header, v.header], [footer, v.footer], ...(boxed && !overPhoto ? [[box, v.banner]] : [])]) {
          const painted = await styleOf(page, sel);
          const expected = await styleOf(page, `#probe-${SURFACES[scheme]}`);
          // C80kb: the box carries no color-* class, so the Dawn rule that cleared a scheme-1 box
          // on small screens (section-image-banner.css) no longer matches; the DS surface ground wins
          // at every viewport. Over-photo copy stays white via the .banner__box rule.
          assert.equal(painted.backgroundColor, expected.backgroundColor, `${label}: ${sel} ground`);
          assert.equal(painted.color, expected.color, `${label}: ${sel} ink`);
          assert.equal(painted.backgroundImage, 'none', `${label}: ${sel} no background image (C80kb)`);
        }

        assert.match((await styleOf(page, heading)).fontFamily, /Fjalla One/, `${label}: DS display font`);
        assert.match((await styleOf(page, 'body')).fontFamily, /Atkinson Hyperlegible/, `${label}: DS body font`);

        // Legibility. A gradient has no single ground; its ink equals the surface probe above.
        const readable = async (sel, min = 4.5, ground = null) => {
          const ratio = await contrast(page, sel, ground);
          assert.ok(ratio >= min, `${label}: ${sel} contrast ${ratio.toFixed(2)} < ${min}`);
        };
        if (v.header !== GRADIENT) {
          await readable('.password-content');
          // DS link: brand colour on light surfaces (below 4.5:1, see U2/U9), ink on solid ones.
          await readable('.password-link', 3);
          await readable('.password-header h1');
        }
        await readable('.password__footer-caption');
        await readable('.password__footer-login');
        // Brand pink links on the light surfaces are the design system's pair (below 4.5:1, see U2/U9).
        await readable('.password__footer-login a', 3);
        await readable('.list-social__link', 3);
        if (overPhoto) {
          for (const sel of [heading, paragraph]) {
            assert.match((await styleOf(page, sel)).color, /rgba?\(255, 255, 255|oklch\(1 0 0|oklab\(1 /, `${label}: ${sel} white over the photo`);
          }
        } else if (v.banner !== GRADIENT) {
          await readable(heading);
          await readable(paragraph);
          if (v.state === 'error') await readable('.newsletter-form__message');
          if (v.state === 'success') await readable('.newsletter-form__message--success');
        }
        // The signup field and the password dialog keep the Dawn scheme colours. Two pairs were already
        // below 4.5:1 before this cycle: the accent scheme (white on pink, 3.58) and the gradient scheme
        // (white on its light solid background, 1.1; not measured).
        if (!overPhoto && v.banner !== GRADIENT) await readable('.email-signup-banner .field__input');

        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),
          `${label}: horizontal overflow`,
        );

        // Password dialog: keyboard open, legible, Escape closes and returns focus.
        // A wrong password reopens the dialog on load (password-modal.js).
        if (!v.wrongPassword) {
          await page.focus('.password-modal summary');
          await page.keyboard.press('Enter');
        }
        await page.waitForSelector('.password-modal[open] .password-form', {state: 'visible'});
        for (const sel of ['.password-modal__content-heading', '#Password', '.password-button', '.password-modal .password__footer-text']) {
          if (v.header !== GRADIENT) await readable(sel, v.header === ACCENT || sel === '.password-button' ? 3 : 4.5);
        }
        if (v.wrongPassword) await readable('#PasswordLoginForm-password-error .form__message');
        await page.focus('#Password');
        await page.keyboard.press('Escape');
        await page.waitForSelector('.password-modal:not([open])', {state: 'attached'});
        assert.ok(await page.evaluate(() => document.activeElement?.matches('.password-modal summary')), `${label}: focus back on the summary`);

        assert.deepEqual(pageErrors, [], `${label}: script errors`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
