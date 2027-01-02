// Locale loading for harness cases that render the same snippet in several storefront languages.
import fs from 'node:fs';
import path from 'node:path';

/** Storefront market locales and the theme file that serves each one. */
export const MARKET_LOCALES = {
  'en-CA': 'en.default',
  'en-US': 'en.default',
  'es-US': 'es',
  'fr-CA': 'fr',
};

/**
 * Reads locales/<file>.json the way Shopify accepts it: a leading block comment written by the
 * admin language editor, and trailing commas (present in es.json), are tolerated.
 */
export function loadLocale(theme, file) {
  const source = fs
    .readFileSync(path.join(theme, 'locales', `${file}.json`), 'utf8')
    .replace(/^\s*\/\*[\s\S]*?\*\//, '')
    .replace(/,(\s*[}\]])/g, '$1');
  return JSON.parse(source);
}

/** Same lookup and {{ arg }} interpolation as the harness's default `t` filter. */
export function translator(locale) {
  return (key, ...rest) => {
    const args = Object.fromEntries(rest.filter(Array.isArray));
    const value = key.split('.').reduce((node, part) => node?.[part], locale) ?? key;
    return String(value).replace(/{{\s*(\w+)\s*}}/g, (_, arg) => args[arg] ?? '');
  };
}
