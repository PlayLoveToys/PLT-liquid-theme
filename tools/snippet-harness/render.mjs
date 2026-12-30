/**
 * Renders real theme snippets with liquidjs next to the theme's real CSS, so a migrated
 * snippet can be looked at in a browser without a Shopify store.
 *
 *   npm run harness:snippet -- pagination     # → tools/snippet-harness/.out/pagination.html
 *
 * A case (tools/snippet-harness/cases/<name>.mjs) default-exports
 * `async ({engine}) => htmlBody`. Not a Shopify emulator: only the filters below exist, so a
 * case supplies fixture data for whatever the snippet reads.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {Liquid, Hash} from 'liquidjs';
import assert from 'node:assert/strict';

const here = path.dirname(fileURLToPath(import.meta.url));
const theme = path.resolve(here, '..', '..');
const name = process.argv[2];

if (!name) {
  throw new Error('Usage: node tools/snippet-harness/render.mjs <case>');
}

const locale = JSON.parse(
  fs
    .readFileSync(path.join(theme, 'locales', 'en.default.json'), 'utf8')
    .replace(/^\s*\/\*[\s\S]*?\*\//, ''),
);
const translate = (key, args = {}) => {
  const value = key.split('.').reduce((node, part) => node?.[part], locale) ?? key;
  return String(value).replace(/{{\s*(\w+)\s*}}/g, (_, arg) => args[arg] ?? '');
};

const engine = new Liquid({
  root: [path.join(theme, 'snippets')],
  extname: '.liquid',
  strictFilters: false,
});
// Shopify exposes `settings` as a global inside {% render %}'d snippets; liquidjs isolates the
// render scope. Promote the caller's top-level `settings` to a per-render global so rendered
// snippets (e.g. _plt-ds-token-vars.liquid from the layouts) read the same settings as production.
const parseAndRender = engine.parseAndRender.bind(engine);
engine.parseAndRender = (source, scope = {}, renderOptions = {}) =>
  parseAndRender(source, scope, {
    ...renderOptions,
    globals: {
      ...renderOptions.globals,
      ...(scope.settings !== undefined ? {settings: scope.settings} : {}),
    },
  });
engine.registerTag('doc', {
  parse(_token, remaining) {
    while (remaining.length) {
      if (remaining.shift().name === 'enddoc') return;
    }
  },
  *render() {},
});
engine.registerTag('form', {
  parse(tagToken, remainTokens) {
    // Shopify form has positional arguments before the named HTML attributes.
    // LiquidJS's generic tag hash starts at the first positional argument, so
    // parse the named suffix explicitly and evaluate it in the render context.
    const named = tagToken.args.match(/,\s*(?:id|class|novalidate|data-type)\s*:/);
    this.formHash = new Hash(named ? tagToken.args.slice(named.index + 1) : '');
    this.templates = [];
    const stream = this.liquid.parser.parseStream(remainTokens);
    stream
      .on('tag:endform', () => stream.stop())
      .on('template', (tpl) => this.templates.push(tpl))
      .on('end', () => {
        throw new Error('form: missing endform');
      });
    stream.start();
  },
  *render(ctx, emitter) {
    const attrs = yield this.formHash.render(ctx);
    const escapeAttr = (value) => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const namedAttrs = ['id', 'class', 'novalidate', 'data-type']
      .filter((key) => attrs[key] != null && attrs[key] !== false && attrs[key] !== '')
      .map((key) => ` ${key}="${escapeAttr(attrs[key])}"`).join('');
    emitter.write(`<form${namedAttrs} method="post" action="/cart/add" data-harness-form>`);
    // Pass the caller's emitter; without it LiquidJS creates a separate buffer
    // and the returned body is discarded, resulting in an empty form.
    yield this.liquid.renderer.renderTemplates(this.templates, ctx, emitter);
    emitter.write('</form>');
  },
});
engine.registerTag('endform', {
  parse() {},
  *render() {},
});
// Regression: use a real Liquid form with a variable id, literal class,
 // nested conditional and input; the harness must not silently drop its body.
const formProbe = await engine.parseAndRender(
  "{% form 'product', product, id: form_id, class: 'form', data-type: 'add-to-cart-form' %}{% if product.available %}<input name=\"id\" value=\"{{ product.id }}\"><button>Buy</button>{% endif %}{% endform %}",
  {product: {id: 101, available: true}, form_id: 'probe-form'},
);
assert.match(formProbe, /<form id="probe-form" class="form" data-type="add-to-cart-form"/);
assert.match(formProbe, /<input name="id" value="101"><button>Buy<\/button><\/form>/);

// Shopify paginate chunks a collection (by N) before the inner for loop; the harness
// has no pages, so render the body once over the full collection.
engine.registerTag('paginate', {
  parse(tagToken, remainTokens) {
    this.templates = [];
    const stream = this.liquid.parser.parseStream(remainTokens);
    stream
      .on('tag:endpaginate', () => stream.stop())
      .on('template', (tpl) => this.templates.push(tpl))
      .on('end', () => {
        throw new Error('paginate: missing endpaginate');
      });
    stream.start();
  },
  *render(ctx, emitter) {
    yield this.liquid.renderer.renderTemplates(this.templates, ctx, emitter);
  },
});
engine.registerTag('endpaginate', {
  parse() {},
  *render() {},
});
engine.registerTag('stylesheet', {
  parse(_token, remaining) {
    while (remaining.length && remaining[0].name !== 'endstylesheet') {
      remaining.shift();
    }
    if (remaining.length) remaining.shift();
  },
  *render() {},
});
engine.registerFilter('t', (key, ...rest) =>
  translate(key, Object.fromEntries(rest.filter(Array.isArray))),
);
engine.registerFilter('money_without_currency', (cents) => (Number(cents) / 100).toFixed(2));
engine.registerFilter('money_without_trailing_zeros', (cents) => '$' + (Number(cents) / 100).toFixed(2).replace(/\.00$/, ''));
engine.registerFilter('asset_url', (file) => `../../../assets/${file}`);
engine.registerFilter('image_url', (image, ...args) => {
  const width = (args.find((arg) => Array.isArray(arg) && arg[0] === 'width') || [])[1];
  const file = String(image?.src ?? image).split('/').pop();
  return `//cdn.example/files/${file}${width ? `?width=${width}` : ''}`;
});

const hexToRgb = (hex) => {
  const h = String(hex).replace('#', '');
  return [
    Number.parseInt(h.slice(0, 2), 16),
    Number.parseInt(h.slice(2, 4), 16),
    Number.parseInt(h.slice(4, 6), 16),
  ];
};
const rgbToHex = ([r, g, b]) =>
  `#${[r, g, b]
    .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
    .join('')}`;
const mixRgb = (rgb, factor) => rgbToHex(rgb.map((v) => v * factor));
engine.registerFilter('color_lighten', (color, amount) =>
  mixRgb(hexToRgb(color), 1 + Number(amount) / 100),
);
engine.registerFilter('color_darken', (color, amount) =>
  mixRgb(hexToRgb(color), 1 - Number(amount) / 100),
);

/** Shopify font_picker → objeto en runtime; en settings_data solo hay el handle. */
const harnessFont = (handle, family) => ({
  family,
  fallback_families: 'sans-serif',
  style: 'normal',
  weight: 400,
  system: false,
  handle,
});

