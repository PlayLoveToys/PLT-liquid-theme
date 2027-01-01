#!/usr/bin/env node
/**
 * neutralize-store-data — turn a store's JSON templates, section groups and settings_data into a
 * neutral starting point that any store can install.
 *
 * Usage: node scripts/neutralize-store-data.mjs [--check] [--report]
 *
 * Keeps every section, block, order and layout setting (numbers, booleans, colours, choices), and
 * blanks what belongs to one store. Only settings whose schema type is text or a store resource are
 * touched (TEXT_TYPES); a select, range, checkbox, colour or font keeps its value whatever its id:
 * - references to store resources: shopify:// images, links, collections, products, pages, blogs
 *   and menus, and handle values of settings named like collection/product/page/blog/menu/link;
 * - free text longer than four words, text mixing copy with Liquid, and per-card titles
 *   (collection_N_title, …) that otherwise fall back to the resource's own title;
 * - custom Liquid/HTML settings;
 * - in config/settings_data.json: logo, favicon, brand image, social links, hreflang alternates,
 *   Sentry keys and any shopify:// value.
 * Settings bound to a dynamic source ({{ closest.metaobject.… }}) are kept. Blanked text becomes a short placeholder of the same kind (heading, rich text, button label).
 *
 * The store's own copy of these files lives with the store (for example in its content repo),
 * not in this theme. --report lists the short texts that were kept, for a human look.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const checkMode = process.argv.includes('--check');
const reportMode = process.argv.includes('--report');

const walkFiles = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, {withFileTypes: true}).flatMap((e) => {
        const full = path.join(dir, e.name);
        return e.isDirectory() ? walkFiles(full) : full.endsWith('.json') ? [full] : [];
      })
    : [];

const files = [
  ...walkFiles(path.join(root, 'templates')),
  ...walkFiles(path.join(root, 'sections')).filter((f) => path.dirname(f) === path.join(root, 'sections')),
];

const HEADER = /^\s*\/\*[\s\S]*?\*\/\s*/;
const parse = (raw) => JSON.parse(raw.replace(HEADER, '').replace(/,(\s*[}\]])/g, '$1'));

const REFERENCE_KEY = /(^|_)(collections?|products?|pages?|blogs?|articles?|menu|link|links|url|image|images|logo|video|icon|metaobject)(_\d+)?(_|$)/;
const TITLE_KEY = /(^|_)(title|heading|subheading|subtitle|headline|question|motto_title|products_card_title|collections_card_title)(_|$)/i;
const RICH_KEY = /(^|_)(text|content|description|motto|caption|answer|body|paragraph)(_|$)/;
const BUTTON_KEY = /(^|_)(button|cta|label|link_text|button_text|cta_text)(_|$)/;
const CODE_KEY = /(^|_)(custom_liquid|liquid|html|code|script|schema)(_|$)/;
const CARD_TITLE_KEY = /^(collection|product|page|blog)_\d+_title$/;
const PLACE_KEY = /^(country|province|region|city|address)$/i;

const kept = new Set();

// Setting types whose values are copy or store resources. Anything else (select, radio, range,
// number, checkbox, color, color_scheme, font_picker, text_alignment…) is layout and is kept.
const TEXT_TYPES = new Set([
  'text', 'textarea', 'richtext', 'inline_richtext', 'html', 'liquid', 'url', 'image_picker', 'video',
  'video_url', 'collection', 'collection_list', 'product', 'product_list', 'page', 'blog', 'article',
  'link_list', 'metaobject', 'metaobject_list',
]);
const SCHEMA_RE = /\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/;
function loadSchemas(dir) {
  const schemas = new Map();
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) return schemas;
  for (const name of fs.readdirSync(full)) {
    if (!name.endsWith('.liquid')) continue;
    const match = fs.readFileSync(path.join(full, name), 'utf8').match(SCHEMA_RE);
    if (!match) continue;
    try {
      schemas.set(name.replace(/\.liquid$/, ''), JSON.parse(match[1]));
    } catch {
      // Invalid schemas are reported by check:theme-schemas.
    }
  }
  return schemas;
}
const sectionSchemas = loadSchemas('sections');
const blockSchemas = loadSchemas('blocks');
const settingTypes = (schema) => new Map((schema?.settings ?? []).filter((x) => x && x.id).map((x) => [x.id, x.type]));

function placeholder(key, value) {
  const rich = /^\s*</.test(value);
  if (BUTTON_KEY.test(key)) return 'Shop now';
  if (TITLE_KEY.test(key)) return rich ? '<strong>Section heading</strong>' : 'Section heading';
  if (RICH_KEY.test(key)) return rich ? '<p>Share information about your store with your customers.</p>' : 'Share information about your store with your customers.';
  return rich ? '<p>Text</p>' : '';
}

function neutralValue(key, value) {
  if (Array.isArray(value) && REFERENCE_KEY.test(key) && value.every((v) => typeof v === 'string')) return [];
  if (typeof value !== 'string' || value === '') return value;
  // A setting bound to a dynamic source (a metaobject field, the current collection…) is structure, not copy.
  if (/^\s*\{\{\s*[\w.\[\]'"]+\s*\}\}\s*$/.test(value)) return value;
  if (PLACE_KEY.test(key)) return '';
  if (value.startsWith('shopify://')) return '';
  if (CODE_KEY.test(key)) return '';
  if (REFERENCE_KEY.test(key) && !TITLE_KEY.test(key) && !BUTTON_KEY.test(key) && /^[a-z0-9][a-z0-9\-_/.]*$/i.test(value)) return '';
  if (CARD_TITLE_KEY.test(key)) return '';
  if (!(TITLE_KEY.test(key) || RICH_KEY.test(key) || BUTTON_KEY.test(key))) return value;
  const words = value.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (value.includes('{{') || value.includes('{%') || words.length > 4 || /\d/.test(value.replace(/<[^>]+>/g, ''))) {
    return placeholder(key, value);
  }
  if (words.length) kept.add(value.replace(/<[^>]+>/g, '').trim());
  return value;
}

function neutralSettings(settings, types) {
  if (!settings || typeof settings !== 'object') return settings;
  return Object.fromEntries(
    Object.entries(settings).map(([k, v]) => {
      const type = types?.get(k);
      if (type && !TEXT_TYPES.has(type)) return [k, v];
      return [k, neutralValue(k, v)];
    }),
  );
}

/** schema: the section or block schema of this node, or null when unknown (key names decide). */
function neutralNode(node, schema = null, parentSchema = null) {
  if (!node || typeof node !== 'object') return node;
  const out = {...node};
  const own =
    schema ??
    (typeof node.type === 'string'
      ? blockSchemas.get(node.type) ?? (parentSchema?.blocks ?? []).find((b) => b && b.type === node.type) ?? null
      : null);
  if (out.settings) out.settings = neutralSettings(out.settings, own ? settingTypes(own) : null);
  if (out.blocks) out.blocks = Object.fromEntries(Object.entries(out.blocks).map(([id, b]) => [id, neutralNode(b, null, own)]));
  if (out.sections) {
    out.sections = Object.fromEntries(
      Object.entries(out.sections).map(([id, s]) => [id, neutralNode(s, sectionSchemas.get(s?.type) ?? null)]),
    );
  }
  return out;
}

const SETTINGS_BLANK = /^(logo|logo_inverse|favicon|brand_image|brand_headline|brand_description|social_.*_link|hreflang_alternates|hreflang_market_templates|hreflang_language_pairs|sentry_(loader_key|dsn|public_key|key))$/;
function neutralSettingsData(data) {
  const clean = (obj) =>
    Object.fromEntries(
      Object.entries(obj || {}).map(([k, v]) => [
        k,
        typeof v === 'string' && (SETTINGS_BLANK.test(k) || v.startsWith('shopify://')) ? '' : v,
      ]),
    );
  const out = {...data};
  if (typeof out.current === 'object') {
    const current = clean(out.current);
    if (current.blocks) current.blocks = Object.fromEntries(Object.entries(current.blocks).map(([id, b]) => [id, neutralNode(b)]));
    out.current = current;
  }
  if (out.presets) out.presets = Object.fromEntries(Object.entries(out.presets).map(([name, p]) => [name, clean(p)]));
  return out;
}

const targets = [...files.map((f) => [f, neutralNode]), [path.join(root, 'config', 'settings_data.json'), neutralSettingsData]];
let changed = 0;
for (const [file, fn] of targets) {
  const raw = fs.readFileSync(file, 'utf8');
  const header = (raw.match(HEADER) || [''])[0];
  const next = header + JSON.stringify(fn(parse(raw)), null, 2) + '\n';
  if (next !== raw) {
    changed++;
    if (checkMode) console.log(`would change ${path.relative(root, file)}`);
    else fs.writeFileSync(file, next);
  }
}
if (reportMode) console.log([...kept].sort().map((t) => `kept: ${t}`).join('\n'));
console.log(`neutralize-store-data: ${changed} file(s) ${checkMode ? 'not neutral' : 'written'}`);
process.exit(checkMode && changed ? 1 : 0);