const pltDsTokenStyle = async () => {
  const settingsData = JSON.parse(
    fs.readFileSync(path.join(theme, 'config', 'settings_data.json'), 'utf8'),
  );
  const raw = settingsData.current;
  const settings = {
    ...raw,
    type_header_font: harnessFont(raw.type_header_font, 'Roboto Condensed'),
    type_body_font: harnessFont(raw.type_body_font, 'Inter'),
  };
  // C80kc: the layouts no longer emit per-scheme loops; only the global :root tokens remain.
  const tokenTpl = `:root {
{% render '_plt-ds-token-vars', scope: 'global' %}
}
`;
  const css = await engine.parseAndRender(tokenTpl, {settings});
  return `<style data-source="plt-ds-tokens">${css}</style>`;
};

const {default: build} = await import(
  pathToFileURL(path.join(here, 'cases', `${name}.mjs`)).href
);
const body = await build({engine});

// The preview pane loads the page as a data: snapshot, so neither relative stylesheets nor
// module scripts resolve by URL: the CSS and the bundle are inlined.
const bundle = fs
  .readFileSync(path.join(theme, 'assets', 'plt-web-components.bundle.js'), 'utf8')
  .replace(/<\/script/g, '<\\/script');
// LEGACY_LAYER mirrors layout/theme.liquid: Dawn base.css in @layer legacy below theme.css.
const legacyLayer = process.env.LEGACY_LAYER === '1' || process.env.LEGACY_LAYER === 'import';
const readAsset = (file) => fs.readFileSync(path.join(theme, 'assets', file), 'utf8');
const legacyStyle = (file) => {
  const css = readAsset(file).replace(/^\uFEFF/, '');
  if (process.env.LEGACY_LAYER === 'import') {
    const url = `data:text/css;base64,${Buffer.from(css).toString('base64')}`;
    return `<style data-source="${file}">@import url('${url}') layer(legacy);</style>`;
  }
  return `<style data-source="${file}">${legacyLayer ? `@layer legacy {${css}}` : css}</style>`;
};
const pltTokens =
  process.env.PLT_DS_TOKENS === '1' ? await pltDsTokenStyle() : '';
const CAROUSEL_HARNESS_CASES = new Set([
  'carousel',
  'carousel-collection-card',
  'collection-list-carousel',
  'b-carousel-desktop',
  'slideshow-carousel',
  'multicolumn-carousel',
  'multicolumn-2x2',
  'pdp-complementary',
  'featured-collection-product-grid',
  'featured-blog-slider',
]);
// R32: plt-carousel-compat.css is retired; its rules live in theme.css (inlined below).
const carouselExtras = CAROUSEL_HARNESS_CASES.has(name)
  ? `<script defer>${readAsset('plt-carousel.js')}</script>`
  : '';
const PLT_CUSTOM_STYLE_CASES = new Set([
  'article-card-legacy-bulma',
  'a-matrix-blocks',
  'featured-collection-slider',
  'featured-collection-tablet-grid',
  'collection-facets-layout',
]);
const pltCustomStyleExtra = PLT_CUSTOM_STYLE_CASES.has(name)
  ? `<style data-source="a-plt-custom-style.css">${readAsset('a-plt-custom-style.css')}</style>`
  : '';
const styles = [
  legacyLayer ? '<style>@layer legacy, theme, base, components, utilities;</style>' : '',
  pltTokens,
  `<style data-source="theme.css">${readAsset('theme.css')}</style>`,
  pltCustomStyleExtra,
  ...['base.css'].map(legacyStyle),
  carouselExtras,
].join('\n');
const page = `<!doctype html>
<html lang="en" data-theme="brand">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${name} harness</title>
${styles}
<style>
  :root { --font-body-scale: 1; --font-heading-scale: 1; --font-body-family: system-ui; }
  .case { padding: 12px 24px; border-bottom: 1px dashed #bbb; }
  .row { display: flex; gap: 48px; flex-wrap: wrap; }
  .case h3, .case h4 { margin: 4px 0; font: 600 13px system-ui; color: #555; }
  .plt-details-disclosure__summary { list-style: none; cursor: pointer; }
  .plt-details-disclosure__summary::-webkit-details-marker { display: none; }
  .plt-details-disclosure__summary .plt-details-disclosure__icon--open { display: none; }
  .plt-details-disclosure[open] .plt-details-disclosure__summary .plt-details-disclosure__icon--closed { display: none; }
  .plt-details-disclosure[open] .plt-details-disclosure__summary .plt-details-disclosure__icon--open { display: inline-flex; }
</style>
</head>
<body>
${body.replace(/<script type="module" src="[^"]*"><\/script>/g, '')}
<script type="module">${bundle}</script>
</body>
</html>
`;

const out = path.join(here, '.out');
fs.mkdirSync(out, {recursive: true});
fs.writeFileSync(path.join(out, `${name}${legacyLayer ? '.layered' : ''}.html`), page);
process.stdout.write(`Wrote tools/snippet-harness/.out/${name}${legacyLayer ? ".layered" : ""}.html\n`);
